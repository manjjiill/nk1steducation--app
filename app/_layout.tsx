import "../styles/tailwind.css";

import { useCallback, useEffect, useRef, useState } from "react";

import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";

import Toast from "react-native-toast-message";

import { GestureHandlerRootView } from "react-native-gesture-handler";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { fonts, fontFamily } from "../constants/fonts";
import { configureGoogleSignin } from "../lib/google/googleSignin";

void SplashScreen.preventAutoHideAsync();

function SafeToast() {
  const insets = useSafeAreaInsets();

  return (
    <Toast topOffset={insets.top + 12} bottomOffset={insets.bottom + 12} />
  );
}

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());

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

  const appIsReady = loaded || Boolean(fontError);

  useEffect(() => {
    configureGoogleSignin();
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
        <SafeAreaProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: {
                backgroundColor: "#FFFFFF",
              },
            }}
          />

          <SafeToast />
        </SafeAreaProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
