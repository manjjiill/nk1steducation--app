import AsyncStorage from "@react-native-async-storage/async-storage";

const ONBOARDING_SEEN_KEY = "has_seen_onboarding_la";

export async function getHasSeenOnboarding() {
  const value = await AsyncStorage.getItem(ONBOARDING_SEEN_KEY);
  return value === "true";
}

export async function setHasSeenOnboarding() {
  await AsyncStorage.setItem(ONBOARDING_SEEN_KEY, "true");
}

export async function clearHasSeenOnboarding() {
  await AsyncStorage.removeItem(ONBOARDING_SEEN_KEY);
}
