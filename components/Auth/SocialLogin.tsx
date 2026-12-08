import { ActivityIndicator, Image, Pressable, View } from "react-native";

import { P } from "../ui/Typography";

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
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`h-14 flex-row items-center justify-center rounded-full bg-light-primary/10 ${
        isDisabled ? "opacity-60" : "opacity-100"
      }`}
    >
      <View className="flex-row items-center justify-center gap-2.5">
        {loading ? (
          <ActivityIndicator />
        ) : (
          <Image
            source={require("../../assets/icons/google.png")}
            style={{
              width: 15,
              height: 15,
            }}
            resizeMode="contain"
          />
        )}

        <P
          style={{
            fontSize: 18,
            lineHeight: 22,
          }}
          className="font-saansMedium tracking-tight"
        >
          {loading ? "Signing in..." : title}
        </P>
      </View>
    </Pressable>
  );
}
