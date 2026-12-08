import * as Sentry from "@sentry/react-native";

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim();

export const isSentryConfigured = Boolean(sentryDsn);

function removeUrlQuery(value: string) {
  const queryIndex = value.indexOf("?");

  return queryIndex >= 0 ? value.slice(0, queryIndex) : value;
}

if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    enabled: !__DEV__,
    environment:
      process.env.EXPO_PUBLIC_APP_ENV?.trim() ||
      (__DEV__ ? "development" : "production"),
    sampleRate: 1,
    tracesSampleRate: 0.05,
    sendDefaultPii: false,
    enableAutoSessionTracking: true,
    beforeBreadcrumb(breadcrumb) {
      const url = breadcrumb.data?.url;

      if (typeof url !== "string") {
        return breadcrumb;
      }

      return {
        ...breadcrumb,
        data: {
          ...breadcrumb.data,
          url: removeUrlQuery(url),
        },
      };
    },
  });
}

type ErrorContext = Record<string, unknown>;

export function reportAppError(error: unknown, context?: ErrorContext) {
  if (!isSentryConfigured || __DEV__) {
    return;
  }

  Sentry.withScope((scope) => {
    if (context) {
      scope.setContext("app_error", context);
    }

    Sentry.captureException(error);
  });
}

export function setMonitoringRoute(pathname: string) {
  if (!isSentryConfigured || __DEV__) {
    return;
  }

  Sentry.setTag("route", pathname);
}
