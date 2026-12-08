import AsyncStorage from "@react-native-async-storage/async-storage";

import { isInNepal, type LatLng } from "./deliveryPlace";

/**
 * The last delivery spot (and receiver) chosen on this phone, so the next
 * book checkout starts filled in. Saved as soon as a spot is picked, before
 * any order exists; the account's saved address (set by the server when an
 * order is placed) is used when this phone has nothing newer.
 */
export type SavedDelivery = {
  location: LatLng;
  address: string;
  city: string;
  name?: string;
  phone?: string;
  note?: string;
  savedAt: number;
};

const key = (userId: string) => `book-delivery:${userId}`;

export async function loadSavedDelivery(
  userId: string,
): Promise<SavedDelivery | null> {
  try {
    const raw = await AsyncStorage.getItem(key(userId));
    if (!raw) return null;

    const saved = JSON.parse(raw) as SavedDelivery;
    const valid =
      saved &&
      typeof saved.location?.lat === "number" &&
      typeof saved.location?.lng === "number" &&
      isInNepal(saved.location) &&
      typeof saved.address === "string" &&
      saved.address.length > 0;

    return valid ? saved : null;
  } catch {
    return null;
  }
}

/** Merges into what is saved; a spot without its address is not saved. */
export async function saveDelivery(
  userId: string,
  update: Partial<Omit<SavedDelivery, "savedAt">>,
) {
  try {
    const current = await loadSavedDelivery(userId);
    const next = { ...current, ...update, savedAt: Date.now() };

    if (!next.location || !next.address) return;

    await AsyncStorage.setItem(key(userId), JSON.stringify(next));
  } catch {
    // Best effort: the student can always pick the spot again.
  }
}
