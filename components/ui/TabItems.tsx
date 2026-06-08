import React from "react";
import { ScrollView, Pressable, Text, View } from "react-native";

type TabItem = {
  id: string;
  label: string;
};

type Props = {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
};

const TabItems: React.FC<Props> = ({ items, activeId, onChange }) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        gap: 10,
      }}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;

        return (
          <Pressable
            key={item.id}
            onPress={() => onChange(item.id)}
            className={`h-[40px] px-[25px] rounded-full items-center justify-center ${
              isActive ? "bg-yellow-400" : "bg-black/10"
            }`}
          >
            <Text
              className={`text-base ${
                isActive
                  ? "text-black font-saansSemiBold"
                  : "text-black/60 font-saansMedium"
              }`}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

export default TabItems;
