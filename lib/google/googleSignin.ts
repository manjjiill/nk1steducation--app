import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { Platform } from "react-native";

export async function signInWithGoogleAccountPicker() {
  if (Platform.OS === "android") {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    // Clear the previous selection so signIn presents the account chooser.
    await GoogleSignin.signOut();
  }

  return GoogleSignin.signIn();
}

export function configureGoogleSignin() {
  GoogleSignin.configure({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    offlineAccess: false,
    forceCodeForRefreshToken: false,
  });
}
