import { useEffect, useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

/*
 * The "start batch": one purchased batch the student chose to land in
 * whenever the app is opened. Kept on this device only. There is a single
 * record, so choosing another batch replaces the previous one.
 */
const STORAGE_KEY = "start-batch";

export type StartBatch = {
  /** Whose choice this is; another account on the phone never gets it. */
  userId: string;
  slug: string;
  title: string;
};

let current: StartBatch | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

function parse(raw: string | null): StartBatch | null {
  if (!raw) return null;

  try {
    const entry = JSON.parse(raw) as Partial<StartBatch>;
    return typeof entry.userId === "string" &&
      typeof entry.slug === "string" &&
      entry.slug
      ? {
          userId: entry.userId,
          slug: entry.slug,
          title: typeof entry.title === "string" ? entry.title : "",
        }
      : null;
  } catch {
    return null;
  }
}

/** Reads the saved choice once; later calls reuse it. */
export function loadStartBatch(): Promise<StartBatch | null> {
  loading ??= AsyncStorage.getItem(STORAGE_KEY)
    .then(parse)
    .catch(() => null)
    .then((entry) => {
      current = entry;
      emit();
    });

  return loading.then(() => current);
}

export async function setStartBatch(entry: StartBatch) {
  await loadStartBatch();
  current = entry;
  emit();

  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // Only the shortcut is lost.
  }
}

export async function clearStartBatch() {
  await loadStartBatch();
  current = null;
  emit();

  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing else to do.
  }
}

/** The slug of this user's start batch, kept up to date across screens. */
export function useStartBatchSlug(userId?: string): string | null {
  const entry = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );

  useEffect(() => {
    void loadStartBatch();
  }, []);

  return entry && userId && entry.userId === userId ? entry.slug : null;
}

/*
 * Opening the start batch at launch. The entry screen decides (once per
 * launch) and the tabs layout, once it is on screen, opens the batch on top
 * of the tabs, so Back from the batch lands on Home.
 */

let checkedThisLaunch = false;
let pendingSlug: string | null = null;

export async function prepareStartBatchForLaunch(userId: string) {
  if (checkedThisLaunch) return;
  checkedThisLaunch = true;

  const entry = await loadStartBatch();
  pendingSlug = entry && entry.userId === userId ? entry.slug : null;
}

export function takePendingStartBatch() {
  const slug = pendingSlug;
  pendingSlug = null;
  return slug;
}
