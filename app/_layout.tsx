import "../styles/tailwind.css";
import Toast from "react-native-toast-message";
import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { fonts, fontFamily } from "../constants/fonts";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import ZoomProvider from "../components/Providers/ZoomProvider";
import { configureGoogleSignin } from "../lib/google/googleSignin";

SplashScreen.preventAutoHideAsync();

function SafeToast() {
  const insets = useSafeAreaInsets();

  return (
    <Toast topOffset={insets.top + 12} bottomOffset={insets.bottom + 12} />
  );
}

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());

  const [loaded, error] = useFonts({
    // editorial-new
    [fontFamily.editorialThin]: fonts.editorialThin,
    [fontFamily.editorialUltraLight]: fonts.editorialUltraLight,
    [fontFamily.editorialLight]: fonts.editorialLight,
    [fontFamily.editorialRegular]: fonts.editorialRegular,
    [fontFamily.editorialMedium]: fonts.editorialMedium,
    [fontFamily.editorialBold]: fonts.editorialBold,
    [fontFamily.editorialUltraBold]: fonts.editorialUltraBold,
    [fontFamily.editorialHeavy]: fonts.editorialHeavy,

    // saans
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

  useEffect(() => {
    configureGoogleSignin();
  }, []);

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <ZoomProvider>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: {
                  backgroundColor: "#fff",
                },
              }}
            />
          </ZoomProvider>

          <SafeToast />
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
