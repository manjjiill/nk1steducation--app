import { MaterialIcons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";

interface Props {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  value: string;
}

const ExamMetaItem = ({ icon, label, value }: Props) => {
  return (
    <View className="w-1/2 flex-row items-start gap-x-3">
      <MaterialIcons name={icon} size={22} color="#5749da" />

      <View className="flex-1">
        <Text className="text-xs uppercase font-saansMedium tracking-tight text-gray-600">
          {label}
        </Text>
        <Text className="text-sm capitalize font-saansSemiBold text-black/80">
          {value}
        </Text>
      </View>
    </View>
  );
};

export default ExamMetaItem;
