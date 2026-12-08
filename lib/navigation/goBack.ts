import { router, type Href } from "expo-router";

/**
 * Back to the previous screen, or to `fallback` when there is none (the
 * screen was opened from a notification, a link, or a cold start).
 */
export function goBackOr(fallback: Href = "/(tabs)" as Href) {
  if (router.canGoBack()) {
    router.back();
    return;
  }

  router.replace(fallback);
}
