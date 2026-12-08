import {
  isSentryConfigured,
  setMonitoringRoute,
} from "../lib/monitoring/sentry";
import "../styles/tailwind.css";

import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";

import { Stack, usePathname } from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import * as Sentry from "@sentry/react-native";

import Toast from "react-native-toast-message";

import { GestureHandlerRootView } from "react-native-gesture-handler";

import {
  focusManager,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import NetInfo from "@react-native-community/netinfo";

import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { fonts, fontFamily } from "../constants/fonts";
import { configureGoogleSignin } from "../lib/google/googleSignin";
import { AppleStoreProvider } from "@/providers/AppleStoreProvider";
import { AppErrorBoundary } from "../components/ErrorBoundary/AppErrorBoundary";
import AuthSessionSynchronizer from "../components/Auth/AuthSessionSynchronizer";
import PushNotificationsBridge from "../components/Notifications/PushNotificationsBridge";
import StickyBackButtonHost from "../components/ui/StickyBackButton";
import { recordRoute } from "../lib/navigation/routeHistory";
import {
  restorePersistedQueryCache,
  startPersistingQueryCache,
} from "../lib/query/persistedCache";

void SplashScreen.preventAutoHideAsync();

function SafeToast() {
  const insets = useSafeAreaInsets();

  /*
   * Its own full-screen layer above everything else, including the sticky
   * back button (zIndex 50), so a toast is never drawn behind it.
   */
  return (
    <View
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, { zIndex: 100, elevation: 100 }]}
    >
      <Toast topOffset={insets.top + 12} bottomOffset={insets.bottom + 12} />
    </View>
  );
}

function MonitoringRouteObserver() {
  const pathname = usePathname();

  useEffect(() => {
    setMonitoringRoute(pathname);
    recordRoute(pathname);
  }, [pathname]);

  return null;
}

function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            /*
             * apiFetch already retries a failed GET once. A second retry
             * here doubled every wait: up to a minute of spinner on a bad
             * connection before the error and its retry button appeared.
             */
            retry: false,
            /*
             * Data restored from the phone at launch has no screen using it
             * yet. With the default five minutes it would be dropped again
             * before the student opened that screen.
             */
            gcTime: 1000 * 60 * 60 * 24,
            // Refetch what is stale when the connection returns, not
            // everything on screen each time the signal flickers.
            refetchOnReconnect: true,
          },
        },
      }),
  );

  const nativeSplashHidden = useRef(false);

  const [loaded, fontError] = useFonts({
    // Editorial
    [fontFamily.editorialThin]: fonts.editorialThin,

    [fontFamily.editorialUltraLight]: fonts.editorialUltraLight,

    [fontFamily.editorialLight]: fonts.editorialLight,

    [fontFamily.editorialRegular]: fonts.editorialRegular,

    [fontFamily.editorialMedium]: fonts.editorialMedium,

    [fontFamily.editorialBold]: fonts.editorialBold,

    [fontFamily.editorialUltraBold]: fonts.editorialUltraBold,

    [fontFamily.editorialHeavy]: fonts.editorialHeavy,

    // Saans
    [fontFamily.saansRegular]: fonts.saansRegular,

    [fontFamily.saansMedium]: fonts.saansMedium,

    [fontFamily.saansSemiBold]: fonts.saansSemiBold,

    [fontFamily.saansBold]: fonts.saansBold,

    [fontFamily.saansHeavy]: fonts.saansHeavy,

    [fontFamily.saansItalic]: fonts.saansItalic,

    [fontFamily.saansMediumItalic]: fonts.saansMediumItalic,

    [fontFamily.saansSemiBoldItalic]: fonts.saansSemiBoldItalic,

    [fontFamily.saansBoldItalic]: fonts.saansBoldItalic,
  });

  /*
   * The saved data is put back before the first screen renders, so screens
   * start with it instead of starting a spinner. Capped at a second, so a
   * slow or broken storage read can never hold the splash screen.
   */
  const [isCacheRestored, setIsCacheRestored] = useState(false);

  useEffect(() => {
    let stopPersisting: (() => void) | null = null;
    let cancelled = false;

    const timeout = setTimeout(() => setIsCacheRestored(true), 1000);

    void restorePersistedQueryCache(queryClient).finally(() => {
      clearTimeout(timeout);

      if (cancelled) return;

      setIsCacheRestored(true);
      stopPersisting = startPersistingQueryCache(queryClient);
    });

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      stopPersisting?.();
    };
  }, [queryClient]);

  const appIsReady = (loaded || Boolean(fontError)) && isCacheRestored;

  useEffect(() => {
    configureGoogleSignin();
  }, []);

  useEffect(() => {
    const appStateSubscription = AppState.addEventListener(
      "change",
      (status) => {
        focusManager.setFocused(status === "active");
      },
    );

    const networkSubscription = NetInfo.addEventListener((state) => {
      onlineManager.setOnline(
        Boolean(state.isConnected) && state.isInternetReachable !== false,
      );
    });

    return () => {
      appStateSubscription.remove();
      networkSubscription();
    };
  }, []);

  useEffect(() => {
    if (fontError) {
      console.warn("Some fonts could not be loaded:", fontError);
    }
  }, [fontError]);

  const handleRootLayout = useCallback(async () => {
    if (!appIsReady || nativeSplashHidden.current) {
      return;
    }

    nativeSplashHidden.current = true;

    try {
      await SplashScreen.hideAsync();
    } catch (error) {
      console.warn("Unable to hide splash screen:", error);
    }
  }, [appIsReady]);

  /*
   * Returning null keeps the native splash visible
   * while application fonts are loading.
   */
  if (!appIsReady) {
    return null;
  }

  return (
    <GestureHandlerRootView
      style={{
        flex: 1,
        backgroundColor: "#FFFFFF",
      }}
      onLayout={() => {
        void handleRootLayout();
      }}
    >
      <QueryClientProvider client={queryClient}>
        <AuthSessionSynchronizer />

        <PushNotificationsBridge />

        <SafeAreaProvider>
          <AppleStoreProvider>
            <MonitoringRouteObserver />

            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: {
                  backgroundColor: "#FFFFFF",
                },
              }}
            />

            <StickyBackButtonHost />

            <SafeToast />
          </AppleStoreProvider>
        </SafeAreaProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

function AppRoot() {
  return (
    <AppErrorBoundary>
      <RootLayout />
    </AppErrorBoundary>
  );
}

export default isSentryConfigured ? Sentry.wrap(AppRoot) : AppRoot;
