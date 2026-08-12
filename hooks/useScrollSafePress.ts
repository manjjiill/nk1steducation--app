import { useCallback, useRef } from "react";

import type { GestureResponderEvent } from "react-native";

type SafePressHandler = (event: GestureResponderEvent) => void;

export function useScrollSafePress(
  onSafePress: SafePressHandler,
  threshold = 10,
) {
  const touchStart = useRef<{
    x: number;
    y: number;
  } | null>(null);

  const didMove = useRef(false);

  const onTouchStart = useCallback((event: GestureResponderEvent) => {
    touchStart.current = {
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY,
    };

    didMove.current = false;
  }, []);

  const onTouchMove = useCallback(
    (event: GestureResponderEvent) => {
      if (!touchStart.current) {
        return;
      }

      const distanceX = Math.abs(
        event.nativeEvent.pageX - touchStart.current.x,
      );

      const distanceY = Math.abs(
        event.nativeEvent.pageY - touchStart.current.y,
      );

      if (distanceX > threshold || distanceY > threshold) {
        didMove.current = true;
      }
    },
    [threshold],
  );

  const onPress = useCallback(
    (event: GestureResponderEvent) => {
      const shouldIgnore = didMove.current;

      touchStart.current = null;
      didMove.current = false;

      if (shouldIgnore) {
        return;
      }

      onSafePress(event);
    },
    [onSafePress],
  );

  return {
    onTouchStart,
    onTouchMove,
    onPress,
    didMove,
  };
}
