import { ActivityIndicator, Image, Platform, Pressable } from "react-native";
import { P } from "../ui/Typography";
import * as Localization from "expo-localization";

type SocialButtonProps = {
  title?: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
};

export function GoogleButton({
  title = "Continue with Google",
  onPress,
  disabled = false,
  loading = false,
}: SocialButtonProps) {
  const countryCode = Localization.getLocales()[0]?.regionCode;

  // iOS only:
  // Hide Google login when device region is outside Nepal.
  // Android always shows Google login.
  if (Platform.OS === "ios" && countryCode !== "NP") {
    return null;
  }

  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`h-14 flex-row items-center justify-center gap-4 rounded-full bg-light-primary/10 ${
        isDisabled ? "opacity-60" : "opacity-100"
      }`}
    >
      {loading ? (
        <ActivityIndicator />
      ) : (
        <Image
          source={require("../../assets/icons/google.png")}
          className="h-6 w-6"
          resizeMode="contain"
        />
      )}

      <P className="font-saansMedium">{loading ? "Signing in..." : title}</P>
    </Pressable>
  );
}
