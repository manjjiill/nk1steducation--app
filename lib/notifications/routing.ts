import type { Href } from "expo-router";

import type { NotificationEvent } from "../api/notification/notification.type";

export const NOTIFICATIONS_INBOX_PATH = "/notifications";

const APP_SCHEME = "nkeducation://";

export type NotificationTarget =
  { kind: "route"; href: Href } | { kind: "external"; url: string };

type RawData = Record<string, unknown> | null | undefined;

function readString(data: RawData, key: string): string | null {
  const value = data?.[key];

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return trimmed ? trimmed : null;
}

/*
 * A push payload carries only `data`, so a batch-scoped notification has to
 * name its batch there. Inbox items also have a top-level `batch`, which is
 * passed in explicitly and wins.
 */
function readBatchIdentifier(data: RawData): string | null {
  return (
    readString(data, "batch") ??
    readString(data, "batchId") ??
    readString(data, "batchSlug") ??
    readString(data, "slug")
  );
}

function toInboxTarget(): NotificationTarget {
  return {
    kind: "route",
    href: NOTIFICATIONS_INBOX_PATH as Href,
  };
}

/** What is known about the notification itself, beyond its `data` payload. */
export type NotificationSummary = {
  id?: string | null;
  title?: string | null;
  body?: string | null;
  receivedAt?: string | null;
};

/**
 * The notification's own screen: full text, image and an openable link. Used
 * for announcements and for anything that has no better in-app destination.
 * Falls back to the inbox when there is nothing to show.
 */
function toDetailTarget(
  summary: NotificationSummary | undefined,
  data: RawData,
  event: string | null,
): NotificationTarget {
  const id = summary?.id?.trim() || readString(data, "notificationId");
  const title = summary?.title?.trim() || null;
  const body = summary?.body?.trim() || null;

  if (!title && !body) {
    return toInboxTarget();
  }

  const params: Record<string, string> = {
    // The segment must not be empty; the screen treats "push" as "no id".
    notificationId: id ?? "push",
  };

  if (title) params.title = title;
  if (body) params.body = body;
  if (event) params.event = event;
  if (summary?.receivedAt) params.receivedAt = summary.receivedAt;

  const link = readString(data, "link");
  if (link) params.link = link;

  const imageUrl = readString(data, "imageUrl");
  if (imageUrl) params.imageUrl = imageUrl;

  return {
    kind: "route",
    href: {
      pathname: "/notifications/[notificationId]",
      params,
    } as Href,
  };
}

/**
 * Turns a `data.link` into a target.
 *
 * In-app links are paths (`/batches/details/abc`) or app-scheme URLs. Anything
 * else — a marketing page, a payment receipt — is opened in the browser rather
 * than guessed at as a route.
 */
function resolveLink(link: string): NotificationTarget | null {
  if (link.startsWith("/")) {
    return { kind: "route", href: link as Href };
  }

  if (link.toLowerCase().startsWith(APP_SCHEME)) {
    const path = link.slice(APP_SCHEME.length);

    return {
      kind: "route",
      href: (path.startsWith("/") ? path : `/${path}`) as Href,
    };
  }

  if (/^https?:\/\//i.test(link)) {
    return { kind: "external", url: link };
  }

  return null;
}

type EventContext = {
  event: string;
  batchIdentifier: string | null;
  data: RawData;
  summary?: NotificationSummary;
};

function resolveEventTarget({
  event,
  batchIdentifier,
  data,
  summary,
}: EventContext): NotificationTarget {
  const fallback = () => toDetailTarget(summary, data, event);

  switch (event as NotificationEvent) {
    case "LIVE_CLASS": {
      if (!batchIdentifier) return fallback();

      const liveClassId = readString(data, "liveClassId");

      return {
        kind: "route",
        href: {
          pathname: "/batches/details/[slug]/live",
          params: {
            slug: batchIdentifier,
            ...(liveClassId && { liveClassId }),
          },
        } as Href,
      };
    }

    case "RECORDED_CLASS": {
      if (!batchIdentifier) return fallback();

      /*
       * The list screen opens the named video itself once its content has
       * loaded, so "back" from the player lands on the batch's videos.
       */
      const recordedClassId = readString(data, "recordedClassId");

      return {
        kind: "route",
        href: {
          pathname: "/batches/details/[slug]/recorded-videos",
          params: {
            slug: batchIdentifier,
            ...(recordedClassId && { recordedClassId }),
          },
        } as Href,
      };
    }

    case "EXAM":
      return batchIdentifier
        ? {
            kind: "route",
            href: {
              pathname: "/batches/details/[slug]/exams",
              params: { slug: batchIdentifier },
            } as Href,
          }
        : fallback();

    case "NOTE":
      return batchIdentifier
        ? {
            kind: "route",
            href: {
              pathname: "/batches/details/[slug]/notes",
              params: { slug: batchIdentifier },
            } as Href,
          }
        : fallback();

    case "NOTICE": {
      if (!batchIdentifier) return fallback();

      const noticeId = readString(data, "noticeId");

      if (noticeId) {
        return {
          kind: "route",
          href: {
            pathname: "/batches/details/[slug]/notice/[noticeId]",
            params: { slug: batchIdentifier, noticeId },
          } as Href,
        };
      }

      return {
        kind: "route",
        href: {
          pathname: "/batches/details/[slug]/notice",
          params: { slug: batchIdentifier },
        } as Href,
      };
    }

    case "PURCHASE":
      return {
        kind: "route",
        href: "/profile/batches" as Href,
      };

    default:
      return fallback();
  }
}

/**
 * Resolves where tapping a notification should go.
 *
 * Announcements always open their own screen, where a `data.link` is shown as
 * a button rather than followed blindly. For every other event `data.link`
 * wins when present; otherwise the destination is derived from the event type.
 */
export function resolveNotificationTarget(input: {
  data?: RawData;
  event?: string | null;
  batchId?: string | null;
  notification?: NotificationSummary;
}): NotificationTarget {
  const { data } = input;

  const event = input.event ?? readString(data, "type");

  if (!event || event === "ANNOUNCEMENT") {
    return toDetailTarget(input.notification, data, event ?? null);
  }

  const link = readString(data, "link");

  if (link) {
    const linkTarget = resolveLink(link);

    if (linkTarget) {
      return linkTarget;
    }
  }

  const batchIdentifier =
    input.batchId?.trim() || readBatchIdentifier(data) || null;

  return resolveEventTarget({
    event,
    batchIdentifier,
    data,
    summary: input.notification,
  });
}

/** Resolves a link shown on the notification screen; null when unusable. */
export function resolveNotificationLink(
  link: string | null | undefined,
): NotificationTarget | null {
  const trimmed = link?.trim();

  return trimmed ? resolveLink(trimmed) : null;
}

/**
 * The batch (slug or id) a route opens, when it goes into a purchased batch's
 * screens (`/batches/details/<batch>/...`); null for any other route.
 */
export function getBatchFromHref(href: Href): string | null {
  if (typeof href === "string") {
    const match = /^\/batches\/details\/([^/?#]+)/.exec(href);
    return match ? decodeURIComponent(match[1]) : null;
  }

  const { pathname, params } = href as {
    pathname?: string;
    params?: Record<string, unknown>;
  };

  if (!pathname?.startsWith("/batches/details/")) return null;

  if (pathname.startsWith("/batches/details/[slug]")) {
    const slug = params?.slug;
    return typeof slug === "string" && slug.trim() ? slug.trim() : null;
  }

  // A pathname with the batch already filled in.
  const match = /^\/batches\/details\/([^/?#]+)/.exec(pathname);
  return match ? decodeURIComponent(match[1]) : null;
}
