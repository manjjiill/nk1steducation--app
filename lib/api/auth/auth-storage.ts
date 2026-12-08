import { clearTokens } from "@/lib/auth/token-store";
import { notifySessionInvalidated } from "@/lib/auth/session-events";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { pushSessionGate } from "../../notifications/sessionGate";

export const OFFLINE_USER_CACHE_KEY = "@offline_user_profile_cache";

export async function clearPersistedAuth() {
  pushSessionGate.invalidate();
  const results = await Promise.allSettled([
    clearTokens(),
    AsyncStorage.removeItem(OFFLINE_USER_CACHE_KEY),
  ]);

  // In-memory auth must be cleared even if one storage operation fails.
  notifySessionInvalidated();

  const failedOperation = results.find(
    (result): result is PromiseRejectedResult => result.status === "rejected",
  );

  if (failedOperation) {
    throw failedOperation.reason;
  }
}
