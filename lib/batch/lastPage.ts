import { useCallback, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";

import { useAuth } from "@/lib/api/auth/auth.hook";

/*
 * The page a student was last on inside a batch: a section (live classes,
 * recorded videos, notes) or something open in it (a note's PDF, a video).
 * Kept per student and per batch, so closing the app keeps it, and shown on
 * the batch's Explore page as "Pick up where you left off".
 */

export type BatchPageKind = "live" | "videos" | "notes" | "pdf" | "video";

export type BatchLastPage = {
  userId: string;
  slug: string;
  kind: BatchPageKind;
  /** pdf: the note's id. video: the YouTube video id. */
  itemId?: string;
  /** pdf / video: what was open. */
  itemTitle?: string;
  at: number;
};

const KINDS: BatchPageKind[] = ["live", "videos", "notes", "pdf", "video"];

function storageKey(userId: string, slug: string) {
  return `batch-last-page:${userId}:${slug}`;
}

/** The last note or video opened in a batch, kept apart from the last page. */
function itemKey(userId: string, slug: string, kind: "pdf" | "video") {
  return `batch-last-item:${userId}:${slug}:${kind}`;
}

export async function saveBatchLastPage(
  entry: Omit<BatchLastPage, "at">,
): Promise<void> {
  try {
    const value = JSON.stringify({ ...entry, at: Date.now() });
    await AsyncStorage.setItem(storageKey(entry.userId, entry.slug), value);
    // The Notes and Recorded Videos pages offer their own last item.
    if (entry.kind === "pdf" || entry.kind === "video") {
      await AsyncStorage.setItem(
        itemKey(entry.userId, entry.slug, entry.kind),
        value,
      );
    }
  } catch {
    // Only the shortcut is lost.
  }
}

function parseEntry(
  raw: string | null,
  userId: string,
  slug: string,
): BatchLastPage | null {
  if (!raw) return null;
  const entry = JSON.parse(raw) as Partial<BatchLastPage>;
  if (
    entry.userId !== userId ||
    entry.slug !== slug ||
    !entry.kind ||
    !KINDS.includes(entry.kind) ||
    typeof entry.at !== "number" ||
    ((entry.kind === "pdf" || entry.kind === "video") && !entry.itemId)
  ) {
    return null;
  }
  return entry as BatchLastPage;
}

/** The last note ("pdf") or video opened in this batch. */
export async function loadBatchLastItem(
  userId: string,
  slug: string,
  kind: "pdf" | "video",
): Promise<BatchLastPage | null> {
  try {
    return parseEntry(
      await AsyncStorage.getItem(itemKey(userId, slug, kind)),
      userId,
      slug,
    );
  } catch {
    return null;
  }
}

export async function loadBatchLastPage(
  userId: string,
  slug: string,
): Promise<BatchLastPage | null> {
  try {
    return parseEntry(
      await AsyncStorage.getItem(storageKey(userId, slug)),
      userId,
      slug,
    );
  } catch {
    return null;
  }
}

/*
 * The batch whose section screen is open. The PDF and video viewers are
 * shared screens that do not know their batch; they record against this.
 * Set while a section screen is mounted (it stays mounted under a viewer),
 * so a PDF opened elsewhere, such as saved notes, is not counted.
 */
let activeBatchSlug: string | null = null;

/** In a section screen: record it as the last page while it is in view. */
export function useTrackBatchSection(
  slug: string | undefined,
  kind: "live" | "videos" | "notes",
) {
  const { user } = useAuth();
  const userId = user?._id;

  // Cleared only when the section screen goes away (not when a viewer opens
  // on top of it).
  useEffect(() => {
    return () => {
      if (slug && activeBatchSlug === slug) activeBatchSlug = null;
    };
  }, [slug]);

  useFocusEffect(
    useCallback(() => {
      if (!slug) return;
      // Set on every focus, so it survives a reload of this module.
      activeBatchSlug = slug;
      if (userId) void saveBatchLastPage({ userId, slug, kind });
    }, [kind, slug, userId]),
  );
}

/** In the PDF or video viewer: record what is open, when opened from a batch. */
export function useTrackBatchItem(
  kind: "pdf" | "video",
  itemId: string | undefined,
  itemTitle: string | undefined,
  enabled = true,
) {
  const { user } = useAuth();
  const userId = user?._id;

  useFocusEffect(
    useCallback(() => {
      const slug = activeBatchSlug;
      if (!enabled || !userId || !slug || !itemId) return;
      void saveBatchLastPage({ userId, slug, kind, itemId, itemTitle });
    }, [enabled, itemId, itemTitle, kind, userId]),
  );
}
