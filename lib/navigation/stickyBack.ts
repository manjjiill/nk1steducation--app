/*
 * The page header's back button lives inside each screen's scroll view, so it
 * used to scroll away with the content. The focused screen registers its back
 * action here instead, and a single host rendered above the navigator draws
 * the button, so it stays in place while the page scrolls.
 */
export type StickyBackEntry = {
  id: number;
  onPress: () => void;
  disabled: boolean;
};

let nextId = 1;
let entries: StickyBackEntry[] = [];
let current: StickyBackEntry | null = null;

const listeners = new Set<() => void>();

function emit() {
  // The most recently focused screen owns the button.
  current = entries.length ? entries[entries.length - 1] : null;
  listeners.forEach((listener) => listener());
}

export function registerStickyBack(entry: Omit<StickyBackEntry, "id">): number {
  const id = nextId++;

  entries = [...entries, { ...entry, id }];
  emit();

  return id;
}

export function unregisterStickyBack(id: number) {
  entries = entries.filter((entry) => entry.id !== id);
  emit();
}

export function subscribeStickyBack(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function getStickyBack() {
  return current;
}
