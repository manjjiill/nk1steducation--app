import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import moment from "moment";

import { useNotificationActions } from "@/lib/api/notification/notification.hook";
import {
  NOTIFICATIONS_INBOX_PATH,
  resolveNotificationLink,
} from "@/lib/notifications/routing";
import { showErrorToast } from "@/utils/showErrorToast";
import { useBatchTermsGate } from "@/hooks/useBatchTermsGate";

import NoResults from "../ui/NoResults";
import { PageBanner } from "../ui/PageBanner";
import { getNotificationAppearance } from "./NotificationCard";
import RemoteImage from "../ui/RemoteImage";

function firstParam(value: string | string[] | undefined) {
  const single = Array.isArray(value) ? value[0] : value;
  const trimmed = single?.trim();

  return trimmed ? trimmed : null;
}

const URL_PATTERN = /(https?:\/\/[^\s<>"']+)/gi;

/** Trailing punctuation belongs to the sentence, not the address. */
function splitTrailingPunctuation(url: string): [string, string] {
  const match = url.match(/[.,;:!?)\]]+$/);

  if (!match) {
    return [url, ""];
  }

  return [url.slice(0, -match[0].length), match[0]];
}

function openExternalUrl(url: string) {
  void Linking.openURL(url).catch((linkError) => {
    showErrorToast(linkError, "Could not open this link");
  });
}

function leaveScreen() {
  if (router.canGoBack()) {
    router.back();
    return;
  }

  router.replace(NOTIFICATIONS_INBOX_PATH);
}

/**
 * The full text of one notification, with its image and link.
 *
 * Everything is passed as route params: a tapped push already carries its
 * title and body, so the screen opens instantly and works even before the
 * inbox has been loaded.
 */
export default function NotificationDetail() {
  const params = useLocalSearchParams();
  // A manually added student accepts the terms before opening their batch.
  const { openHref, termsModal } = useBatchTermsGate();

  const rawId = firstParam(params.notificationId);
  // "push" is the placeholder used when the payload carried no id.
  const notificationId = rawId && rawId !== "push" ? rawId : null;

  const title = firstParam(params.title);
  const body = firstParam(params.body);
  const event = firstParam(params.event);
  const link = firstParam(params.link);
  const imageUrl = firstParam(params.imageUrl);
  const receivedAt = firstParam(params.receivedAt);

  const appearance = getNotificationAppearance(event);
  const linkTarget = useMemo(() => resolveNotificationLink(link), [link]);

  const { deleteNotification, isDeletingNotification } =
    useNotificationActions();

  const [imageFailed, setImageFailed] = useState(false);
  const [imageRatio, setImageRatio] = useState(16 / 9);

  useEffect(() => {
    setImageFailed(false);
    setImageRatio(16 / 9);
  }, [imageUrl]);

  const hasImage =
    Boolean(imageUrl) && /^https:\/\//i.test(imageUrl ?? "") && !imageFailed;

  const receivedLabel = useMemo(() => {
    if (!receivedAt) {
      return "";
    }

    const timestamp = moment(receivedAt);

    return timestamp.isValid() ? timestamp.format("MMM D, YYYY · h:mm A") : "";
  }, [receivedAt]);

  const bodyParts = useMemo(
    () => (body ? body.split(URL_PATTERN) : []),
    [body],
  );

  const handleOpenLink = () => {
    if (!linkTarget) {
      return;
    }

    if (linkTarget.kind === "external") {
      openExternalUrl(linkTarget.url);
      return;
    }

    openHref(linkTarget.href);
  };

  const handleDelete = () => {
    if (!notificationId || isDeletingNotification) {
      return;
    }

    Alert.alert("Delete notification?", title ?? undefined, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void deleteNotification(notificationId)
            .then(leaveScreen)
            .catch((deleteError) => {
              showErrorToast(deleteError, "Could not delete this notification");
            });
        },
      },
    ]);
  };

  if (!title && !body) {
    return (
      <View className="flex-1 bg-white">
        <PageBanner title="Notification" />

        <View className="pt-[4rem]">
          <NoResults
            icon={require("../../assets/icons/3d/notice.webp")}
            title="Notification unavailable"
            description="This notification could not be opened. You can find it in your inbox."
            backButton
            backHref={NOTIFICATIONS_INBOX_PATH}
          />
        </View>
      </View>
    );
  }

  return (
    <>
      <ScrollView
        className="flex-1 bg-white"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        <PageBanner title={appearance.label} />

        <View className="px-5 pt-7">
          <View className="flex-row items-center gap-3">
            <View
              className="h-11 w-11 items-center justify-center rounded-full"
              style={{ backgroundColor: appearance.background }}
            >
              <Ionicons
                name={appearance.icon}
                size={21}
                color={appearance.tint}
              />
            </View>

            <View className="flex-1">
              <Text
                className="text-[11px] font-saansBold uppercase tracking-wide"
                style={{ color: appearance.tint }}
              >
                {appearance.label}
              </Text>

              {receivedLabel ? (
                <Text className="mt-0.5 text-xs font-saansMedium tracking-tight text-gray-500">
                  {receivedLabel}
                </Text>
              ) : null}
            </View>

            {notificationId ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete this notification"
                hitSlop={10}
                disabled={isDeletingNotification}
                onPress={handleDelete}
                className="h-10 w-10 items-center justify-center rounded-full bg-red-50"
              >
                {isDeletingNotification ? (
                  <ActivityIndicator size="small" color="#dc2626" />
                ) : (
                  <Ionicons name="trash-outline" size={19} color="#dc2626" />
                )}
              </Pressable>
            ) : null}
          </View>

          {title ? (
            <Text
              selectable
              className="mt-5 text-2xl leading-8 font-editorialMedium text-light-text"
            >
              {title}
            </Text>
          ) : null}

          {body ? (
            <Text
              selectable
              className="mt-3 text-base leading-6 font-saansRegular text-gray-700"
            >
              {bodyParts.map((part, index) => {
                // `split` with a capture group puts the URLs at odd indexes.
                if (index % 2 === 0) {
                  return part;
                }

                const [url, trailing] = splitTrailingPunctuation(part);

                return (
                  <React.Fragment key={`${index}-${url}`}>
                    <Text
                      accessibilityRole="link"
                      onPress={() => openExternalUrl(url)}
                      className="text-light-primary underline"
                    >
                      {url}
                    </Text>
                    {trailing}
                  </React.Fragment>
                );
              })}
            </Text>
          ) : null}

          {hasImage ? (
            <RemoteImage
              source={{ uri: imageUrl as string }}
              accessibilityLabel={`Image attached to ${title ?? "this notification"}`}
              className="mt-5 w-full rounded-xl"
              resizeMode="contain"
              style={{ aspectRatio: imageRatio }}
              onError={() => setImageFailed(true)}
              onLoad={({ nativeEvent }) => {
                const { width, height } = nativeEvent.source;
                if (width > 0 && height > 0) setImageRatio(width / height);
              }}
            />
          ) : null}

          {linkTarget ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Open the link in this notification"
              onPress={handleOpenLink}
              className="mt-7 h-12 flex-row items-center justify-center gap-2.5 rounded-full bg-light-primary px-6 active:opacity-80"
            >
              <Ionicons
                name={
                  linkTarget.kind === "external"
                    ? "open-outline"
                    : "arrow-forward-outline"
                }
                size={18}
                color="#fff"
              />

              <Text className="text-sm font-saansSemiBold uppercase tracking-tight text-white">
                Open link
              </Text>
            </Pressable>
          ) : null}

          {linkTarget?.kind === "external" ? (
            <Text
              selectable
              numberOfLines={2}
              className="mt-2.5 text-center text-xs font-saansMedium text-gray-500"
            >
              {linkTarget.url}
            </Text>
          ) : null}
        </View>
      </ScrollView>

      {termsModal}
    </>
  );
}
