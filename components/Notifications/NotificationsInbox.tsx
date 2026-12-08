import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import { getNotifications } from "@/lib/api/notification/notification.api";
import {
  notificationKeys,
  useNotificationActions,
  useNotifications,
} from "@/lib/api/notification/notification.hook";
import type { InboxNotification } from "@/lib/api/notification/notification.type";
import {
  getNotificationPermissionStatus,
  registerDeviceForPushNotifications,
} from "@/lib/notifications/push";
import { resolveNotificationTarget } from "@/lib/notifications/routing";
import { showErrorToast } from "@/utils/showErrorToast";
import { useBatchTermsGate } from "@/hooks/useBatchTermsGate";
import {
  getPushDeliveryStatus,
  subscribeToPushDeliveryStatus,
} from "@/lib/notifications/registrationStatus";

import NoResults from "../ui/NoResults";
import { InfiniteScrollLoader } from "../ui/InfiniteScrollLoader";
import { PageBanner } from "../ui/PageBanner";
import { PullToRefreshFlatList } from "../ui/PullToRefresh";
import { NotificationCard } from "./NotificationCard";

/** The inbox's back always leads Home, wherever the user came from. */
const HOME_PATH = "/";

const LIMIT = 20;

type PermissionState = {
  granted: boolean;
  canAskAgain: boolean;
} | null;

export default function NotificationsInbox() {
  const insets = useSafeAreaInsets();
  // A manually added student accepts the terms before opening their batch.
  const { openHref, termsModal } = useBatchTermsGate();
  const queryClient = useQueryClient();
  const delivery = useSyncExternalStore(
    subscribeToPushDeliveryStatus,
    getPushDeliveryStatus,
  );

  const [page, setPage] = useState(1);
  const [notifications, setNotifications] = useState<InboxNotification[]>([]);
  const [permission, setPermission] = useState<PermissionState>(null);
  const [isEnablingNotifications, setIsEnablingNotifications] = useState(false);

  const { data, dataUpdatedAt, isLoading, isFetching, error, refetch } =
    useNotifications({
      page,
      limit: LIMIT,
    });

  const { markAllAsReadSilently, deleteNotification } =
    useNotificationActions();

  // The fetch whose unread items have already been reported as read.
  const markedSnapshotRef = useRef(0);

  const total = data?.total ?? 0;

  const hasMore = useMemo(() => {
    return notifications.length < total;
  }, [notifications.length, total]);

  /*
   * Opening the inbox is what "reads" notifications, so the bell badge clears
   * without a button. A notification that arrives while this screen is open
   * produces a new fetch, which is cleared the same way.
   */
  const serverUnreadCount = data?.unreadCount ?? 0;

  useFocusEffect(
    useCallback(() => {
      if (
        serverUnreadCount <= 0 ||
        markedSnapshotRef.current === dataUpdatedAt
      ) {
        return;
      }

      const snapshot = dataUpdatedAt;
      markedSnapshotRef.current = snapshot;

      void markAllAsReadSilently().catch((markAllError) => {
        // Let the next focus try again.
        if (markedSnapshotRef.current === snapshot) {
          markedSnapshotRef.current = 0;
        }

        console.warn("Unable to mark notifications as read", markAllError);
      });
    }, [dataUpdatedAt, markAllAsReadSilently, serverUnreadCount]),
  );

  useEffect(() => {
    const incoming = data?.notifications ?? [];

    if (page === 1) {
      setNotifications(incoming);
      return;
    }

    setNotifications((previous) => {
      const existingIds = new Set(previous.map((item) => item._id));

      const uniqueIncoming = incoming.filter(
        (item) => !existingIds.has(item._id),
      );

      return [...previous, ...uniqueIncoming];
    });
  }, [data, page]);

  // Re-checked on focus so returning from system settings reflects the change.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      void (async () => {
        const status = await getNotificationPermissionStatus();

        if (!cancelled) {
          setPermission({
            granted: status.granted,
            canAskAgain: status.canAskAgain,
          });
        }
      })();

      return () => {
        cancelled = true;
      };
    }, []),
  );

  const handleLoadMore = useCallback(() => {
    if (isLoading || isFetching || !hasMore) {
      return;
    }

    setPage((previous) => previous + 1);
  }, [hasMore, isFetching, isLoading]);

  const handleRefresh = useCallback(async () => {
    setPage(1);

    try {
      const firstPage = await queryClient.fetchQuery({
        queryKey: notificationKeys.list(1, LIMIT, false),
        queryFn: () => getNotifications({ page: 1, limit: LIMIT }),
        staleTime: 0,
      });

      setNotifications(firstPage.notifications);
    } catch (refreshError) {
      showErrorToast(refreshError, "Could not refresh notifications");
    }

    await queryClient.invalidateQueries({
      queryKey: notificationKeys.unreadCount(),
    });
  }, [queryClient]);

  const handlePressNotification = useCallback(
    (notification: InboxNotification) => {
      const target = resolveNotificationTarget({
        data: notification.data,
        event: notification.event,
        batchId: notification.batch,
        notification: {
          id: notification._id,
          title: notification.title,
          body: notification.body,
          receivedAt: notification.receivedAt,
        },
      });

      // Already marked read on the server when the inbox opened.
      if (!notification.isRead) {
        setNotifications((previous) =>
          previous.map((item) =>
            item._id === notification._id
              ? {
                  ...item,
                  isRead: true,
                  readAt: new Date().toISOString(),
                }
              : item,
          ),
        );
      }

      if (target.kind === "external") {
        void Linking.openURL(target.url).catch((linkError) => {
          showErrorToast(linkError, "Could not open this link");
        });

        return;
      }

      openHref(target.href);
    },
    [openHref],
  );

  const removeNotification = useCallback(
    (notification: InboxNotification) => {
      let removedIndex = -1;

      setNotifications((previous) => {
        removedIndex = previous.findIndex(
          (item) => item._id === notification._id,
        );

        return previous.filter((item) => item._id !== notification._id);
      });

      void deleteNotification(notification._id).catch((deleteError) => {
        // Put it back where it was so a failed delete is not silently lost.
        setNotifications((previous) => {
          if (previous.some((item) => item._id === notification._id)) {
            return previous;
          }

          const next = [...previous];
          const index =
            removedIndex >= 0 ? Math.min(removedIndex, next.length) : 0;

          next.splice(index, 0, notification);

          return next;
        });

        showErrorToast(deleteError, "Could not delete this notification");
      });
    },
    [deleteNotification],
  );

  const handleDeleteNotification = useCallback(
    (notification: InboxNotification, source: "swipe" | "longPress") => {
      // Swiping and tapping Delete is already deliberate; a long press is not.
      if (source === "swipe") {
        removeNotification(notification);
        return;
      }

      Alert.alert("Delete notification?", notification.title, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => removeNotification(notification),
        },
      ]);
    },
    [removeNotification],
  );

  const handleEnableNotifications = useCallback(async () => {
    if (isEnablingNotifications) {
      return;
    }

    setIsEnablingNotifications(true);

    try {
      if (permission && !permission.granted && !permission.canAskAgain) {
        // iOS and Android only show the dialog once; send the user to settings.
        await Linking.openSettings();
        return;
      }

      const outcome = await registerDeviceForPushNotifications({
        promptIfNeeded: true,
        event: "enable-button",
      });

      const status = await getNotificationPermissionStatus();

      setPermission({
        granted: status.granted,
        canAskAgain: status.canAskAgain,
      });

      if (outcome.status === "registered") {
        Toast.show({
          type: "success",
          text1: "Notifications enabled",
          text2: "This device will now receive updates.",
        });

        return;
      }

      if (outcome.reason === "permission-denied") {
        return;
      }

      Toast.show({
        type: "error",
        text1: "Notifications are not available",
        text2:
          outcome.reason === "token-unavailable"
            ? "Could not obtain a push token. Check your connection and device push setup."
            : "This device cannot receive push notifications.",
      });
    } catch (enableError) {
      showErrorToast(enableError, "Could not enable notifications");
    } finally {
      setIsEnablingNotifications(false);
    }
  }, [isEnablingNotifications, permission]);

  /*
   * Keeps the banner on screen while the user's own retry is in flight, so it
   * does not vanish and reappear around the "registering" state.
   */
  const isRetryingRegistration =
    isEnablingNotifications && Boolean(permission?.granted);

  const listHeader = (
    <View>
      <View className="-mx-4 mb-6">
        <PageBanner
          title="Notifications"
          backHref={HOME_PATH}
          subtitle="Class updates, notices, exams and announcements in one place"
        />
      </View>

      {/*
        Only a settled failure is worth a banner. "idle" and "registering" are
        the normal first moments after launch and resolve on their own.
      */}
      {permission?.granted &&
      (delivery.state === "failed" || isRetryingRegistration) ? (
        <View className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <Text
            accessibilityRole="alert"
            className="text-sm font-saansMedium text-amber-900"
          >
            {delivery.message}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry notification device registration"
            onPress={() => {
              void handleEnableNotifications();
            }}
            disabled={
              isEnablingNotifications || delivery.state === "registering"
            }
            className={`mt-3 flex-row items-center gap-2 self-start rounded-full bg-amber-600 px-4 py-2 ${
              isRetryingRegistration ? "opacity-70" : "opacity-100"
            }`}
          >
            {isRetryingRegistration ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : null}

            <Text className="text-xs font-saansSemiBold text-white">
              {isRetryingRegistration ? "Retrying…" : "Retry registration"}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {permission && !permission.granted ? (
        <View className="mb-5 flex-row items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <Ionicons
            name="notifications-off-outline"
            size={20}
            color="#b45309"
          />

          <View className="flex-1">
            <Text className="text-sm font-saansSemiBold tracking-tight text-amber-900">
              Push notifications are turned off
            </Text>

            <Text className="mt-1 text-sm leading-5 font-saansRegular text-amber-800">
              Turn them on so you never miss a live class or exam.
            </Text>

            <Pressable
              accessibilityRole="button"
              disabled={isEnablingNotifications}
              onPress={() => {
                void handleEnableNotifications();
              }}
              className={`mt-3 h-10 flex-row items-center justify-center gap-2 self-start rounded-full bg-amber-600 px-4 ${
                isEnablingNotifications ? "opacity-70" : "opacity-100"
              }`}
            >
              {isEnablingNotifications ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : null}

              <Text className="text-xs font-saansSemiBold uppercase tracking-tight text-white">
                {permission.canAskAgain ? "Enable" : "Open settings"}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );

  if (isLoading && page === 1) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator />

        <Text className="mt-3 text-sm font-saansRegular text-gray-500">
          Loading notifications...
        </Text>
      </View>
    );
  }

  const hasFailedToLoad = Boolean(error) && notifications.length === 0;

  return (
    <View className="flex-1 bg-white">
      <PullToRefreshFlatList
        data={notifications}
        keyExtractor={(item) => item._id}
        minimumRefreshDurationMs={1100}
        indicatorTopOffset={insets.top + 10}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 120,
          paddingHorizontal: 16,
        }}
        ListHeaderComponent={listHeader}
        renderItem={({ item }) => (
          <NotificationCard
            notification={item}
            onPress={handlePressNotification}
            onDelete={handleDeleteNotification}
          />
        )}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        onRefresh={handleRefresh}
        ListEmptyComponent={
          isLoading ? null : (
            <View className="pt-[4rem]">
              {hasFailedToLoad ? (
                <NoResults
                  icon={require("../../assets/icons/3d/no-result.webp")}
                  title="Could not load notifications"
                  description="Check your connection and try again."
                  actionLabel="Try again"
                  isActionLoading={isFetching}
                  onAction={() => {
                    void refetch();
                  }}
                />
              ) : (
                <NoResults
                  icon={require("../../assets/icons/3d/notice.webp")}
                  title="No notifications yet"
                  description="Updates about your live classes, notes, exams and notices will show up here."
                  backButton
                  backHref={HOME_PATH}
                />
              )}
            </View>
          )
        }
        ListFooterComponent={
          notifications.length > 0 && (hasMore || (isFetching && page > 1)) ? (
            <InfiniteScrollLoader
              loading={isFetching && page > 1}
              hasMore={hasMore}
              endText="You're all caught up"
            />
          ) : null
        }
      />

      {termsModal}
    </View>
  );
}
