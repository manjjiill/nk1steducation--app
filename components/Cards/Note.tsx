import { useCallback, useEffect, useRef, useState } from "react";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { ActivityIndicator, AppState, View, Pressable } from "react-native";
import { useFocusEffect } from "expo-router";
import { Swipeable } from "react-native-gesture-handler";
import { H2, P } from "../ui/Typography";
import { Ionicons } from "@expo/vector-icons";
import NetInfo from "@react-native-community/netinfo";
import Toast from "react-native-toast-message";

/** Passed to `onView`: report progress (0 to 1) and stop when cancelled. */
export type NoteViewContext = {
  onProgress: (fraction: number) => void;
  signal: AbortSignal;
};

type NoteCardProps = {
  title: string;
  onView?: (context: NoteViewContext) => void | Promise<void>;
  onDelete?: () => void;
  isDeleting?: boolean;
  hintSwipe?: boolean;
};

export function NoteCard({
  title,
  onView,
  onDelete,
  isDeleting = false,
  hintSwipe = false,
}: NoteCardProps) {
  const swipeableRef = useRef<Swipeable>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [percent, setPercent] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const fill = useSharedValue(0);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${fill.value * 100}%`,
  }));

  const cancelOpening = useCallback(() => {
    if (!abortRef.current) return;
    abortRef.current.abort();
    abortRef.current = null;
    setIsOpening(false);
  }, []);

  // Closing the screen mid-open stops the work.
  useEffect(() => () => abortRef.current?.abort(), []);

  // So does leaving the page (another tab or screen on top)...
  useFocusEffect(useCallback(() => cancelOpening, [cancelOpening]));

  // ...or sending the app to the background.
  useEffect(() => {
    if (!isOpening) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") cancelOpening();
    });
    return () => subscription.remove();
  }, [cancelOpening, isOpening]);

  useEffect(() => {
    if (!hintSwipe || !onDelete) return;

    const openTimer = setTimeout(() => {
      swipeableRef.current?.openLeft();
    }, 600);

    const closeTimer = setTimeout(() => {
      swipeableRef.current?.close();
    }, 1700);

    return () => {
      clearTimeout(openTimer);
      clearTimeout(closeTimer);
    };
  }, [hintSwipe, onDelete]);

  const handleDeletePress = async () => {
    if (!onDelete) return;

    // Check internet connection before attempting to delete
    const networkState = await NetInfo.fetch();

    if (!networkState.isConnected) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "You must be online to remove this saved note.",
      });

      // Close the swipeable row since the action was blocked
      swipeableRef.current?.close();
      return;
    }

    // If online, proceed with the deletion
    onDelete();
  };

  const handleViewPress = async () => {
    if (!onView || isOpening) return;

    const controller = new AbortController();
    abortRef.current = controller;
    fill.value = 0;
    setPercent(0);
    setIsOpening(true);

    // Let React paint the loader before preparing a large encrypted PDF.
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });

    try {
      await onView({
        signal: controller.signal,
        onProgress: (fraction) => {
          if (controller.signal.aborted) return;
          const clamped = Math.min(1, Math.max(0, fraction));
          fill.value = withTiming(clamped, { duration: 180 });
          // Re-render only when the shown number changes.
          setPercent((current) => {
            const next = Math.floor(clamped * 100);
            return next === current ? current : next;
          });
        },
      });
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsOpening(false);
      }
    }
  };

  const handleCancelPress = cancelOpening;

  const renderLeftActions = () => {
    if (!onDelete) return null;

    return (
      <Pressable
        onPress={handleDeletePress}
        disabled={isDeleting}
        className="w-24 rounded-2xl bg-red-500 items-center justify-center mr-3"
      >
        {isDeleting ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="trash-outline" size={14} color="#fff" />

            <P className="text-xs font-saansSemiBold uppercase text-white">
              Delete
            </P>
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <Swipeable
      ref={swipeableRef}
      renderLeftActions={renderLeftActions}
      overshootLeft={false}
      enabled={Boolean(onDelete)}
    >
      <View className="rounded-2xl bg-light-background border border-black/40 py-5 px-3.5">
        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-1">
            <H2
              style={{ lineHeight: 22 }}
              className="text-[1.25rem] font-editorialRegular text-black"
            >
              {title}
            </H2>
          </View>

          {isOpening ? (
            <View className="flex-row items-center gap-2">
              <View
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel={`Opening ${title}`}
                accessibilityValue={{ min: 0, max: 100, now: percent }}
                className="min-w-[6.5rem] overflow-hidden rounded-full bg-light-primary/70"
              >
                <Animated.View
                  style={[
                    {
                      position: "absolute",
                      top: 0,
                      bottom: 0,
                      left: 0,
                      backgroundColor: "#5749da",
                    },
                    fillStyle,
                  ]}
                />
                <View className="flex-row items-center justify-center px-4 py-1.5">
                  <P className="text-xs font-saansSemiBold uppercase text-white">
                    Opening {percent}%
                  </P>
                </View>
              </View>

              <Pressable
                onPress={handleCancelPress}
                accessibilityRole="button"
                accessibilityLabel={`Cancel opening ${title}`}
                hitSlop={8}
                className="h-8 w-8 items-center justify-center rounded-full border border-black/15 active:bg-black/5"
              >
                <Ionicons name="close" size={16} color="rgba(0,0,0,0.65)" />
              </Pressable>
            </View>
          ) : (
            <Pressable
              accessibilityLabel={`View ${title}`}
              accessibilityRole="button"
              onPress={handleViewPress}
              className="min-w-[6.5rem] flex-row items-center justify-center rounded-full bg-light-primary px-5 py-1.5"
            >
              <P className="text-xs font-saansSemiBold uppercase text-white">
                View
              </P>
            </Pressable>
          )}
        </View>
      </View>
    </Swipeable>
  );
}
