import React, { useEffect, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

import { Button } from "@/components/ui/Button";

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const INK = "#3f3d4a";
const PRIMARY = "#5749da";
const LOOP_MS = 4400;

/** 0 before `from`, 1 after `to`, linear in between. */
function ramp(value: number, from: number, to: number) {
  "worklet";
  return interpolate(value, [from, to], [0, 1], "clamp");
}

/** Fades in between `from` and `to`, and out again as the loop ends. */
function useAppear(p: SharedValue<number>, from: number, to: number) {
  return useAnimatedProps(() => ({
    opacity: ramp(p.value, from, to) * (1 - ramp(p.value, 0.93, 0.99)),
  }));
}

function Tile({ p, index }: { p: SharedValue<number>; index: number }) {
  const start = 0.46 + index * 0.045;
  const props = useAppear(p, start, start + 0.07);
  const column = index % 2;
  const row = Math.floor(index / 2);

  return (
    <AnimatedRect
      x={112 + column * 33}
      y={66 + row * 31}
      width={27}
      height={25}
      rx={7}
      fill="#ffffff"
      animatedProps={props}
    />
  );
}

/**
 * A looping picture of the feature: the switch goes on, the app is tapped
 * open, and it lands straight on the batch's menu.
 */
function StartBatchAnimation() {
  const reduceMotion = useReducedMotion();
  const p = useSharedValue(reduceMotion ? 0.85 : 0);

  useEffect(() => {
    if (reduceMotion) return;

    p.value = withRepeat(
      withTiming(1, { duration: LOOP_MS, easing: Easing.linear }),
      -1,
    );

    return () => cancelAnimation(p);
  }, [p, reduceMotion]);

  // The switch on the small card: off -> on, back to off as the loop ends.
  const knob = useAnimatedProps(() => ({
    cx: 223.5 + 15 * (ramp(p.value, 0.04, 0.14) - ramp(p.value, 0.95, 1)),
  }));
  const trackOn = useAnimatedProps(() => ({
    opacity: ramp(p.value, 0.04, 0.14) - ramp(p.value, 0.95, 1),
  }));

  // The app icon on the phone, tapped, then replaced by the batch.
  const icon = useAnimatedProps(() => ({
    opacity: 1 - ramp(p.value, 0.36, 0.44) + ramp(p.value, 0.95, 1),
  }));
  const tapRing = useAnimatedProps(() => {
    const t = ramp(p.value, 0.22, 0.36);
    return { r: 9 + t * 15, opacity: t === 0 || t === 1 ? 0 : 0.55 * (1 - t) };
  });
  const tapDot = useAnimatedProps(() => ({
    opacity: ramp(p.value, 0.18, 0.22) - ramp(p.value, 0.34, 0.4),
  }));

  const heading = useAppear(p, 0.4, 0.48);

  return (
    <Svg width="100%" height={190} viewBox="0 0 280 190">
      {/* ground */}
      <Line x1={28} y1={177} x2={266} y2={177} stroke={INK} strokeWidth={1.3} />

      {/* phone */}
      <Rect
        x={95}
        y={13}
        width={94}
        height={164}
        rx={15}
        fill="#ffffff"
        stroke={INK}
        strokeWidth={1.5}
      />
      <Circle cx={108} cy={26} r={2.2} fill={INK} />
      <Circle cx={116} cy={26} r={2.2} fill={INK} />
      <Circle cx={124} cy={26} r={2.2} fill={INK} />
      <Rect
        x={103}
        y={36}
        width={78}
        height={130}
        rx={9}
        fill={PRIMARY}
        stroke={INK}
        strokeWidth={1.2}
      />

      {/* the app icon */}
      <AnimatedRect
        x={123}
        y={82}
        width={38}
        height={38}
        rx={11}
        fill="#ffffff"
        animatedProps={icon}
      />
      <AnimatedPath
        d="M142 92 L155 98.5 L142 105 L129 98.5 Z M134 103 V108 C138 111.5 146 111.5 150 108 V103"
        fill="none"
        stroke={PRIMARY}
        strokeWidth={2.2}
        strokeLinejoin="round"
        strokeLinecap="round"
        animatedProps={icon}
      />
      <AnimatedCircle
        cx={142}
        cy={101}
        fill="none"
        stroke="#ffffff"
        strokeWidth={2}
        animatedProps={tapRing}
      />
      <AnimatedCircle
        cx={142}
        cy={101}
        r={6}
        fill={INK}
        animatedProps={tapDot}
      />

      {/* the batch menu it opens to */}
      <AnimatedRect
        x={112}
        y={46}
        width={40}
        height={6}
        rx={3}
        fill="#ffffff"
        animatedProps={heading}
      />
      <AnimatedRect
        x={112}
        y={56}
        width={26}
        height={3.5}
        rx={1.75}
        fill="#ffffff"
        fillOpacity={0.6}
        animatedProps={heading}
      />
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <Tile key={index} p={p} index={index} />
      ))}

      {/* the switch, on its own small card */}
      <Rect
        x={186}
        y={122}
        width={78}
        height={44}
        rx={7}
        fill="#ffffff"
        stroke={INK}
        strokeWidth={1.3}
      />
      <Circle cx={194} cy={129} r={1.4} fill={INK} />
      <Circle cx={199.5} cy={129} r={1.4} fill={INK} />
      <Circle cx={205} cy={129} r={1.4} fill={INK} />
      <Rect x={190} y={134} width={70} height={28} rx={5} fill="#ebecf2" />
      <Rect
        x={196}
        y={145.5}
        width={10}
        height={5}
        rx={2.5}
        fill={INK}
        fillOpacity={0.55}
      />
      <Rect x={214} y={138.5} width={34} height={19} rx={9.5} fill="#c9cad4" />
      <AnimatedRect
        x={214}
        y={138.5}
        width={34}
        height={19}
        rx={9.5}
        fill={PRIMARY}
        animatedProps={trackOn}
      />
      <Rect
        x={214}
        y={138.5}
        width={34}
        height={19}
        rx={9.5}
        fill="none"
        stroke={INK}
        strokeWidth={1.2}
      />
      <AnimatedCircle
        cy={148}
        r={6.5}
        fill="#ffffff"
        stroke={INK}
        strokeWidth={1.2}
        animatedProps={knob}
      />

      {/* a few sparks, in the reference's spare style */}
      <Path
        d="M56 58 v10 M51 63 h10 M70 96 v7 M66.5 99.5 h7 M226 52 v8 M222 56 h8"
        stroke={PRIMARY}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

type Props = {
  visible: boolean;
  batchTitle: string;
  onClose: () => void;
  /**
   * "enabled": just switched on, closes itself after a short countdown.
   * "info": opened from the badge on a batch card; explains how to turn it off.
   */
  variant?: "enabled" | "info";
  /** "info" only: takes the student to the batch's Explore page. */
  onOpenExplore?: () => void;
};

const AUTO_CLOSE_SECONDS = 20;

// A soft, nearly critically damped spring: settles in one motion, no wobble.
const CARD_SPRING = { mass: 1, damping: 26, stiffness: 240 } as const;
const EXIT_MS = 180;

/** What "open on start" does: after switching it on, or from a card's badge. */
export default function StartBatchIntro({
  visible,
  batchTitle,
  onClose,
  variant = "enabled",
  onOpenExplore,
}: Props) {
  const [mounted, setMounted] = useState(visible);
  const [secondsLeft, setSecondsLeft] = useState(AUTO_CLOSE_SECONDS);
  const backdropShown = useSharedValue(0);
  const cardShown = useSharedValue(0);
  const autoClose = variant === "enabled";

  useEffect(() => {
    if (visible) {
      setMounted(true);
      backdropShown.value = withTiming(1, {
        duration: 240,
        easing: Easing.out(Easing.quad),
      });
      cardShown.value = withSpring(1, CARD_SPRING);
      return;
    }

    backdropShown.value = withTiming(0, { duration: EXIT_MS });
    cardShown.value = withTiming(0, {
      duration: EXIT_MS,
      easing: Easing.in(Easing.quad),
    });
    const timer = setTimeout(() => setMounted(false), EXIT_MS + 20);
    return () => clearTimeout(timer);
  }, [backdropShown, cardShown, visible]);

  // "Got it (3)" counts down and closes the modal when it reaches zero.
  useEffect(() => {
    if (!visible || !autoClose) return;

    setSecondsLeft(AUTO_CLOSE_SECONDS);
    const interval = setInterval(() => {
      setSecondsLeft((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [autoClose, visible]);

  useEffect(() => {
    if (visible && autoClose && secondsLeft === 0) onClose();
  }, [autoClose, onClose, secondsLeft, visible]);

  const backdrop = useAnimatedStyle(() => ({
    opacity: backdropShown.value,
  }));
  const card = useAnimatedStyle(() => {
    const t = cardShown.value;
    return {
      opacity: interpolate(t, [0, 0.6], [0, 1], "clamp"),
      transform: [
        { translateY: interpolate(t, [0, 1], [28, 0]) },
        { scale: interpolate(t, [0, 1], [0.94, 1]) },
      ],
    };
  });

  if (!mounted) return null;

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center px-6">
        <Animated.View
          style={[
            {
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: "rgba(0,0,0,0.5)",
            },
            backdrop,
          ]}
        >
          <Pressable className="flex-1" onPress={onClose} />
        </Animated.View>

        <Animated.View
          style={[{ width: "100%", maxWidth: 380 }, card]}
          className="overflow-hidden rounded-3xl bg-white"
          accessibilityViewIsModal
        >
          <View className="bg-light-primary/[.06] px-3 pt-4">
            <StartBatchAnimation />
          </View>

          <View className="px-6 pb-6 pt-5">
            <Text className="font-saansBold text-[11px] text-light-primary">
              {autoClose ? "OPEN ON START IS ON" : "OPENS ON START"}
            </Text>
            <Text className="mt-1.5 font-editorialRegular text-[26px] leading-8 tracking-tight text-black/80">
              {autoClose
                ? "The app now opens right here"
                : "This batch opens first"}
            </Text>

            {autoClose ? (
              <Text className="mt-2.5 font-saansRegular text-[15px] leading-[22px] text-black/65">
                Next time you open the app, it goes straight to{" "}
                <Text className="font-saansSemiBold text-black/85">
                  {batchTitle}
                </Text>
                . Turning this on for another batch switches it off here. You
                can turn it off anytime with the same switch.
              </Text>
            ) : (
              <Text className="mt-2.5 font-saansRegular text-[15px] leading-[22px] text-black/65">
                When you open the app, it goes straight to{" "}
                <Text className="font-saansSemiBold text-black/85">
                  {batchTitle}
                </Text>
                . To turn this off, open the batch&apos;s Explore page and
                switch off{" "}
                <Text className="font-saansSemiBold text-black/85">
                  Open on start
                </Text>{" "}
                at the top.
              </Text>
            )}

            {autoClose ? (
              <Button
                title={`Got it (${secondsLeft})`}
                radius="full"
                onPress={onClose}
                className="mt-6 w-full"
                textClassName="uppercase !font-saansSemiBold !tracking-tight text-sm"
              />
            ) : (
              <>
                {onOpenExplore ? (
                  <Button
                    title="Go to Explore page"
                    radius="full"
                    onPress={onOpenExplore}
                    className="mt-6 w-full"
                    textClassName="uppercase !font-saansSemiBold !tracking-tight text-sm"
                  />
                ) : null}
                <Pressable
                  onPress={onClose}
                  hitSlop={8}
                  className={`${onOpenExplore ? "mt-3" : "mt-6"} h-11 items-center justify-center`}
                >
                  <Text className="font-saansSemiBold text-sm uppercase tracking-tight text-black/60">
                    Close
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
