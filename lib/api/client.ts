import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
} from "../auth/token-store";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error("Missing EXPO_PUBLIC_API_URL");
}

type ApiOptions = RequestInit & {
  auth?: boolean;
  optionalAuth?: boolean;
};

function getErrorMessage(error: any): string {
  if (!error) return "Something went wrong";

  if (typeof error === "string") return error;

  if (typeof error.message === "string") return error.message;

  if (typeof error.error === "string") return error.error;

  if (typeof error.error?.message === "string") {
    return error.error.message;
  }

  if (Array.isArray(error.errors)) {
    return error.errors
      .map((item: { message?: string; path?: string | string[] }) => {
        if (item.message) return item.message;

        if (Array.isArray(item.path)) {
          return item.path.join(".");
        }

        if (item.path) return item.path;

        return JSON.stringify(item);
      })
      .join("\n");
  }

  if (typeof error.data?.message === "string") {
    return error.data.message;
  }

  try {
    return JSON.stringify(error);
  } catch {
    return "Something went wrong";
  }
}

export async function apiFetch<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const isFormData = options.body instanceof FormData;

  const shouldSendAuth =
    options.auth !== false || options.optionalAuth === true;

  const accessToken = shouldSendAuth ? await getAccessToken() : null;
  const refreshToken = shouldSendAuth ? await getRefreshToken() : null;

  const cookieParts: string[] = [];

  if (accessToken) {
    cookieParts.push(`accessToken=${accessToken}`);
  }

  if (refreshToken) {
    cookieParts.push(`refreshToken=${refreshToken}`);
  }

  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),

    // Backend cookie-parser will read this as req.cookies.accessToken / req.cookies.refreshToken
    ...(cookieParts.length > 0 ? { Cookie: cookieParts.join("; ") } : {}),

    // Optional: keep Authorization too if some backend middleware reads Bearer token
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),

    ...(options.headers as Record<string, string> | undefined),
  };

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const text = await response.text();

  let data: any = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (response.status === 401) {
    if (options.auth !== false && options.optionalAuth !== true) {
      await clearTokens();
      throw new Error("Unauthorized");
    }

    return data as T;
  }

  if (!response.ok) {
    throw new Error(getErrorMessage(data));
  }

  if (!text) {
    return undefined as T;
  }

  return data as T;
}
