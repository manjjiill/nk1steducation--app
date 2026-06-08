import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

type Props = {
  total: number;
  activeIndex?: number;
  onSelect: (index: number) => void;
};

const QuestionNavigator: React.FC<Props> = ({
  total,
  activeIndex,
  onSelect,
}) => {
  // if (total <= 10) return null;

  return (
    <View className="mb-5">
      <Text className="mb-3 text-sm font-saansSemiBold uppercase tracking-tight text-gray-500">
        Jump to question
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-x-2">
          {Array.from({ length: total }).map((_, index) => {
            const isActive = activeIndex === index;

            return (
              <Pressable
                key={index}
                onPress={() => onSelect(index)}
                className={`h-10 w-10 items-center justify-center rounded-full ${
                  isActive ? "bg-light-primary" : "bg-black/10"
                }`}
              >
                <Text
                  className={`font-saansSemiBold ${
                    isActive ? "text-white" : "text-gray-700"
                  }`}
                >
                  {index + 1}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
};

export default QuestionNavigator;
