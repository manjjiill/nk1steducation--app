import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { ApiError } from "../api/client";
import { getAccessToken } from "../auth/token-store";
import { pushSessionGate, type PushSession } from "./sessionGate";
import { setPushDeliveryStatus } from "./registrationStatus";

import {
  registerPushDevice,
  unregisterPushDevice,
} from "../api/notification/notification.api";
import type { DevicePlatform } from "../api/notification/notification.type";

export const ANDROID_DEFAULT_CHANNEL_ID = "default";

/*
 * The submitted token is cached so logout can remove even a registration whose
 * acknowledgement was lost. Asking Expo for a fresh token needs network and granted
 * permissions, neither of which is guaranteed at logout time.
 */
const REGISTERED_TOKEN_KEY = "@push_registered_expo_token";

export type PushRegistrationOutcome =
  | { status: "registered"; token: string }
  | { status: "skipped"; reason: PushSkipReason };

export type PushSkipReason =
  | "unsupported-platform"
  | "permission-denied"
  | "no-project-id"
  | "token-unavailable"
  | "stale-session";

const registrations = new Map<number, Promise<PushRegistrationOutcome>>();
pushSessionGate.subscribe(() => {
  if (!pushSessionGate.snapshot()) {
    setPushDeliveryStatus({ state: "idle", message: "Sign in to register this device for notifications." });
  }
});

function getDevicePlatform(): DevicePlatform | null {
  if (Platform.OS === "ios" || Platform.OS === "android") {
    return Platform.OS;
  }

  return null;
}

function getEasProjectId(): string | null {
  const fromExpoConfig = (
    Constants.expoConfig?.extra as
      | {
          eas?: {
            projectId?: string;
          };
        }
      | undefined
  )?.eas?.projectId;

  return fromExpoConfig ?? Constants.easConfig?.projectId ?? null;
}

/**
 * Decides what happens to a notification that arrives while the app is open.
 * Called once, at module import time, before any notification can be handled.
 */
export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

/**
 * Android groups notifications by channel and a channel's importance cannot be
 * raised after creation, so this must run before the first push arrives.
 */
export async function ensureAndroidNotificationChannel() {
  if (Platform.OS !== "android") {
    return;
  }

  try {
    await Notifications.setNotificationChannelAsync(
      ANDROID_DEFAULT_CHANNEL_ID,
      {
        name: "General",
        description:
          "Class updates, notices, exams and announcements from NK Education.",
        importance: Notifications.AndroidImportance.HIGH,
        lockscreenVisibility:
          Notifications.AndroidNotificationVisibility.PUBLIC,
        sound: "default",
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#5749DA",
      },
    );
  } catch (error) {
    console.warn("Unable to create the notification channel", error);
  }
}

export async function getNotificationPermissionStatus() {
  try {
    const settings = await Notifications.getPermissionsAsync();

    const granted =
      settings.granted ||
      settings.ios?.status ===
        Notifications.IosAuthorizationStatus.PROVISIONAL;

    return {
      granted,
      canAskAgain: settings.canAskAgain,
      status: settings.status,
    };
  } catch (error) {
    console.warn("Unable to read the notification permission", error);

    return {
      granted: false,
      canAskAgain: false,
      status: Notifications.PermissionStatus.UNDETERMINED,
    };
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const settings = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });

    return (
      settings.granted ||
      settings.ios?.status ===
        Notifications.IosAuthorizationStatus.PROVISIONAL
    );
  } catch (error) {
    console.warn("Unable to request the notification permission", error);
    return false;
  }
}

export async function readCachedPushToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(REGISTERED_TOKEN_KEY);
  } catch (error) {
    console.warn("Unable to read the cached push token", error);
    return null;
  }
}

async function cachePushToken(token: string | null) {
  try {
    if (token) {
      await AsyncStorage.setItem(REGISTERED_TOKEN_KEY, token);
      return;
    }

    await AsyncStorage.removeItem(REGISTERED_TOKEN_KEY);
  } catch (error) {
    console.warn("Unable to cache the push token", error);
  }
}

/**
 * Fetches the Expo push token for this install. Android emulators need Google
 * Play services; device support and native push credentials are also required.
 */
export async function getExpoPushToken(): Promise<string | null> {
  const projectId = getEasProjectId();

  if (!projectId) {
    console.warn(
      "Missing the EAS projectId; an Expo push token cannot be requested",
    );
    return null;
  }

  try {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const { data } = await Promise.race([
      Notifications.getExpoPushTokenAsync({ projectId }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Push token timed out")), 15000);
      }),
    ]).finally(() => { if (timer) clearTimeout(timer); });

    return data ?? null;
  } catch (error) {
    /*
     * Expected on simulators, and when the device is offline or the app has no
     * push credentials yet. Registration is retried on the next launch.
     */
    console.warn(
      "[Push] Expo token unavailable; check connectivity and native push credentials.",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

/**
 * Registers this device with the backend so it can receive pushes.
 *
 * `promptIfNeeded` is false for background/automatic registration: an already
 * granted permission is reused, but the user is never shown the system dialog
 * at a moment they did not trigger.
 */
export function registerDeviceForPushNotifications(options?: {
  promptIfNeeded?: boolean;
  event?: string;
}): Promise<PushRegistrationOutcome> {
  const session = pushSessionGate.snapshot();
  if (!session) return Promise.resolve({ status: "skipped", reason: "stale-session" });
  const existing = registrations.get(session.revision);
  if (existing) {
    // A user click must not lose its permission request to automatic reconciliation.
    if (options?.promptIfNeeded) {
      return existing.then((outcome) =>
        outcome.status === "skipped" && outcome.reason === "permission-denied" &&
        pushSessionGate.isCurrent(session)
          ? registerDeviceForPushNotifications(options)
          : outcome,
      );
    }
    return existing;
  }
  const event = options?.event ?? "manual";
  const operation = registerCurrentDevice(session, options?.promptIfNeeded ?? false, event)
    .then((outcome) => {
      if (pushSessionGate.isCurrent(session) && outcome.status === "skipped") {
        setPushDeliveryStatus({
          state: outcome.reason === "permission-denied" ? "permission-denied" : "failed",
          message: outcome.reason === "permission-denied"
            ? "Notification permission is off. Enable it in settings to register this device."
            : "Permission alone does not enable delivery. Device registration failed; retry with an internet connection.",
        });
        console.info("[Push] Registration skipped", { event, userId: session.userId, reason: outcome.reason });
      }
      return outcome;
    })
    .catch((error) => {
      if (pushSessionGate.isCurrent(session)) {
        setPushDeliveryStatus({ state: "failed", message: "Device registration failed. Check your connection and try again." });
      }
      console.warn("[Push] Registration failed", {
        event, userId: session.userId,
        httpStatus: error instanceof ApiError ? error.status : null,
      });
      throw error;
    })
    .finally(() => registrations.delete(session.revision));
  registrations.set(session.revision, operation);
  return operation;
}

async function registerCurrentDevice(
  session: PushSession,
  promptIfNeeded: boolean,
  event: string,
): Promise<PushRegistrationOutcome> {
  const accessToken = await getAccessToken();
  if (!accessToken || !pushSessionGate.isCurrent(session)) {
    return { status: "skipped", reason: "stale-session" };
  }
  setPushDeliveryStatus({ state: "registering", message: "Registering this device for notifications…" });
  const platform = getDevicePlatform();

  if (!platform) {
    return { status: "skipped", reason: "unsupported-platform" };
  }

  if (!getEasProjectId()) {
    return { status: "skipped", reason: "no-project-id" };
  }

  await ensureAndroidNotificationChannel();

  const permission = await getNotificationPermissionStatus();

  let granted = permission.granted;

  if (!granted) {
    if (!promptIfNeeded || !permission.canAskAgain) {
      return { status: "skipped", reason: "permission-denied" };
    }

    granted = await requestNotificationPermission();
  }

  if (!granted) {
    return { status: "skipped", reason: "permission-denied" };
  }

  const token = await getExpoPushToken();

  if (!token) {
    return { status: "skipped", reason: "token-unavailable" };
  }

  return await pushSessionGate.write(session, async () => {
    if (await getAccessToken() !== accessToken || !pushSessionGate.isCurrent(session)) {
      return { status: "skipped", reason: "stale-session" } as const;
    }
    // Remember what was submitted even if the response is lost; this does not
    // imply success, which is tracked separately in delivery status.
    await cachePushToken(token);
    await registerPushDevice({ token, platform });
    if (pushSessionGate.isCurrent(session)) {
      setPushDeliveryStatus({ state: "registered", message: "This device is registered for push notifications." });
      console.info("[Push] Device registered", { event, userId: session.userId, platform });
    } else {
      return { status: "skipped", reason: "stale-session" } as const;
    }
    return { status: "registered", token } as const;
  }) ?? { status: "skipped", reason: "stale-session" };
}

/**
 * Removes this device from the backend.
 *
 * Must run while the session is still valid — the request is authenticated, so
 * clearing the access token first leaves the device registered and still
 * receiving pushes for an account nobody is signed in to.
 */
export async function unregisterDeviceForPushNotifications(): Promise<void> {
  const token = await readCachedPushToken();

  if (!token) {
    return;
  }

  try {
    await unregisterPushDevice(token);
  } catch (error) {
    // Logout must never fail because the device could not be unregistered.
    console.warn("[Push] Device removal failed; server registration may remain until next login", {
      httpStatus: error instanceof ApiError ? error.status : null,
    });
  }

  await cachePushToken(null);

  try {
    await Notifications.setBadgeCountAsync(0);
  } catch {
    // Badge support is platform dependent and not required.
  }
}

export async function setAppBadgeCount(count: number) {
  try {
    await Notifications.setBadgeCountAsync(Math.max(0, count));
  } catch {
    // Badge support is platform dependent and not required.
  }
}
