import { useCallback, useEffect, useRef } from "react";
import { Linking } from "react-native";

import * as Notifications from "expo-notifications";
import { useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/lib/api/auth/auth.hook";
import { useBatchTermsGate } from "@/hooks/useBatchTermsGate";
import { usePushRegistration } from "@/lib/notifications/usePushRegistration";
import { markNotificationAsRead } from "@/lib/api/notification/notification.api";
import {
  notificationKeys,
  useUnreadNotificationCount,
} from "@/lib/api/notification/notification.hook";
import {
  configureNotificationHandler,
  ensureAndroidNotificationChannel,
  setAppBadgeCount,
} from "@/lib/notifications/push";
import {
  resolveNotificationTarget,
  type NotificationTarget,
} from "@/lib/notifications/routing";

/*
 * Set before React renders: a notification that arrives in the first moments
 * after launch is discarded when no handler is installed yet.
 */
configureNotificationHandler();

/*
 * The first navigation of a session can race the `app/index.tsx` redirect when
 * a notification tap is what launched the app. A short delay lets that
 * redirect settle so the pushed screen is not immediately replaced.
 */
const FIRST_NAVIGATION_DELAY_MS = 350;

/*
 * A tap held while the session resolves is only worth opening for a short
 * while. Beyond this, the app has been sitting on the auth screen and jumping
 * somewhere on sign-in would be unexplainable.
 */
const PENDING_TAP_TTL_MS = 60_000;

/**
 * Owns the device-level notification wiring: permission, token registration,
 * foreground refreshes, and navigating when a notification is tapped.
 *
 * Rendered once near the root so its listeners outlive every screen.
 */
export default function PushNotificationsBridge() {
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();

  // A manually added student accepts the terms before a notification opens
  // their batch.
  const { openHref, termsModal } = useBatchTermsGate();

  const userId = user?._id ?? null;

  const { unreadCount } = useUnreadNotificationCount({
    enabled: isAuthenticated,
  });

  usePushRegistration(isAuthenticated ? userId : null);
  const handledResponseIdsRef = useRef(new Set<string>());
  const hasNavigatedRef = useRef(false);
  const isMountedRef = useRef(true);
  const pendingReadIdsRef = useRef(new Set<string>());
  const pendingTapRef = useRef<{
    target: NotificationTarget;
    capturedAt: number;
  } | null>(null);

  useEffect(() => {
    void ensureAndroidNotificationChannel();
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // A notification delivered while the app is open means the inbox is stale.
  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    const subscription = Notifications.addNotificationReceivedListener(() => {
      void queryClient.invalidateQueries({
        queryKey: notificationKeys.all,
      });
    });

    return () => {
      subscription.remove();
    };
  }, [isAuthenticated, queryClient]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    void setAppBadgeCount(unreadCount);
  }, [isAuthenticated, unreadCount]);

  const navigateToTarget = useCallback((target: NotificationTarget) => {
    if (!isMountedRef.current) {
      return;
    }

    if (target.kind === "external") {
      void Linking.openURL(target.url).catch((error) => {
        console.warn("Unable to open a notification link", error);
      });

      return;
    }

    openHref(target.href);
  }, [openHref]);

  /*
   * The timer is deliberately not cleared on re-render: a pending first
   * navigation is already marked as handled, so cancelling it would drop the
   * tap entirely. `isMountedRef` covers the one case that matters.
   */
  const openTarget = useCallback(
    (target: NotificationTarget) => {
      void queryClient.invalidateQueries({
        queryKey: notificationKeys.all,
      });

      if (hasNavigatedRef.current) {
        navigateToTarget(target);
        return;
      }

      hasNavigatedRef.current = true;

      setTimeout(() => {
        navigateToTarget(target);
      }, FIRST_NAVIGATION_DELAY_MS);
    },
    [navigateToTarget, queryClient],
  );

  /*
   * `useLastNotificationResponse` reports the tap that launched the app as well
   * as taps that happen while it runs, which covers the cold-start case without
   * a separate code path.
   */
  const lastResponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!lastResponse) {
      return;
    }

    if (
      lastResponse.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER
    ) {
      return;
    }

    const request = lastResponse.notification.request;
    const responseId = request.identifier;

    if (handledResponseIdsRef.current.has(responseId)) {
      return;
    }

    handledResponseIdsRef.current.add(responseId);

    const data = request.content.data as Record<string, unknown> | undefined;

    const notificationId =
      typeof data?.notificationId === "string" ? data.notificationId : null;

    const target = resolveNotificationTarget({
      data,
      notification: {
        id: notificationId,
        title: request.content.title,
        body: request.content.body,
      },
    });

    // Tapping a push is reading it; the badge should not wait for the inbox.
    if (notificationId) {
      pendingReadIdsRef.current.add(notificationId);
    }

    /*
     * A tap that launches the app arrives before the stored session has been
     * read back. Hold the destination instead of pushing a protected screen
     * that would bounce straight to the auth screen.
     */
    if (!isAuthenticated) {
      pendingTapRef.current = {
        target,
        capturedAt: Date.now(),
      };

      return;
    }

    openTarget(target);
  }, [lastResponse, isAuthenticated, openTarget]);

  /*
   * Flushed only once signed in: the request is authenticated, and a tap that
   * cold-starts the app arrives before the stored session has been read back.
   */
  useEffect(() => {
    if (!isAuthenticated || pendingReadIdsRef.current.size === 0) {
      return;
    }

    const ids = [...pendingReadIdsRef.current];
    pendingReadIdsRef.current.clear();

    void Promise.allSettled(ids.map((id) => markNotificationAsRead(id))).then(
      () => {
        if (!isMountedRef.current) {
          return;
        }

        void queryClient.invalidateQueries({
          queryKey: notificationKeys.all,
        });
      },
    );
  }, [lastResponse, isAuthenticated, queryClient]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    const pendingTap = pendingTapRef.current;

    if (!pendingTap) {
      return;
    }

    pendingTapRef.current = null;

    if (Date.now() - pendingTap.capturedAt > PENDING_TAP_TTL_MS) {
      return;
    }

    openTarget(pendingTap.target);
  }, [isAuthenticated, openTarget]);

  return termsModal;
}
