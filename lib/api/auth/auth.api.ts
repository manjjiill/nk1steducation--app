import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from "../../auth/token-store";
import { ApiError, apiFetch, isUnauthorizedError } from "../client";
import type {
  AuthResponse,
  ForgotPasswordInput,
  ForgotPasswordResponse,
  GoogleLoginInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdatePasswordInput,
  UpdateProfileInput,
  User,
  UserResponse,
} from "./auth.type";
import { clearPersistedAuth, OFFLINE_USER_CACHE_KEY } from "./auth-storage";
import { unregisterDeviceForPushNotifications } from "../../notifications/push";
import { pushSessionGate } from "../../notifications/sessionGate";

async function cacheUserProfile(user: User) {
  try {
    await AsyncStorage.setItem(OFFLINE_USER_CACHE_KEY, JSON.stringify(user));
  } catch (error) {
    // Profile caching is optional and must never invalidate a real login.
    console.warn("Unable to cache the current user profile", error);
  }
}

async function readCachedUserProfile(): Promise<User | null> {
  try {
    const cachedUserData = await AsyncStorage.getItem(OFFLINE_USER_CACHE_KEY);

    if (!cachedUserData) {
      return null;
    }

    const cachedUser = JSON.parse(cachedUserData) as Partial<User>;

    if (typeof cachedUser?._id !== "string") {
      await AsyncStorage.removeItem(OFFLINE_USER_CACHE_KEY);
      return null;
    }

    return cachedUser as User;
  } catch (error) {
    console.warn("Unable to read the cached user profile", error);
    await AsyncStorage.removeItem(OFFLINE_USER_CACHE_KEY).catch(() => undefined);
    return null;
  }
}

async function persistAuthenticatedUser(params: {
  user: User;
  accessToken: string;
  refreshToken?: string;
}) {
  await pushSessionGate.change(params.user._id, async () => {
    // Direct account changes also detach the device while old credentials work.
    if (await getAccessToken()) await unregisterDeviceForPushNotifications();
    await saveTokens({
      accessToken: params.accessToken,
      refreshToken: params.refreshToken,
    });
    await cacheUserProfile(params.user);
  });
}

function extractAuthData(response: AuthResponse): {
  user: User;
  accessToken: string;
  refreshToken?: string;
} {
  const user = response?.data?.user;
  const accessToken = response?.data?.accessToken;
  const refreshToken = response?.data?.refreshToken;

  if (response.status !== "success") {
    throw new Error("Authentication failed");
  }

  if (!user) {
    throw new Error("User not found in auth response");
  }

  if (!accessToken) {
    throw new Error("Access token not found in auth response");
  }

  return {
    user,
    accessToken,
    refreshToken,
  };
}

export async function login(input: LoginInput): Promise<User> {
  const response = await apiFetch<AuthResponse>("/v2/mobile-auth/login", {
    method: "POST",
    auth: false,
    body: JSON.stringify(input),
  });

  const { user, accessToken, refreshToken } = extractAuthData(response);

  await persistAuthenticatedUser({
    user,
    accessToken,
    refreshToken,
  });

  return user;
}

export async function register(input: RegisterInput): Promise<User> {
  const response = await apiFetch<AuthResponse>("/v2/mobile-auth/signup", {
    method: "POST",
    auth: false,
    body: JSON.stringify(input),
  });

  const { user, accessToken, refreshToken } = extractAuthData(response);

  await persistAuthenticatedUser({
    user,
    accessToken,
    refreshToken,
  });

  return user;
}

export async function logout(): Promise<void> {
  const { accessToken, refreshToken } = await pushSessionGate.change(null, async () => {
    const [accessToken, refreshToken] = await Promise.all([
      getAccessToken(),
      getRefreshToken(),
    ]);
    if (accessToken) await unregisterDeviceForPushNotifications();
    await clearPersistedAuth();
    return { accessToken, refreshToken };
  });

  if (!accessToken && !refreshToken) {
    return;
  }

  const cookie = [
    accessToken ? `accessToken=${accessToken}` : null,
    refreshToken ? `refreshToken=${refreshToken}` : null,
  ]
    .filter((value): value is string => Boolean(value))
    .join("; ");

  try {
    await apiFetch("/v2/mobile-auth/logout", {
      method: "DELETE",
      auth: false,
      headers: {
        ...(cookie ? { Cookie: cookie } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });
  } catch (error) {
    // Local logout has completed; a network failure must not restore it.
    console.warn("Unable to notify the server about logout", error);
  }
}

export async function resetPassword(input: ResetPasswordInput): Promise<User> {
  const response = await apiFetch<AuthResponse>(
    "/v2/mobile-auth/reset-my-password",
    {
      method: "PATCH",
      auth: false,
      body: JSON.stringify(input),
    },
  );

  const { user, accessToken, refreshToken } = extractAuthData(response);

  await persistAuthenticatedUser({
    user,
    accessToken,
    refreshToken,
  });

  return user;
}

export async function getCurrentUser(
  signal?: AbortSignal,
): Promise<User | null> {
  const token = await getAccessToken();

  if (!token) {
    return null;
  }

  try {
    const response = await apiFetch<{
      status: "success" | "fail";
      data?: {
        user?: User;
      };
      user?: User;
    }>("/v1/users/me", { signal });

    const fetchedUser = response.data?.user ?? response.user ?? null;

    if (response.status === "success" && fetchedUser) {
      await cacheUserProfile(fetchedUser);
      return fetchedUser;
    }

    // A reachable server rejected an otherwise malformed/invalid session.
    await clearPersistedAuth();
    return null;
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    if (isUnauthorizedError(error)) {
      return null;
    }

    if (error instanceof ApiError && error.status === 403) {
      try {
        await clearPersistedAuth();
      } catch (storageError) {
        console.error("Failed to clear a rejected session", storageError);
      }

      return null;
    }

    /*
     * Offline fallback is allowed only while the same token still exists.
     * A 401 clears that token, so cached profile metadata can never resurrect
     * an expired session.
     */
    const currentToken = await getAccessToken();

    if (!currentToken || currentToken !== token) {
      return null;
    }

    return readCachedUserProfile();
  }
}

export async function updateProfile(
  input: UpdateProfileInput | FormData,
): Promise<User> {
  const isFormData = input instanceof FormData;

  const response = await apiFetch<UserResponse>("/v1/users/update-me", {
    method: "PATCH",
    body: isFormData ? input : JSON.stringify(input),
    headers: isFormData
      ? undefined
      : {
          "Content-Type": "application/json",
        },
  });

  if (response.status !== "success") {
    throw new Error("Profile update failed");
  }

  const user = response.data?.user ?? null;

  if (!user) {
    throw new Error("Updated user not found in response");
  }

  await cacheUserProfile(user);

  return user;
}

export async function updatePassword(
  input: UpdatePasswordInput,
): Promise<User> {
  const response = await apiFetch<UserResponse>(
    "/v1/users/update-my-password",
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );

  if (response.status !== "success") {
    throw new Error("Password update failed");
  }

  const user = response.data?.user ?? null;

  if (!user) {
    throw new Error("Updated user not found in response");
  }

  await cacheUserProfile(user);

  return user;
}

export async function forgotPassword(
  input: ForgotPasswordInput,
): Promise<string> {
  const response = await apiFetch<ForgotPasswordResponse>(
    "/v1/users/forgot-my-password",
    {
      method: "POST",
      auth: false,
      body: JSON.stringify(input),
    },
  );

  if (response.status !== "success") {
    throw new Error("Failed to send password reset email");
  }

  return response.message;
}

export async function loginWithGoogle(input: GoogleLoginInput): Promise<User> {
  const response = await apiFetch<AuthResponse>("/v2/mobile-auth/google", {
    method: "POST",
    auth: false,
    body: JSON.stringify(input),
  });

  const { user, accessToken, refreshToken } = extractAuthData(response);

  await persistAuthenticatedUser({
    user,
    accessToken,
    refreshToken,
  });

  return user;
}
