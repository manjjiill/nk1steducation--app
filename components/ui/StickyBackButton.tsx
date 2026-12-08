import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import {
  Pressable,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useFocusEffect } from "expo-router";

import {
  getStickyBack,
  registerStickyBack,
  subscribeStickyBack,
  unregisterStickyBack,
} from "../../lib/navigation/stickyBack";

/** Spacing of the page banner: `px-4` and `pt-2` below the safe area. */
export const BACK_BUTTON_LEFT = 16;
export const BACK_BUTTON_TOP_GAP = 8;

/** Size only; shared with the banner's placeholder so the layout matches. */
export const BACK_BUTTON_SIZE_CLASSNAME = "h-9 w-12";

/** The one back-button look used across the app. */
export const BACK_BUTTON_CLASSNAME = `${BACK_BUTTON_SIZE_CLASSNAME} items-center justify-center rounded-md bg-light-primary`;

export function BackButtonIcon({
  color = "rgba(255,255,255,0.95)",
}: {
  color?: string;
}) {
  return <Ionicons name="arrow-back" size={15} color={color} />;
}

/*
 * "light" suits soft, light headers (e.g. checkout's gradient), where the
 * solid primary button stands out too much.
 */
const LIGHT_BACK_BUTTON_CLASSNAME = `${BACK_BUTTON_SIZE_CLASSNAME} items-center justify-center rounded-md border border-white/90 bg-white/70`;

type BackButtonProps = {
  onPress: PressableProps["onPress"];
  disabled?: boolean;
  /** Positioning only, e.g. "absolute left-5" or "mr-4". */
  className?: string;
  style?: StyleProp<ViewStyle>;
  variant?: "primary" | "light";
};

/**
 * Back button for screens that do not use the page banner (video player,
 * PDF viewer, discussions, checkout…), so they match the banner's button.
 */
export function BackButton({
  onPress,
  disabled = false,
  className = "",
  style,
  variant = "primary",
}: BackButtonProps) {
  const isLight = variant === "light";

  return (
    <Pressable
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      accessibilityState={{ disabled }}
      hitSlop={10}
      onPress={onPress}
      style={style}
      className={`${isLight ? LIGHT_BACK_BUTTON_CLASSNAME : BACK_BUTTON_CLASSNAME} ${
        disabled ? "opacity-40" : "active:opacity-75"
      } ${className}`}
    >
      <BackButtonIcon color={isLight ? "rgba(0,0,0,0.8)" : undefined} />
    </Pressable>
  );
}

type StickyBackSlotProps = {
  onPress: () => void;
  /** `false` keeps the space but shows no button. */
  visible?: boolean;
  disabled?: boolean;
};

/**
 * Put this where a screen's back button belongs, at the top-left of its
 * header (16px from the left, 8px below the safe area).
 *
 * While the screen is focused the button is drawn by the sticky host above
 * the navigator, so it does not scroll away, and this only keeps its space.
 * When the screen is not focused the button is drawn here, so it is still
 * visible underneath during a swipe-back or a transition.
 */
export function StickyBackSlot({
  onPress,
  visible = true,
  disabled = false,
}: StickyBackSlotProps) {
  const onPressRef = useRef(onPress);
  onPressRef.current = onPress;

  const [isFocused, setIsFocused] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);

      const id = visible
        ? registerStickyBack({
            onPress: () => onPressRef.current(),
            disabled,
          })
        : null;

      return () => {
        setIsFocused(false);

        if (id !== null) {
          unregisterStickyBack(id);
        }
      };
    }, [visible, disabled]),
  );

  if (visible && !isFocused) {
    return <BackButton onPress={onPress} disabled={disabled} />;
  }

  return <View pointerEvents="none" className={BACK_BUTTON_SIZE_CLASSNAME} />;
}

/**
 * Draws the focused screen's back button above the navigator, at exactly the
 * spot it has inside the page banner, so it stays visible while scrolling.
 * Rendered once, in the root layout.
 */
export default function StickyBackButtonHost() {
  const insets = useSafeAreaInsets();

  const entry = useSyncExternalStore(
    subscribeStickyBack,
    getStickyBack,
    getStickyBack,
  );

  if (!entry) {
    return null;
  }

  return (
    <Pressable
      disabled={entry.disabled}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      accessibilityState={{ disabled: entry.disabled }}
      hitSlop={8}
      onPress={entry.onPress}
      className={`${BACK_BUTTON_CLASSNAME} ${
        entry.disabled ? "opacity-40" : "opacity-100"
      }`}
      style={{
        position: "absolute",
        top: insets.top + BACK_BUTTON_TOP_GAP,
        left: BACK_BUTTON_LEFT,
        zIndex: 50,
      }}
    >
      <BackButtonIcon />
    </Pressable>
  );
}
