import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "@/lib/api/auth/auth.hook";
import { getHasSeenOnboarding } from "@/lib/onboarding/onboarding-store";
import { Appearance } from "react-native";

Appearance.setColorScheme("light");

export default function Index() {
  const { isAuthenticated, isLoadingUser } = useAuth();
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(
    null,
  );

  useEffect(() => {
    getHasSeenOnboarding().then(setHasSeenOnboarding);
  }, []);

  // Wait for both the onboarding flag and the current-user check to resolve.
  if (hasSeenOnboarding === null || isLoadingUser) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!hasSeenOnboarding) {
    return <Redirect href="/onboarding" />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/auth" />;
  }

  return <Redirect href="/(tabs)" />;
}
