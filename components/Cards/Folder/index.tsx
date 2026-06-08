import React from "react";
import FolderIcon from "./FolderIcon";
import { Text, View } from "react-native";

type FolderProps = {
  title: string;
  color?: string;
  count?: number;
  label?: string;
};

const FolderCard = ({
  title,
  color,
  count = 0,
  label = "exams",
}: FolderProps) => {
  return (
    <View className="items-center justify-center p-4">
      <View className="w-full relative">
        <FolderIcon color={color} />

        <View className="absolute bottom-0 w-full h-[100px] rounded-bl-3xl rounded-br-3xl px-5 pb-5 justify-end">
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="text-white text-3xl font-editorialRegular capitalize tracking-tight"
          >
            {title}
          </Text>

          <Text className="text-white/85 drop-shadow-sm font-saansMedium leading-[1] mt-2 text-lg tracking-tighter capitalize">
            {count} {count === 1 ? label.replace(/s$/, "") : label}
          </Text>
        </View>
      </View>
    </View>
  );
};

export default FolderCard;
