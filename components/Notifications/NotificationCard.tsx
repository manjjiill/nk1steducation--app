import React, { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Swipeable } from "react-native-gesture-handler";

import { Ionicons } from "@expo/vector-icons";
import moment from "moment";

import type {
  InboxNotification,
  NotificationEvent,
} from "@/lib/api/notification/notification.type";

import type { ComponentProps } from "react";
import RemoteImage from "../ui/RemoteImage";

type IoniconName = ComponentProps<typeof Ionicons>["name"];

type EventAppearance = {
  label: string;
  icon: IoniconName;
  tint: string;
  background: string;
};

const EVENT_APPEARANCE: Record<NotificationEvent, EventAppearance> = {
  ANNOUNCEMENT: {
    label: "Announcement",
    icon: "megaphone-outline",
    tint: "#5749da",
    background: "#efedff",
  },
  NOTICE: {
    label: "Notice",
    icon: "alert-circle-outline",
    tint: "#d97706",
    background: "#fef3c7",
  },
  LIVE_CLASS: {
    label: "Live Class",
    icon: "videocam-outline",
    tint: "#dc2626",
    background: "#fee2e2",
  },
  RECORDED_CLASS: {
    label: "Recorded Class",
    icon: "play-circle-outline",
    tint: "#2563eb",
    background: "#dbeafe",
  },
  EXAM: {
    label: "Exam",
    icon: "school-outline",
    tint: "#7c3aed",
    background: "#ede9fe",
  },
  NOTE: {
    label: "Note",
    icon: "document-text-outline",
    tint: "#059669",
    background: "#d1fae5",
  },
  PURCHASE: {
    label: "Purchase",
    icon: "bag-check-outline",
    tint: "#0f766e",
    background: "#ccfbf1",
  },
  DISCUSSION: {
    label: "Discussion",
    icon: "chatbubbles-outline",
    tint: "#0369a1",
    background: "#e0f2fe",
  },
};

const FALLBACK_APPEARANCE: EventAppearance = {
  label: "Update",
  icon: "notifications-outline",
  tint: "#5749da",
  background: "#efedff",
};

export function getNotificationAppearance(
  event?: string | null,
): EventAppearance {
  return EVENT_APPEARANCE[event as NotificationEvent] ?? FALLBACK_APPEARANCE;
}

function formatReceivedAt(receivedAt: string) {
  const timestamp = moment(receivedAt);

  if (!timestamp.isValid()) {
    return "";
  }

  // Older items read better as a date than as "3 months ago".
  if (moment().diff(timestamp, "days") >= 7) {
    return timestamp.format("MMM D, YYYY");
  }

  return timestamp.fromNow();
}

type NotificationCardProps = {
  notification: InboxNotification;
  onPress: (notification: InboxNotification) => void;
  /** Enables swipe-left-to-delete and the long-press alternative. */
  onDelete?: (
    notification: InboxNotification,
    source: "swipe" | "longPress",
  ) => void;
};

export function NotificationCard({
  notification,
  onPress,
  onDelete,
}: NotificationCardProps) {
  const appearance = getNotificationAppearance(notification.event);
  const swipeableRef = useRef<Swipeable>(null);

  const isUnread = !notification.isRead;
  const imageUrl =
    notification.data?.imageUrl ??
    notification.imageUrl ??
    notification.richContent?.image;
  const [imageFailed, setImageFailed] = useState(false);
  const [imageRatio, setImageRatio] = useState(16 / 9);
  useEffect(() => {
    setImageFailed(false);
    setImageRatio(16 / 9);
  }, [imageUrl]);
  const hasImage =
    typeof imageUrl === "string" &&
    /^https:\/\//i.test(imageUrl) &&
    !imageFailed;

  const renderDeleteAction = () => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Delete notification: ${notification.title}`}
      onPress={() => {
        swipeableRef.current?.close();
        onDelete?.(notification, "swipe");
      }}
      className="mb-3 ml-2 w-[5.5rem] items-center justify-center rounded-2xl bg-red-600"
    >
      <Ionicons name="trash-outline" size={20} color="#fff" />

      <Text className="mt-1 text-xs font-saansSemiBold uppercase text-white">
        Delete
      </Text>
    </Pressable>
  );

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderDeleteAction}
      overshootRight={false}
      enabled={Boolean(onDelete)}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${appearance.label}: ${notification.title}`}
        accessibilityHint={
          onDelete ? "Swipe left or long press to delete" : undefined
        }
        accessibilityActions={
          onDelete ? [{ name: "delete", label: "Delete" }] : undefined
        }
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === "delete") {
            onDelete?.(notification, "longPress");
          }
        }}
        onPress={() => onPress(notification)}
        onLongPress={
          onDelete ? () => onDelete(notification, "longPress") : undefined
        }
        className={`mb-3 flex-row gap-3.5 rounded-2xl border p-4 ${
          isUnread
            ? "border-light-primary/20 bg-light-secondary"
            : "border-black/[.06] bg-white"
        }`}
      >
        <View
          className="h-11 w-11 items-center justify-center rounded-full"
          style={{ backgroundColor: appearance.background }}
        >
          <Ionicons name={appearance.icon} size={21} color={appearance.tint} />
        </View>

        <View className="flex-1">
          <View className="flex-row items-center justify-between gap-2">
            <Text
              className="text-[11px] font-saansBold uppercase tracking-wide"
              style={{ color: appearance.tint }}
            >
              {appearance.label}
            </Text>

            {isUnread ? (
              <View className="h-2 w-2 rounded-full bg-light-primary" />
            ) : null}
          </View>

          <Text
            numberOfLines={2}
            className={`mt-1 text-lg leading-6 text-light-text ${
              isUnread ? "font-editorialMedium" : "font-editorialRegular"
            }`}
          >
            {notification.title}
          </Text>

          {notification.body ? (
            <Text
              numberOfLines={3}
              className="mt-1 text-sm leading-5 font-saansRegular text-gray-600"
            >
              {notification.body}
            </Text>
          ) : null}

          {hasImage ? (
            <RemoteImage
              source={{ uri: imageUrl }}
              accessibilityLabel={`Image attached to ${notification.title}`}
              className="mt-4 w-full rounded-xl"
              resizeMode="contain"
              style={{ aspectRatio: imageRatio }}
              onError={() => setImageFailed(true)}
              onLoad={({ nativeEvent }) => {
                const { width, height } = nativeEvent.source;
                if (width > 0 && height > 0) setImageRatio(width / height);
              }}
            />
          ) : null}

          <Text className="mt-2.5 text-xs font-saansMedium tracking-tight text-gray-500">
            {formatReceivedAt(notification.receivedAt)}
          </Text>
        </View>
      </Pressable>
    </Swipeable>
  );
}

export default NotificationCard;
