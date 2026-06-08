import React from "react";
import { ActivityIndicator, Text, View } from "react-native";

type InfiniteScrollLoaderProps = {
  loading?: boolean;
  hasMore?: boolean;
  empty?: boolean;
  emptyText?: string;
  endText?: string;
};

export function InfiniteScrollLoader({
  loading = false,
  hasMore = true,
  empty = false,
  emptyText = "No data found.",
  endText = "No more items.",
}: InfiniteScrollLoaderProps) {
  if (empty) {
    return (
      <View className="items-center justify-center py-10">
        <Text className="text-sm text-gray-500">{emptyText}</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View className="items-center justify-center py-5">
        <ActivityIndicator />
        <Text className="mt-2 text-xs text-gray-500">Loading more...</Text>
      </View>
    );
  }

  if (!hasMore) {
    return (
      <View className="items-center justify-center py-5">
        <Text className="text-[8px] text-gray-500 font-saansMedium tracking-wide uppercase">{endText}</Text>
      </View>
    );
  }

  return null;
}
