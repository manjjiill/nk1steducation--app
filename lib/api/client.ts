import {
  getAccessToken,
  getRefreshToken,
} from "../auth/token-store";
import { clearPersistedAuth } from "./auth/auth-storage";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error("Missing EXPO_PUBLIC_API_URL");
}

type ApiOptions = RequestInit & {
  auth?: boolean;
  optionalAuth?: boolean;
  timeoutMs?: number;
  retryCount?: number;
  onResponse?: (status: number) => void;
  fetcher?: (url: string, options: RequestInit) => Promise<Response>;
};

export class ApiError extends Error {
  readonly status: number;
  // Parsed response body, so callers can read API-specific error fields.
  readonly data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

/*
 * "Not found" is an answer; a timeout or a server error is not. API helpers
 * use this to return null only for a real 404 and let every other failure
 * reach the caller, so a dropped request is never cached as "does not exist".
 */
export function isNotFoundError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 404;
}

export function isUnauthorizedError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 401;
}

/**
 * Reads `error.message`, then `message` from an API error body. Anything else,
 * including network failures and timeouts, gets the fallback.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) {
    return fallback;
  }

  const data = error.data as {
    error?: { message?: unknown };
    message?: unknown;
  } | null;

  if (typeof data?.error?.message === "string" && data.error.message) {
    return data.error.message;
  }

  if (typeof data?.message === "string" && data.message) {
    return data.message;
  }

  return fallback;
}

const DEFAULT_REQUEST_TIMEOUT_MS = 15000;
const DEFAULT_GET_RETRY_COUNT = 1;

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, milliseconds);
  });

function isRetryableStatus(status: number) {
  return status === 408 || status === 429 || status >= 500;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
  fetcher: (url: string, options: RequestInit) => Promise<Response> = fetch,
) {
  const controller = new AbortController();
  const callerSignal = options.signal;
  let didTimeOut = false;

  const abortFromCaller = () => {
    controller.abort();
  };

  if (callerSignal?.aborted) {
    controller.abort();
  } else {
    callerSignal?.addEventListener("abort", abortFromCaller);
  }

  const timeout = setTimeout(() => {
    didTimeOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetcher(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (error) {
    if (didTimeOut) {
      throw new Error(`Request timed out after ${timeoutMs}ms`);
    }

    throw error;
  } finally {
    clearTimeout(timeout);
    callerSignal?.removeEventListener("abort", abortFromCaller);
  }
}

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
  const {
    auth,
    optionalAuth,
    timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    retryCount,
    onResponse,
    fetcher,
    ...requestOptions
  } = options;

  const isFormData = options.body instanceof FormData;

  const shouldSendAuth = auth !== false || optionalAuth === true;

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

    ...(requestOptions.headers as Record<string, string> | undefined),
  };

  const method = (requestOptions.method ?? "GET").toUpperCase();
  const safeRetryCount =
    retryCount ??
    (method === "GET" || method === "HEAD" ? DEFAULT_GET_RETRY_COUNT : 0);

  let response: Response | null = null;
  let lastRequestError: unknown = null;

  for (let attempt = 0; attempt <= safeRetryCount; attempt += 1) {
    try {
      const nextResponse = await fetchWithTimeout(
        `${API_URL}${path}`,
        {
          ...requestOptions,
          headers,
        },
        timeoutMs,
        fetcher,
      );

      if (
        isRetryableStatus(nextResponse.status) &&
        attempt < safeRetryCount
      ) {
        await nextResponse.text();

        console.warn("Retrying API request", {
          path,
          method,
          status: nextResponse.status,
          attempt: attempt + 1,
        });

        await wait(400 * 2 ** attempt);
        continue;
      }

      response = nextResponse;
      break;
    } catch (error) {
      lastRequestError = error;

      if (requestOptions.signal?.aborted || attempt >= safeRetryCount) {
        throw error;
      }

      console.warn("Retrying API request after network failure", {
        path,
        method,
        attempt: attempt + 1,
        message: error instanceof Error ? error.message : String(error),
      });

      await wait(400 * 2 ** attempt);
    }
  }

  if (!response) {
    throw lastRequestError instanceof Error
      ? lastRequestError
      : new Error("The request could not be completed");
  }

  const text = await response.text();
  onResponse?.(response.status);

  let data: any = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  // Proxies may return an HTML error page rather than the API's JSON errors.
  // Do not expose that page in a toast or log its potentially sensitive body.
  if (typeof data === "string" && /^\s*(?:<!doctype\s+html|<html\b)/i.test(data)) {
    console.warn("API returned an HTML page", {
      path,
      method,
      status: response.status,
      contentType: response.headers.get("content-type"),
    });
    const message = response.status === 413
      ? "This photo is too large. Please choose a smaller image."
      : response.status >= 500
        ? "The server could not complete this request. Please try again later."
        : "The server returned an unexpected response. Please try again.";
    data = { message: `${message} (HTTP ${response.status})` };
    if (response.ok) {
      throw new ApiError(data.message, response.status, data);
    }
  }

  if (response.status === 401) {
    if (auth !== false && optionalAuth !== true) {
      /*
       * Do not let a late response from an older session clear tokens that
       * were saved by a newer login while this request was in flight.
       */
      const currentAccessToken = await getAccessToken();

      if (currentAccessToken === accessToken) {
        try {
          await clearPersistedAuth();
        } catch (storageError) {
          console.error("Failed to fully clear an expired session", storageError);
        }
      }

      throw new ApiError(
        getErrorMessage(data) || "Your session has expired",
        response.status,
        data,
      );
    }

    return data as T;
  }

  if (!response.ok) {
    throw new ApiError(getErrorMessage(data), response.status, data);
  }

  if (!text) {
    return undefined as T;
  }

  return data as T;
}
