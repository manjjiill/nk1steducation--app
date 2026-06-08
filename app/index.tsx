import { Redirect } from "expo-router";

export default function Index() {
  const hasSeenOnboarding = true;
  const isLoggedIn = false;

  if (!hasSeenOnboarding) {
    return <Redirect href="/onboarding" />;
  }

  if (!isLoggedIn) {
    return <Redirect href="/auth" />;
  }

  return <Redirect href="/(tabs)" />;
}
