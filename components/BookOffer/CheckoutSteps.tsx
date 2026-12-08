import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { RupeeText } from "@/components/ui/Price";

const TRUCK = 30;
const DOT = 16;
const TRACK_TOP = (TRUCK - 3) / 2;

/**
 * The checkout's progress, as on the website: a track with a stop per step
 * and a small truck that drives to the current one. Finished stops are
 * ticked and the track fills in behind the truck.
 */
export default function CheckoutSteps({
  steps,
  current,
}: {
  steps: readonly string[];
  /** Index of the step in view. */
  current: number;
}) {
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const last = steps.length - 1;

  // 0..1 along the track.
  const progress = useSharedValue(Math.max(0, current - 1) / last);
  const hop = useSharedValue(0);

  useEffect(() => {
    const target = current / last;
    if (reduceMotion) {
      progress.value = target;
      return;
    }
    progress.value = withDelay(
      150,
      withTiming(target, {
        duration: 850,
        easing: Easing.bezier(0.3, 0.7, 0.2, 1),
      }),
    );
    // A little bounce while driving.
    hop.value = withDelay(
      150,
      withSequence(
        withTiming(-3, { duration: 220 }),
        withTiming(0, { duration: 220 }),
        withTiming(-2, { duration: 200 }),
        withTiming(0, { duration: 200 }),
      ),
    );
  }, [current, hop, last, progress, reduceMotion]);

  const fillStyle = useAnimatedStyle(() => ({
    width: progress.value * width,
  }));
  const truckStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: progress.value * width - TRUCK / 2 },
      { translateY: hop.value },
    ],
  }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${current + 1} of ${steps.length}: ${steps[current]}`}
      // Side space keeps the first and last stops and labels on screen.
      style={{ marginHorizontal: 26, height: 54 }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {/* Track, and the part already travelled */}
      <View
        style={{
          position: "absolute",
          top: TRACK_TOP,
          left: 0,
          right: 0,
          height: 3,
          borderRadius: 2,
        }}
        className="bg-black/10"
      />
      <Animated.View
        style={[
          {
            position: "absolute",
            top: TRACK_TOP,
            left: 0,
            height: 3,
            borderRadius: 2,
          },
          fillStyle,
        ]}
        className="bg-light-primary"
      />

      {steps.map((label, index) => {
        const done = index < current;
        const active = index === current;
        const x = (index / last) * width;

        return (
          <View
            key={label}
            style={{
              position: "absolute",
              top: 0,
              left: x - 50,
              width: 100,
              alignItems: "center",
            }}
          >
            <View
              style={{
                marginTop: (TRUCK - DOT) / 2,
                width: DOT,
                height: DOT,
                borderRadius: DOT / 2,
                borderWidth: 2,
                alignItems: "center",
                justifyContent: "center",
              }}
              className={
                done
                  ? "border-light-primary bg-light-primary"
                  : active
                    ? "border-light-primary bg-white"
                    : "border-black/20 bg-white"
              }
            >
              {done ? (
                <Ionicons name="checkmark" size={10} color="#ffffff" />
              ) : null}
            </View>
            <RupeeText
              style={{ marginTop: active ? 12 : 9 }}
              className={`font-saansBold text-[10.5px] ${
                active
                  ? "text-light-primary"
                  : done
                    ? "text-black/70"
                    : "text-black/35"
              }`}
            >
              {label.toUpperCase()}
            </RupeeText>
          </View>
        );
      })}

      {/* The truck, parked on the current stop */}
      {width > 0 ? (
        <Animated.View
          style={[
            {
              position: "absolute",
              top: 0,
              left: 0,
              width: TRUCK,
              height: TRUCK,
              borderRadius: TRUCK / 2,
              borderWidth: 3,
              borderColor: "#ffffff",
              alignItems: "center",
              justifyContent: "center",
              shadowColor: "#5749da",
              shadowOpacity: 0.4,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 3 },
              elevation: 4,
            },
            truckStyle,
          ]}
          className="bg-light-primary"
        >
          <MaterialCommunityIcons
            name="truck-delivery-outline"
            size={15}
            color="#ffffff"
          />
        </Animated.View>
      ) : null}
    </View>
  );
}
