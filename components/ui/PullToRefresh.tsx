import React, {
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Easing,
  FlatList,
  type FlatListProps,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from "react-native";

import LoadingIcon from "../../assets/icons/loading.svg";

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

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, milliseconds);
  });

const REFRESH_INDICATOR_CLEARANCE = 70;
const REFRESH_EXIT_DELAY_MS = 120;
const NATIVE_REFRESH_RELEASE_DELAY_MS = 240;
const REFRESH_SPACER_COLLAPSE_MS = 220;

function RefreshIndicatorContent({ active = true }: { active?: boolean }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      progress.stopAnimation();
      progress.setValue(0);
      return;
    }

    const animation = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 850,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    animation.start();

    return () => {
      animation.stop();
    };
  }, [active, progress]);

  const rotation = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const scale = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.9, 1.05, 0.9],
  });

  return (
    <View style={styles.indicator}>
      <Animated.View
        style={{
          transform: [{ rotate: rotation }, { scale }],
        }}
      >
        <LoadingIcon width={38} height={38} />
      </Animated.View>

      <Text className="mt-1 font-saansBold text-[11px] uppercase tracking-tight text-light-primary">
        REFRESHING
      </Text>
    </View>
  );
}

function renderListHeader(
  header: FlatListProps<unknown>["ListHeaderComponent"],
) {
  if (!header) {
    return null;
  }

  if (React.isValidElement(header)) {
    return header;
  }

  return React.createElement(header);
}

export type PullToRefreshFlatListProps<ItemT> = Omit<
  FlatListProps<ItemT>,
  "onRefresh" | "refreshing" | "refreshControl"
> & {
  /** Optional work to run after the native pull gesture reaches its threshold. */
  onRefresh?: () => Promise<void> | void;
  /** Keeps quick/local refreshes visible long enough for the animation to read. */
  minimumRefreshDurationMs?: number;
  /** Positions the custom indicator below a status bar or fixed header. */
  indicatorTopOffset?: number;
  containerStyle?: StyleProp<ViewStyle>;
  listRef?: React.Ref<FlatList<ItemT>>;
};

/**
 * A virtualized, reusable pull-to-refresh list with a custom loading indicator.
 * `onRefresh` is optional, so a screen can test the interaction without making
 * a network request and add real refresh work later without changing the UI.
 */
export function PullToRefreshFlatList<ItemT>({
  onRefresh,
  minimumRefreshDurationMs = 900,
  indicatorTopOffset = 12,
  containerStyle,
  listRef,
  ListHeaderComponent,
  ...flatListProps
}: PullToRefreshFlatListProps<ItemT>) {
  const [refreshing, setRefreshing] = useState(false);
  const [refreshIndicatorVisible, setRefreshIndicatorVisible] = useState(false);
  const refreshingRef = useRef(false);
  const refreshSpacerHeight = useRef(new Animated.Value(0)).current;

  const animateRefreshSpacer = useCallback(
    (toValue: number, duration: number) =>
      new Promise<void>((resolve) => {
        refreshSpacerHeight.stopAnimation();
        Animated.timing(refreshSpacerHeight, {
          toValue,
          duration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start(() => resolve());
      }),
    [refreshSpacerHeight],
  );

  const handleRefresh = useCallback(async () => {
    if (refreshingRef.current) {
      return;
    }

    refreshingRef.current = true;
    setRefreshIndicatorVisible(true);
    setRefreshing(true);

    const heldSpacerHeight =
      indicatorTopOffset + REFRESH_INDICATOR_CLEARANCE;

    void animateRefreshSpacer(heldSpacerHeight, 140);

    try {
      await Promise.all([
        Promise.resolve().then(() => onRefresh?.()),
        wait(minimumRefreshDurationMs),
      ]);
    } catch (error) {
      console.warn("Pull-to-refresh failed", error);
    } finally {
      setRefreshIndicatorVisible(false);
      await wait(REFRESH_EXIT_DELAY_MS);
      setRefreshing(false);
      await wait(NATIVE_REFRESH_RELEASE_DELAY_MS);
      await animateRefreshSpacer(0, REFRESH_SPACER_COLLAPSE_MS);
      refreshingRef.current = false;
    }
  }, [
    animateRefreshSpacer,
    indicatorTopOffset,
    minimumRefreshDurationMs,
    onRefresh,
  ]);

  const originalListHeader = renderListHeader(
    ListHeaderComponent as FlatListProps<unknown>["ListHeaderComponent"],
  );

  const listHeader = (
    <View>
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.refreshHeader, { height: refreshSpacerHeight }]}
      >
        {refreshIndicatorVisible ? (
          <View style={{ paddingTop: indicatorTopOffset }}>
            <RefreshIndicatorContent />
          </View>
        ) : null}
      </Animated.View>
      {originalListHeader}
    </View>
  );

  return (
    <View style={[styles.container, containerStyle]}>
      <FlatList
        {...flatListProps}
        ref={listRef}
        alwaysBounceVertical
        ListHeaderComponent={listHeader}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void handleRefresh();
            }}
            tintColor="transparent"
            // Android may fall back to its default spinner when a transparent
            // color is supplied. Use a white spinner/background so the native
            // indicator is visually hidden behind our custom animation.
            colors={Platform.OS === "android" ? ["#FFFFFF"] : ["transparent"]}
            progressBackgroundColor={
              Platform.OS === "android" ? "#FFFFFF" : "transparent"
            }
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  refreshHeader: {
    overflow: "hidden",
    alignItems: "center",
  },
  indicator: {
    alignItems: "center",
    justifyContent: "center",
  },
});
