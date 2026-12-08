/*
 * Records which home screen sections the user has actually scrolled to.
 *
 * The home screen is a virtualized list, so a section is mounted well before
 * it is on screen. A section that wants to animate when it is first seen
 * waits for this signal instead of animating on mount, off screen.
 */
const seen = new Set<string>();
const listeners = new Set<() => void>();

export function markHomeSectionSeen(section: string) {
  if (seen.has(section)) {
    return;
  }

  seen.add(section);
  listeners.forEach((listener) => listener());
}

export function hasSeenHomeSection(section: string) {
  return seen.has(section);
}

export function subscribeHomeSections(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}
