import React, { useEffect, useId, type ReactNode } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

const SIZE = 900;

/** A large gradient square that turns slowly; clipped by its parent. */
function SpinningGradient({
  colors,
  duration,
}: {
  colors: readonly string[];
  duration: number;
}) {
  const id = useId();
  const reduceMotion = useReducedMotion();
  const turn = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    turn.value = withRepeat(
      withTiming(1, { duration, easing: Easing.linear }),
      -1,
    );
  }, [duration, reduceMotion, turn]);

  const spin = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.value * 360}deg` }],
  }));

  return (
    // Bigger than anything it sits behind, so its corners never show.
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          top: "50%",
          left: "50%",
          width: SIZE,
          height: SIZE,
          marginTop: -SIZE / 2,
          marginLeft: -SIZE / 2,
        },
        spin,
      ]}
    >
      <Svg width={SIZE} height={SIZE}>
        <Defs>
          <LinearGradient id={id} x1="0.4" y1="0.4" x2="0.6" y2="0.6">
            {[...colors, colors[0]].map((color, index, all) => (
              <Stop
                key={index}
                offset={index / (all.length - 1)}
                stopColor={color}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width={SIZE} height={SIZE} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/**
 * A pill or box with a gradient border that keeps flowing round it (the
 * "shuttle" border), like the website's delivery badge. The border is the
 * gap between the edge and the filled inside, so it keeps one thickness.
 */
export default function GradientBorder({
  colors,
  background,
  width = 2,
  radius = 999,
  duration = 3200,
  style,
  children,
}: {
  colors: readonly string[];
  /** The solid colour inside the border. */
  background: string;
  width?: number;
  radius?: number;
  duration?: number;
  style?: ViewStyle;
  children: ReactNode;
}) {
  return (
    <View
      style={[
        { borderRadius: radius, padding: width, overflow: "hidden" },
        style,
      ]}
    >
      <SpinningGradient colors={colors} duration={duration} />
      <View
        style={{
          borderRadius: Math.max(0, radius - width),
          backgroundColor: background,
        }}
      >
        {children}
      </View>
    </View>
  );
}

/**
 * The same flowing border as a backdrop: fills its parent (which must be
 * positioned) and sits behind the parent's content. Put it first inside a
 * card to give the card a shuttle border without changing its layout.
 */
export function GradientRing({
  colors,
  background,
  width = 2,
  radius,
  duration = 3200,
  inset = 0,
}: {
  colors: readonly string[];
  /** The card's solid background, painted inside the ring. */
  background: string;
  width?: number;
  radius: number;
  duration?: number;
  /** Negative values let the ring sit over the card's own border. */
  inset?: number;
}) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: inset,
        right: inset,
        bottom: inset,
        left: inset,
        borderRadius: radius,
        overflow: "hidden",
      }}
    >
      <SpinningGradient colors={colors} duration={duration} />
      <View
        style={{
          position: "absolute",
          top: width,
          right: width,
          bottom: width,
          left: width,
          borderRadius: Math.max(0, radius - width),
          backgroundColor: background,
        }}
      />
    </View>
  );
}

/** The app's primary shuttle colours. */
export const SHUTTLE_PRIMARY = [
  "#5749da",
  "#c4b5fd",
  "#4579c8",
  "#f0abfc",
] as const;
