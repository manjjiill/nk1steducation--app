import { View, Pressable } from "react-native";
import { H2, P } from "./Typography";
import { Ionicons } from "@expo/vector-icons";

type Props = {
  title: string;
  onPress?: () => void;
  showSeeAll?: boolean;
};

export function SectionHeader({ title, onPress, showSeeAll = true }: Props) {
  return (
    <View className="flex-row items-center justify-between">
      <H2 className="!text-[2.5rem] !text-center !leading-[1.25] !font-editorialLight">
        {title}
      </H2>

      {showSeeAll && (
        <Pressable onPress={onPress} className="flex-row items-center">
          <P className="text-base !font-saansMedium !text-light-primary">
            View All
          </P>
          <Ionicons name="chevron-forward" size={18} color="#5749da" />
        </Pressable>
      )}
    </View>
  );
}
