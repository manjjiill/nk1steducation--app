import { getLocales } from "expo-localization";
import { Platform } from "react-native";

export function isNepalRegion() {
  return getLocales().some(
    (locale) => locale.regionCode?.toUpperCase() === "NP",
  );
}

export function shouldUseAppleIAP() {
  if (Platform.OS !== "ios") {
    return false;
  }

  return !isNepalRegion();
}

export function shouldUseLocalPayment() {
  if (Platform.OS === "android") {
    return true;
  }

  return Platform.OS === "ios" && isNepalRegion();
}
