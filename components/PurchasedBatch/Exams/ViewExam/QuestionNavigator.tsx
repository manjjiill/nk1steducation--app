import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

type Props = {
  total: number;
  activeIndex?: number;
  onSelect: (index: number) => void;
  /** `false` when the caller draws the "Jump to question" label itself. */
  showLabel?: boolean;
  /** Per question, whether it has an answer; answered ones are tinted. */
  answered?: boolean[];
};

const QuestionNavigator: React.FC<Props> = ({
  total,
  activeIndex,
  onSelect,
  showLabel = true,
  answered,
}) => {
  // if (total <= 10) return null;

  return (
    <View className="mb-5">
      {showLabel ? (
        <Text className="mb-3 text-sm font-saansSemiBold uppercase tracking-tight text-gray-500">
          Jump to question
        </Text>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-x-2">
          {Array.from({ length: total }).map((_, index) => {
            const isActive = activeIndex === index;
            const isAnswered = answered?.[index] === true;

            return (
              <Pressable
                key={index}
                onPress={() => onSelect(index)}
                accessibilityRole="button"
                accessibilityLabel={`Question ${index + 1}${
                  isAnswered ? ", answered" : answered ? ", not answered" : ""
                }`}
                className={`h-10 w-10 items-center justify-center rounded-full ${
                  isActive
                    ? "bg-light-primary"
                    : isAnswered
                      ? "bg-green-100"
                      : "bg-black/10"
                }`}
              >
                <Text
                  className={`font-saansSemiBold ${
                    isActive
                      ? "text-white"
                      : isAnswered
                        ? "text-green-700"
                        : "text-gray-700"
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
