import React, { useEffect, useState } from "react";
import { Pressable, Text } from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import {
  clearStartBatch,
  setStartBatch,
  useStartBatchSlug,
} from "@/lib/home/startBatch";
import StartBatchIntro from "./StartBatchIntro";

type Props = {
  userId: string;
  slug: string;
  title: string;
};

/**
 * "Open on start" switch on a batch's Explore page. On: the app opens
 * straight to this batch next time. Only one batch holds it at a time.
 */
export default function StartBatchToggle({ userId, slug, title }: Props) {
  const active = useStartBatchSlug(userId) === slug;
  const [introVisible, setIntroVisible] = useState(false);

  const on = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    on.value = withTiming(active ? 1 : 0, { duration: 180 });
  }, [active, on]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      on.value,
      [0, 1],
      ["rgba(0,0,0,0.18)", "#5749da"],
    ),
  }));
  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: on.value * 14 }],
  }));

  const toggle = async () => {
    if (active) {
      await clearStartBatch();
      return;
    }

    await setStartBatch({ userId, slug, title });

    // Every time it is turned on: the animated explanation of what it does.
    setIntroVisible(true);
  };

  return (
    <>
      <Pressable
        onPress={() => void toggle()}
        accessibilityRole="switch"
        accessibilityState={{ checked: active }}
        accessibilityLabel="Open this batch when the app starts"
        hitSlop={8}
        className="h-9 flex-row items-center gap-2 rounded-full bg-white/80 pl-3.5 pr-2"
      >
        <Text className="font-saansSemiBold text-[13px] tracking-tight text-black/75">
          Open on start
        </Text>

        <Animated.View
          style={[
            { width: 34, height: 20, borderRadius: 10, padding: 2 },
            track,
          ]}
        >
          <Animated.View
            style={[
              {
                width: 16,
                height: 16,
                borderRadius: 8,
                backgroundColor: "#ffffff",
              },
              knob,
            ]}
          />
        </Animated.View>
      </Pressable>

      <StartBatchIntro
        visible={introVisible}
        batchTitle={title}
        onClose={() => setIntroVisible(false)}
      />
    </>
  );
}
