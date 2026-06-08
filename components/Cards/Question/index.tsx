import React, { useMemo, useState } from "react";
import StatusBadge from "./StatusBadge";
import QuestionOption from "./QuestionOption";
import { View, Text, Pressable } from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export type Option = {
  id: string;
  text: string;
};

export type QuestionCardProps = {
  index?: number;
  question: string;
  marks: number;
  hint?: string;
  options: Option[];
  mode?: "play" | "report";
  selectedOptionId?: string | null;
  correctOptionId?: string | null;
  onSelectOption?: (optionId: string) => void;
};

const QuestionCard: React.FC<QuestionCardProps> = ({
  index = 1,
  question,
  marks,
  hint,
  options,
  mode = "play",
  selectedOptionId = null,
  correctOptionId = null,
  onSelectOption,
}) => {
  const hintHeight = useSharedValue(0);
  const hintOpacity = useSharedValue(0);
  const [showHint, setShowHint] = useState(false);

  // report
  const isReport = mode === "report";

  const reportMeta = useMemo(() => {
    if (!isReport) return null;

    const isUnattempted = !selectedOptionId;
    const isCorrect =
      !!selectedOptionId &&
      !!correctOptionId &&
      selectedOptionId === correctOptionId;
    const isWrong =
      !!selectedOptionId &&
      !!correctOptionId &&
      selectedOptionId !== correctOptionId;

    return { isUnattempted, isCorrect, isWrong };
  }, [isReport, selectedOptionId, correctOptionId]);

  // hint animation
  React.useEffect(() => {
    setShowHint(false);
    hintHeight.value = 0;
    hintOpacity.value = 0;
  }, [question]);

  const toggleHint = () => {
    const nextValue = !showHint;

    setShowHint(nextValue);

    hintHeight.value = withTiming(nextValue ? 1 : 0, { duration: 250 });
    hintOpacity.value = withTiming(nextValue ? 1 : 0, { duration: 200 });
  };

  const animatedHintStyle = useAnimatedStyle(() => {
    return {
      maxHeight: hintHeight.value * 200,
      opacity: hintOpacity.value,
      marginTop: hintHeight.value * 16,
    };
  });

  return (
    <View className="rounded-xl bg-black/[0.04] px-5 py-6">
      <Text className="text-xl font-editorialRegular tracking-tight text-light-primary">
        <Text>{index}. </Text>
        {question}
      </Text>

      <View className="mt-4">
        <View className="flex-row items-center justify-between gap-x-4">
          {!!hint && (
            <Pressable
              onPress={toggleHint}
              className="self-start flex-row items-center gap-x-2 rounded-md border border-light-accent px-3 py-2"
            >
              <FontAwesome6 name="lightbulb" size={14} color="#EC4899" />

              <Text className="text-xs font-saansSemiBold uppercase tracking-tight text-light-accent">
                {showHint ? "Hide Hint" : "Hint"}
              </Text>
            </Pressable>
          )}

          <View className="rounded-md bg-red-600 px-2.5 py-1.5">
            <Text className="text-xs font-saansSemiBold uppercase tracking-tight text-white">
              Marks: {marks}
            </Text>
          </View>
        </View>

        {!!hint && (
          <Animated.View
            style={animatedHintStyle}
            className="w-full overflow-hidden"
          >
            <View className="rounded-xl bg-light-primary p-4">
              <Text className="text-base font-saansMedium tracking-tight leading-6 text-white">
                {hint}
              </Text>
            </View>
          </Animated.View>
        )}
      </View>

      {/* Options */}
      <View className="mt-6 border-t border-black/10 pt-4">
        {/* Report badges */}
        {isReport && reportMeta && (
          <View className="mb-4 flex-row flex-wrap gap-2">
            {reportMeta.isCorrect && (
              <StatusBadge label="Correct Answer" type="correct" />
            )}
            {reportMeta.isWrong && (
              <StatusBadge label="Wrong Answer" type="wrong" />
            )}
            {reportMeta.isUnattempted && (
              <StatusBadge label="Unattempted" type="warning" />
            )}
          </View>
        )}

        {/* Options list */}
        <View className="flex-row flex-wrap gap-y-4">
          {options.map((option) => (
            <QuestionOption
              key={option.id}
              text={option.text}
              mode={mode}
              isSelected={selectedOptionId === option.id}
              isCorrect={correctOptionId === option.id}
              onSelect={() => onSelectOption?.(option.id)}
            />
          ))}
        </View>
      </View>
    </View>
  );
};

export default QuestionCard;
