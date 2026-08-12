import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  clearTokens,
  getAccessToken,
  saveTokens,
} from "../../auth/token-store";
import { apiFetch } from "../client";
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

  console.log("hii");

  const { user, accessToken, refreshToken } = extractAuthData(response);

  await saveTokens({
    accessToken,
    refreshToken,
  });

  // Cache user data instantly on login
  await AsyncStorage.setItem(OFFLINE_USER_CACHE_KEY, JSON.stringify(user));

  return user;
}

export async function register(input: RegisterInput): Promise<User> {
  const response = await apiFetch<AuthResponse>("/v2/mobile-auth/signup", {
    method: "POST",
    auth: false,
    body: JSON.stringify(input),
  });

  const { user, accessToken, refreshToken } = extractAuthData(response);

  await saveTokens({
    accessToken,
    refreshToken,
  });

  // Cache user data instantly on signup
  await AsyncStorage.setItem(OFFLINE_USER_CACHE_KEY, JSON.stringify(user));

  return user;
}

export async function logout(): Promise<void> {
  try {
    /*
     * Send the authenticated request while the
     * access token still exists.
     */
    await apiFetch("/v2/mobile-auth/logout", {
      method: "DELETE",
    });
  } finally {
    /*
     * Always clear local authentication, even if
     * the server is temporarily unreachable.
     */
    await clearPersistedAuth();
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

  await saveTokens({
    accessToken,
    refreshToken,
  });

  return user;
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const token = await getAccessToken();

    if (!token) {
      return null;
    }

    const response = await apiFetch<{
      status: "success" | "fail";
      data?: {
        user?: User;
      };
      user?: User;
    }>("/v1/users/me");

    const fetchedUser = response.data?.user ?? response.user ?? null;

    if (response.status === "success" && fetchedUser) {
      // ✅ Update the persistent profile cache while online
      await AsyncStorage.setItem(
        OFFLINE_USER_CACHE_KEY,
        JSON.stringify(fetchedUser),
      );
      return fetchedUser;
    }

    return null;
  } catch (error) {
    // ✅ FALLBACK: If network request fails, look for locally cached profile metadata
    try {
      const cachedUserData = await AsyncStorage.getItem(OFFLINE_USER_CACHE_KEY);
      if (cachedUserData) {
        return JSON.parse(cachedUserData) as User;
      }
    } catch (cacheError) {
      console.error("Failed to parse cached user payload", cacheError);
    }
    return null;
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

  // Keep local storage up-to-date with profile updates
  await AsyncStorage.setItem(OFFLINE_USER_CACHE_KEY, JSON.stringify(user));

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

  // Keep local storage up-to-date with password state updates
  await AsyncStorage.setItem(OFFLINE_USER_CACHE_KEY, JSON.stringify(user));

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

  await saveTokens({
    accessToken,
    refreshToken,
  });

  await AsyncStorage.setItem(OFFLINE_USER_CACHE_KEY, JSON.stringify(user));

  return user;
}
