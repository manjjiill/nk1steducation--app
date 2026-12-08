import { useEffect } from "react";
import { AppState } from "react-native";
import { router, type Href } from "expo-router";

import { ESEWA_RETURN_PATH, getPendingEsewaPayment } from "./esewa";

/** Older pending payments are left to the backend's scheduled checks. */
const MAX_PENDING_AGE_MS = 30 * 60 * 1000;

/*
 * Gives eSewa's own return link the first chance: it opens the return screen,
 * which clears the pending payment, so this check then finds nothing.
 */
const DEEPLINK_GRACE_MS = 1200;

/**
 * Used on the checkout screens. When the student comes back to the app
 * without eSewa's return link (e.g. by switching apps), confirm the payment
 * they started instead of leaving them on the checkout.
 */
export function useEsewaReturnOnForeground() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;

      if (timer) clearTimeout(timer);

      timer = setTimeout(async () => {
        const pending = await getPendingEsewaPayment();

        if (!pending || Date.now() - pending.startedAt > MAX_PENDING_AGE_MS) {
          return;
        }

        router.push({
          pathname: ESEWA_RETURN_PATH,
          params: { MerchantTxnId: pending.merchantTxnId },
        } as Href);
      }, DEEPLINK_GRACE_MS);
    });

    return () => {
      if (timer) clearTimeout(timer);
      subscription.remove();
    };
  }, []);
}
