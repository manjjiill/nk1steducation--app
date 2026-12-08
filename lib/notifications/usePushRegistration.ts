import { useEffect } from "react";
import { AppState } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import * as Notifications from "expo-notifications";
import { getAccessToken } from "../auth/token-store";
import { ApiError } from "../api/client";
import { registerDeviceForPushNotifications } from "./push";
import { pushSessionGate } from "./sessionGate";

/** One root hook owns reconciliation; permission prompts belong to the inbox button. */
export function usePushRegistration(userId: string | null) {
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let running = false;
    let rerun = false;
    let lastNativeToken: string | undefined;

    const reconcile = async (event: string, attempt = 0) => {
      if (stopped || !pushSessionGate.snapshot()) return;
      if (running) { rerun = true; return; }
      if (timer) clearTimeout(timer);
      const session = pushSessionGate.snapshot()!;
      running = true;
      let retry = false;
      try {
        const outcome = await registerDeviceForPushNotifications({ promptIfNeeded: false, event });
        retry = outcome.status === "skipped" && outcome.reason === "token-unavailable";
      } catch (error) {
        retry = !(error instanceof ApiError) || error.status === 408 || error.status === 429 || error.status >= 500;
      } finally {
        running = false;
      }
      if (stopped) return;
      if (rerun) {
        rerun = false;
        timer = setTimeout(() => { void reconcile("pending-lifecycle-event"); }, 250);
      } else if (retry && attempt < 3 && pushSessionGate.isCurrent(session)) {
        timer = setTimeout(() => { void reconcile("retry", attempt + 1); }, 2000 * 2 ** attempt);
      }
    };

    const unsubscribeSession = pushSessionGate.subscribe(() => {
      if (timer) clearTimeout(timer);
      void reconcile("session-change");
    });
    const activity = AppState.addEventListener("change", (state) => {
      if (state === "active") void reconcile("app-active");
    });
    let wasConnected = false;
    const connectivity = NetInfo.addEventListener((state) => {
      const connected = state.isConnected === true && state.isInternetReachable !== false;
      if (connected && !wasConnected) void reconcile("connectivity-restored");
      wasConnected = connected;
    });
    const tokens = Notifications.addPushTokenListener((token) => {
      const value = String(token.data);
      if (value === lastNativeToken) return;
      lastNativeToken = value;
      // The native token is only a signal; registration obtains a new Expo token.
      void reconcile("token-change");
    });

    void (async () => {
      const revision = pushSessionGate.getRevision();
      if (userId && await getAccessToken() && !stopped &&
          pushSessionGate.getRevision() === revision) {
        pushSessionGate.restore(userId);
        void reconcile("session-restored");
      }
    })();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      unsubscribeSession();
      activity.remove();
      connectivity();
      tokens.remove();
    };
  }, [userId]);
}
