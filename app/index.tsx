import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "@/lib/api/auth/auth.hook";
import { getHasSeenOnboarding } from "@/lib/onboarding/onboarding-store";
import { prepareStartBatchForLaunch } from "@/lib/home/startBatch";
import { Appearance } from "react-native";

Appearance.setColorScheme("light");

export default function Index() {
  const { isAuthenticated, isLoadingUser, user } = useAuth();
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(
    null,
  );

  useEffect(() => {
    getHasSeenOnboarding().then(setHasSeenOnboarding);
  }, []);

  /*
   * A student who chose a batch to open on start: look it up before going
   * to the tabs, which open it once they are on screen.
   */
  const userId = user?._id;
  const [startBatchReadyFor, setStartBatchReadyFor] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (!userId) return;
    void prepareStartBatchForLaunch(userId).finally(() =>
      setStartBatchReadyFor(userId),
    );
  }, [userId]);

  const isPreparingStartBatch =
    Boolean(userId) && startBatchReadyFor !== userId;

  // Wait for both the onboarding flag and the current-user check to resolve.
  if (hasSeenOnboarding === null || isLoadingUser || isPreparingStartBatch) {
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
