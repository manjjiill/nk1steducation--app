import * as SecureStore from "expo-secure-store";

const ACCESS_TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";

/*
 * The tokens are also kept in memory. Every API request needs them, and
 * reading the secure store each time put two slow native calls in front of
 * every request. `undefined` means "not read from the secure store yet";
 * `null` means "read, and there is none".
 */
let cachedAccessToken: string | null | undefined;
let cachedRefreshToken: string | null | undefined;

export async function saveTokens(params: {
  accessToken: string;
  refreshToken?: string;
}) {
  if (!params.accessToken.trim()) {
    throw new Error("Cannot save an empty access token");
  }

  try {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, params.accessToken),
      params.refreshToken
        ? SecureStore.setItemAsync(REFRESH_TOKEN_KEY, params.refreshToken)
        : SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);

    cachedAccessToken = params.accessToken;
    cachedRefreshToken = params.refreshToken || null;
  } catch (error) {
    cachedAccessToken = null;
    cachedRefreshToken = null;

    // Never leave a partially written session behind.
    await Promise.allSettled([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);

    throw error;
  }
}

export async function getAccessToken() {
  if (cachedAccessToken === undefined) {
    const stored = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);

    // A save or clear may have finished while the read was in flight.
    if (cachedAccessToken === undefined) {
      cachedAccessToken = stored;
    }
  }

  return cachedAccessToken;
}

export async function getRefreshToken() {
  if (cachedRefreshToken === undefined) {
    const stored = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);

    if (cachedRefreshToken === undefined) {
      cachedRefreshToken = stored;
    }
  }

  return cachedRefreshToken;
}

export async function clearTokens() {
  // Signed out in memory at once, even if the secure store is slow or fails.
  cachedAccessToken = null;
  cachedRefreshToken = null;

  const results = await Promise.allSettled([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);

  const failedOperation = results.find(
    (result): result is PromiseRejectedResult => result.status === "rejected",
  );

  if (failedOperation) {
    throw failedOperation.reason;
  }
}
