import { View } from "react-native";
import { P } from "./Typography";

type SeparatorProps = {
  text?: string;
};

export function Separator({ text = "Or continue with" }: SeparatorProps) {
  return (
    <View className="flex-row items-center gap-3">
      <View className="h-px flex-1 bg-black/10" />
      <P className="text-xs opacity-60 uppercase font-saansMedium">{text}</P>
      <View className="h-px flex-1 bg-black/10" />
    </View>
  );
}
