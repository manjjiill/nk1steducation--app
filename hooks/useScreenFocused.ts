import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";

/**
 * Whether the screen this component is on is the one the student is looking
 * at. Used to pause timers (auto-playing carousels) on screens that are still
 * mounted but hidden behind another tab or screen.
 */
export function useScreenFocused() {
  const [isFocused, setIsFocused] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);

      return () => setIsFocused(false);
    }, []),
  );

  return isFocused;
}
