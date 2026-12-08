import React from "react";
import { Pressable, Text, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useUnreadNotificationCount } from "@/lib/api/notification/notification.hook";

type NotificationBellProps = {
  className?: string;
};

export default function NotificationBell({
  className = "",
}: NotificationBellProps) {
  const router = useRouter();

  const { unreadCount } = useUnreadNotificationCount();

  const hasUnread = unreadCount > 0;
  const badgeLabel = unreadCount > 9 ? "9+" : String(unreadCount);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        hasUnread ? `Notifications, ${unreadCount} unread` : "Notifications"
      }
      hitSlop={10}
      onPress={() => router.push("/notifications")}
      className={`relative h-14 w-14 items-center justify-center rounded-full bg-white ${className}`}
    >
      <Ionicons name="notifications-outline" size={25} color="#000" />

      {hasUnread ? (
        <View className="absolute right-3 top-3 min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-light-accent px-1 py-[1px]">
          <Text className="text-[10px] leading-[13px] font-saansBold text-white">
            {badgeLabel}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
