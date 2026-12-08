import { ApiError, apiFetch } from "../client";
import type {
  GetNotificationsParams,
  NotificationActionResponse,
  NotificationListResponse,
  NotificationListResult,
  RegisterDeviceInput,
  UnreadCountResponse,
} from "./notification.type";

/*
 * The server sends through Expo's push service, so it only accepts Expo tokens.
 * A raw FCM/APNs token is dropped server-side as malformed, which looks exactly
 * like a delivery failure — reject it here instead, where the cause is obvious.
 */
export function isExpoPushToken(token: string): boolean {
  return /^Expo(nent)?PushToken\[.+\]$/.test(token.trim());
}

export async function registerPushDevice(
  input: RegisterDeviceInput,
): Promise<void> {
  if (!isExpoPushToken(input.token)) {
    throw new Error(
      "Only Expo push tokens can be registered (expected ExponentPushToken[...])",
    );
  }

  let httpStatus = 0;
  const response = await apiFetch<NotificationActionResponse>(
    "/v1/notifications/devices",
    {
      method: "POST",
      timeoutMs: 10000,
      onResponse: (status) => {
        httpStatus = status;
      },
      body: JSON.stringify({
        token: input.token.trim(),
        platform: input.platform,
      }),
    },
  );
  if (response?.success !== true && httpStatus !== 204) {
    throw new ApiError(
      "The server did not confirm device registration",
      httpStatus,
    );
  }
  console.info("[Push] Backend registration confirmed", {
    httpStatus,
    endpoint: `${process.env.EXPO_PUBLIC_API_URL}/v1/notifications/devices`,
  });
}

/*
 * Shorter than the default request timeout: logout waits on this call, and a
 * stalled network must not hold the user on the screen they asked to leave.
 */
const UNREGISTER_TIMEOUT_MS = 5000;

export async function unregisterPushDevice(token: string): Promise<void> {
  if (!token.trim()) {
    return;
  }

  let httpStatus = 0;
  const response = await apiFetch<NotificationActionResponse>(
    "/v1/notifications/devices",
    {
      method: "DELETE",
      onResponse: (status) => {
        httpStatus = status;
      },
      timeoutMs: UNREGISTER_TIMEOUT_MS,
      body: JSON.stringify({
        token: token.trim(),
      }),
    },
  );
  if (response?.success !== true && httpStatus !== 204) {
    throw new ApiError("The server did not confirm device removal", httpStatus);
  }
  console.info("[Push] Device removal confirmed", { httpStatus });
}

export async function getNotifications(
  params?: GetNotificationsParams,
): Promise<NotificationListResult> {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 20;

  const queryParams = new URLSearchParams();

  queryParams.set("page", String(page));
  queryParams.set("limit", String(limit));

  if (params?.unreadOnly) {
    queryParams.set("unreadOnly", "true");
  }

  const response = await apiFetch<NotificationListResponse>(
    `/v1/notifications?${queryParams.toString()}`,
    {
      method: "GET",
    },
  );

  if (!response.success) {
    throw new Error(response.message || "Failed to load notifications");
  }

  const notifications = response.data ?? [];

  return {
    notifications,
    total: response.total ?? notifications.length,
    unreadCount: response.unreadCount ?? 0,
    page: response.page ?? page,
    limit: response.limit ?? limit,
  };
}

export async function getUnreadNotificationCount(): Promise<number> {
  try {
    const response = await apiFetch<UnreadCountResponse>(
      "/v1/notifications/unread-count",
      {
        method: "GET",
      },
    );

    if (!response.success) {
      return 0;
    }

    return response.data?.unreadCount ?? 0;
  } catch (error) {
    // The badge is decoration; it must never break a screen that renders it.
    console.warn("Unable to load the unread notification count", error);
    return 0;
  }
}

export async function markNotificationAsRead(
  notificationId: string,
): Promise<void> {
  if (!notificationId) {
    return;
  }

  await apiFetch<NotificationActionResponse>(
    `/v1/notifications/${encodeURIComponent(notificationId)}/read`,
    {
      method: "PATCH",
    },
  );
}

export async function markAllNotificationsAsRead(): Promise<void> {
  await apiFetch<NotificationActionResponse>("/v1/notifications/read-all", {
    method: "PATCH",
  });
}

/** Removes the notification from this user's inbox only. */
export async function deleteNotification(
  notificationId: string,
): Promise<void> {
  if (!notificationId) {
    return;
  }

  await apiFetch<NotificationActionResponse>(
    `/v1/notifications/${encodeURIComponent(notificationId)}`,
    {
      method: "DELETE",
    },
  );
}
