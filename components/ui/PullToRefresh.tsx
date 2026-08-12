import React, { ReactNode, useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleProp, ViewStyle } from "react-native";

type PullToRefreshProps = {
  children: ReactNode;
  onRefresh?: () => Promise<void> | void;
  contentContainerClassName?: string;
  className?: string;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

export function PullToRefresh({
  children,
  onRefresh,
  contentContainerClassName,
  className,
  contentContainerStyle,
}: PullToRefreshProps) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      await onRefresh?.();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  return (
    <ScrollView
      className={className}
      contentContainerClassName={contentContainerClassName}
      contentContainerStyle={contentContainerStyle}
      showsVerticalScrollIndicator={false}
      bounces
      alwaysBounceVertical
      keyboardShouldPersistTaps="always"
      // Important: let children such as FlatList/Pressable
      // handle their own touch gestures.
      disableScrollViewPanResponder
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor="#6C63FF"
        />
      }
    >
      {children}
    </ScrollView>
  );
}
