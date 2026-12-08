import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  dehydrate,
  hydrate,
  type DehydratedState,
  type Query,
  type QueryClient,
} from "@tanstack/react-query";
import { AppState } from "react-native";

import { getAccessToken } from "@/lib/auth/token-store";
import { OFFLINE_USER_CACHE_KEY } from "@/lib/api/auth/auth-storage";

/*
 * Keeps fetched catalogue and batch data on the phone between launches.
 *
 * Without this every cold start began with an empty cache: spinners on the
 * home, batches and course screens and on every tab of a purchased batch, and
 * nothing at all when offline. Now the last data is put back before the first
 * screen renders, shown at once, and refreshed in the background.
 *
 * What is restored is marked stale, so each screen still fetches fresh data
 * the first time it opens; the saved copy only fills the wait.
 */

const STORAGE_KEY = "@query-cache";

/** Bump when the shape of any saved query changes, to drop old snapshots. */
const SNAPSHOT_VERSION = 1;

/** Older snapshots are ignored; a week still helps a student who is offline. */
const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

/*
 * Android's AsyncStorage cannot read back a value much above 2 MB, so the
 * snapshot is kept well under that by leaving out the largest queries.
 */
const MAX_SNAPSHOT_CHARS = 1_200_000;

const WRITE_DELAY_MS = 2000;

/** Catalogue data that is the same for everyone. */
const PUBLIC_KEYS = new Set([
  "categories",
  "courses",
  "course",
  "combo-offers",
  "subjects",
]);

/** Data that depends on who is signed in (purchases, batch content). */
const SIGNED_IN_KEYS = new Set([
  "category",
  "batches",
  "batch-content",
  "notices",
  "public-batch-exam-categories",
]);

type Snapshot = {
  version: number;
  savedAt: number;
  state: DehydratedState;
};

function shouldPersistQuery(query: Query) {
  if (query.state.status !== "success" || query.state.data == null) {
    return false;
  }

  const [root, second, third] = query.queryKey as unknown[];

  if (typeof root !== "string") return false;

  if (!PUBLIC_KEYS.has(root) && !SIGNED_IN_KEYS.has(root)) {
    return false;
  }

  // A live class must always be read fresh; an old one could be joined.
  if (root === "batch-content" && third === "liveClass") {
    return false;
  }

  // Search results are not worth keeping; the plain list is.
  if (
    root === "batches" &&
    second === "infinite" &&
    typeof third === "object" &&
    third !== null &&
    (third as { search?: string }).search
  ) {
    return false;
  }

  return true;
}

function buildSnapshot(queryClient: QueryClient): string {
  const state = dehydrate(queryClient, {
    shouldDehydrateQuery: shouldPersistQuery,
    shouldDehydrateMutation: () => false,
  });

  const sized = state.queries
    .map((query) => ({ query, size: JSON.stringify(query).length }))
    .sort((a, b) => a.size - b.size);

  const kept: DehydratedState["queries"] = [];
  let total = 0;

  // Smallest first, so one very large payload cannot push out everything.
  for (const { query, size } of sized) {
    if (total + size > MAX_SNAPSHOT_CHARS) break;

    kept.push(query);
    total += size;
  }

  const snapshot: Snapshot = {
    version: SNAPSHOT_VERSION,
    savedAt: Date.now(),
    state: { mutations: [], queries: kept },
  };

  return JSON.stringify(snapshot);
}

export async function clearPersistedQueryCache() {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to do; it is overwritten by the next save.
  }
}

/**
 * Puts the saved data back into the query cache. Call once, before the first
 * screen renders. Never throws: a missing or unreadable snapshot only means
 * the app starts with an empty cache, as it always did.
 */
export async function restorePersistedQueryCache(queryClient: QueryClient) {
  try {
    const [raw, accessToken, cachedUser] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEY),
      getAccessToken(),
      AsyncStorage.getItem(OFFLINE_USER_CACHE_KEY),
    ]);

    const isSignedIn = Boolean(accessToken);

    /*
     * Show the signed-in student's own screens straight away, from the
     * profile saved at the last successful load, instead of a spinner while
     * the profile is fetched again. `updatedAt: 0` marks it stale, so it is
     * verified with the server at once; an expired session is still signed
     * out as soon as that answer arrives.
     */
    if (isSignedIn && cachedUser) {
      const user: unknown = JSON.parse(cachedUser);

      if (
        user &&
        typeof user === "object" &&
        typeof (user as { _id?: unknown })._id === "string" &&
        queryClient.getQueryData(["currentUser"]) === undefined
      ) {
        queryClient.setQueryData(["currentUser"], user, { updatedAt: 0 });
      }
    }

    if (!raw) return;

    const snapshot = JSON.parse(raw) as Partial<Snapshot>;

    if (
      snapshot.version !== SNAPSHOT_VERSION ||
      typeof snapshot.savedAt !== "number" ||
      Date.now() - snapshot.savedAt > MAX_AGE_MS ||
      !Array.isArray(snapshot.state?.queries)
    ) {
      await clearPersistedQueryCache();
      return;
    }

    // Without a session, only data that is the same for everyone comes back.
    const queries = snapshot.state.queries.filter((query) => {
      const root = query.queryKey[0];

      return (
        typeof root === "string" &&
        (PUBLIC_KEYS.has(root) || (isSignedIn && SIGNED_IN_KEYS.has(root)))
      );
    });

    hydrate(queryClient, { mutations: [], queries });

    const restored = new Set(queries.map((query) => query.queryHash));

    // Shown immediately, but fetched again the first time a screen uses it.
    await queryClient.invalidateQueries({
      predicate: (query) => restored.has(query.queryHash),
      refetchType: "none",
    });
  } catch (error) {
    console.warn("Could not restore saved data", error);
    await clearPersistedQueryCache();
  }
}

/**
 * Saves the cache shortly after it changes and when the app goes to the
 * background. Returns a function that stops it.
 */
export function startPersistingQueryCache(queryClient: QueryClient) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;

  const save = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }

    if (stopped) return;

    void AsyncStorage.setItem(STORAGE_KEY, buildSnapshot(queryClient)).catch(
      () => {
        // Storage full or unavailable: the app works without the snapshot.
      },
    );
  };

  const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
    // Only when data arrives or a query is dropped, not on every status tick.
    const isDataChange =
      event.type === "removed" ||
      (event.type === "updated" && event.action.type === "success");

    if (!isDataChange || timer) return;

    timer = setTimeout(save, WRITE_DELAY_MS);
  });

  const appState = AppState.addEventListener("change", (state) => {
    if (state !== "active" && timer) save();
  });

  return () => {
    stopped = true;
    unsubscribe();
    appState.remove();

    if (timer) clearTimeout(timer);
  };
}
