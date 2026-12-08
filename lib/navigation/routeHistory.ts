/*
 * Remembers the screens the user has visited, so a back button can return to
 * where they actually came from. The tab navigator's own "back" always jumps
 * to the first tab (Home), whatever the user was looking at before.
 */
const MAX_ENTRIES = 30;

let history: string[] = [];

export function recordRoute(pathname: string) {
  if (!pathname || history[history.length - 1] === pathname) {
    return;
  }

  history = [...history, pathname].slice(-MAX_ENTRIES);
}

/*
 * Screens that only work with the data the previous screen passed them
 * (a video id, a PDF url, a discussion, a checkout, a notification's text),
 * plus sign-in screens. History stores paths without that data, so
 * returning to one of them lands on a "not found" page. Back skips them.
 */
const NOT_RETURNABLE_PREFIXES = [
  "/video-player",
  "/pdf-viewer",
  "/discussions",
  "/checkout",
  "/notifications/",
  "/auth",
  "/onboarding",
  "/forgot-password",
  "/reset-password",
];

export function isReturnableRoute(pathname: string) {
  // "/" is the Home tab, so it stays returnable.
  if (!pathname) {
    return false;
  }

  /*
   * A prefix ending in "/" covers only child pages ("/notifications/" keeps
   * the inbox but skips a single notification); otherwise the screen and
   * its children are skipped.
   */
  return !NOT_RETURNABLE_PREFIXES.some((prefix) =>
    prefix.endsWith("/")
      ? pathname.startsWith(prefix)
      : pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * The last screen visited that is outside `section`: neither the section's
 * own page nor one of its child pages. `null` when there is none, e.g. the
 * app was opened straight into the section from a notification.
 */
export function getLastRouteOutside(section: string): string | null {
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const pathname = history[index];

    if (
      pathname !== section &&
      !pathname.startsWith(`${section}/`) &&
      isReturnableRoute(pathname)
    ) {
      return pathname;
    }
  }

  return null;
}

/** The screen currently on top, as last recorded. */
export function getCurrentRoute(): string | null {
  return history.length ? history[history.length - 1] : null;
}
