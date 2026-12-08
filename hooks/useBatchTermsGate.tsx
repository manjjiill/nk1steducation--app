import React, { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { router, type Href } from "expo-router";

import BatchTermsModal from "@/components/Batch/BatchTermsModal";
import { useAuth } from "@/lib/api/auth/auth.hook";
import { getApiErrorMessage } from "@/lib/api/client";
import { getBatchTermsStatus } from "@/lib/api/siteContent/siteContent.api";
import { getBatchFromHref } from "@/lib/notifications/routing";
import {
  batchTermsQueryKey,
  useAcceptBatchTerms,
} from "@/lib/api/siteContent/siteContent.hook";

type ExploreTarget = {
  /** Batch id or slug. */
  batchId: string;
  /** Shown in the modal; the API's title is used when this is missing. */
  batchTitle?: string;
  /** Opens the batch's Explore screen. */
  open: () => void;
};

/**
 * Wraps an Explore button. A student an admin added through a manual payment
 * never saw checkout, where online buyers accept the terms, so the first time
 * they press Explore the terms open in a modal; accepting opens the batch.
 * Everyone else goes straight in. If the check fails the student is let in
 * rather than locked out of a batch they paid for.
 *
 * Also used where a notification opens a batch screen (`openHref`).
 *
 * Render `termsModal` next to the button.
 */
export function useBatchTermsGate() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [pending, setPending] = useState<ExploreTarget | null>(null);
  const [checking, setChecking] = useState(false);
  const checkingRef = useRef(false);

  const accept = useAcceptBatchTerms(pending?.batchId);

  const isStaff =
    user?.role === "admin" ||
    user?.role === "teacher" ||
    user?.role === "reception";

  const openExplore = useCallback(
    async (target: ExploreTarget) => {
      if (!user || isStaff || !target.batchId) {
        target.open();
        return;
      }

      // Ignore repeat taps while the first check is in flight.
      if (checkingRef.current) return;
      checkingRef.current = true;
      setChecking(true);

      try {
        const status = await queryClient.fetchQuery({
          queryKey: batchTermsQueryKey(target.batchId),
          queryFn: () => getBatchTermsStatus(target.batchId),
          staleTime: 0,
        });

        if (status.requiresAcceptance) {
          accept.reset();
          setPending({
            ...target,
            batchTitle: target.batchTitle || status.batchTitle,
          });
          return;
        }
      } catch (error) {
        console.warn("Batch terms check failed; opening the batch", error);
      } finally {
        checkingRef.current = false;
        setChecking(false);
      }

      target.open();
    },
    [accept, isStaff, queryClient, user],
  );

  /**
   * Opens an in-app route, asking for the terms first when it goes into a
   * batch (as notification links do). Other routes open straight away.
   */
  const openHref = useCallback(
    (href: Href) => {
      const open = () => router.push(href);
      const batch = getBatchFromHref(href);

      if (!batch) {
        open();
        return;
      }

      void openExplore({ batchId: batch, open });
    },
    [openExplore],
  );

  const handleAccept = useCallback(() => {
    const target = pending;
    if (!target) return;

    accept.mutate(undefined, {
      onSuccess: () => {
        setPending(null);
        target.open();
      },
    });
  }, [accept, pending]);

  const termsModal = pending ? (
    <BatchTermsModal
      visible
      batchTitle={pending.batchTitle || "this batch"}
      accepting={accept.isPending}
      errorMessage={
        accept.error
          ? getApiErrorMessage(
              accept.error,
              "Could not accept the terms. Please try again.",
            )
          : null
      }
      onAccept={handleAccept}
      onDecline={() => setPending(null)}
    />
  ) : null;

  return { openExplore, openHref, checking, termsModal };
}
