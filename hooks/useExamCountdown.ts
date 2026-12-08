import { useEffect, useState } from "react";
import { AppState } from "react-native";

function secondsUntil(deadlineMs: number) {
  return Math.max(Math.ceil((deadlineMs - Date.now()) / 1000), 0);
}

/**
 * Seconds left until `deadlineMs` (a time on this phone's clock).
 *
 * The value is worked out from the deadline on every tick, not counted down,
 * so it stays right after the phone was locked or the app was in the
 * background, when timers do not run.
 */
export function useExamCountdown(deadlineMs: number | null) {
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    deadlineMs === null ? 0 : secondsUntil(deadlineMs),
  );

  useEffect(() => {
    if (deadlineMs === null) {
      setRemainingSeconds(0);
      return;
    }

    const update = () => setRemainingSeconds(secondsUntil(deadlineMs));

    update();

    const interval = setInterval(update, 1000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") update();
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [deadlineMs]);

  return remainingSeconds;
}
