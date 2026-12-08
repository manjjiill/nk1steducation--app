import { useCallback, useSyncExternalStore } from "react";

/*
 * Saving notes for offline use, kept outside any screen. A download keeps
 * going when the student leaves the Notes page, and its progress shows
 * again on the note's card when they come back.
 */

export type OfflineDownload = {
  phase: "running" | "done";
  /** 0 to 1: about 0.9 is the download, the rest is encrypting it. */
  progress: number;
};

const downloads = new Map<string, OfflineDownload>();
const running = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();

// How long a finished download shows its tick before the card settles.
const DONE_SHOWN_MS = 1400;

function update(noteId: string, value: OfflineDownload | undefined) {
  if (value) downloads.set(noteId, value);
  else downloads.delete(noteId);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The note's download, if one is running or has just finished. */
export function useOfflineDownload(noteId: string) {
  const read = useCallback(() => downloads.get(noteId), [noteId]);
  return useSyncExternalStore(subscribe, read, read);
}

export function isOfflineDownloadRunning(noteId: string) {
  return running.has(noteId);
}

/**
 * Runs `task` as the note's download, reporting progress through `report`.
 * Starting a note that is already downloading returns the same run.
 */
export function startOfflineDownload(
  noteId: string,
  task: (report: (fraction: number) => void) => Promise<void>,
): Promise<void> {
  const existing = running.get(noteId);
  if (existing) return existing;

  update(noteId, { phase: "running", progress: 0 });

  const run = (async () => {
    try {
      await task((fraction) => {
        const progress = Math.min(1, Math.max(0, fraction));
        const current = downloads.get(noteId);
        if (current?.phase === "running" && current.progress !== progress) {
          update(noteId, { phase: "running", progress });
        }
      });
      update(noteId, { phase: "done", progress: 1 });
      setTimeout(() => {
        if (downloads.get(noteId)?.phase === "done") update(noteId, undefined);
      }, DONE_SHOWN_MS);
    } catch (error) {
      update(noteId, undefined);
      throw error;
    } finally {
      running.delete(noteId);
    }
  })();

  running.set(noteId, run);
  return run;
}
