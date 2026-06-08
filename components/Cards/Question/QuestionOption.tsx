import React, { useMemo } from "react";
import { View, Text, Pressable } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import AnimatedTick from "./AnimatedTick";

type Props = {
  text: string;
  mode: "play" | "report";
  isSelected: boolean;
  isCorrect: boolean;
  onSelect: () => void;
};

const QuestionOption: React.FC<Props> = ({
  text,
  mode,
  isSelected,
  isCorrect,
  onSelect,
}) => {
  const isReport = mode === "report";

  const variant = useMemo(() => {
    if (!isReport) return isSelected ? "selected" : "default";
    if (isCorrect) return "correct";
    if (isSelected && !isCorrect) return "wrong";
    return "default";
  }, [isReport, isSelected, isCorrect]);

  const showIcon = variant !== "default";

  const optionClass =
    variant === "selected"
      ? "border-light-accent bg-white"
      : variant === "correct"
        ? "border-green-500 bg-green-50"
        : variant === "wrong"
          ? "border-red-500 bg-red-50"
          : "border-black/10 bg-white";

  const textClass =
    variant === "correct"
      ? "text-green-700"
      : variant === "wrong"
        ? "text-red-700"
        : variant === "selected"
          ? "text-light-accent"
          : "text-gray-800";

  const iconBg =
    variant === "selected"
      ? "bg-light-accent"
      : variant === "correct"
        ? "bg-green-600"
        : variant === "wrong"
          ? "bg-red-600"
          : "bg-black/10";

  return (
    <View className="w-full">
      <Pressable
        onPress={mode === "play" ? onSelect : undefined}
        className={`relative h-[50px] justify-center rounded-lg border px-5 ${optionClass}`}
      >
        {showIcon && (
          <View
            className={`absolute left-2 top-[50%] translate-y-[-50%] h-[30px] w-[30px] items-center justify-center rounded-md ${iconBg}`}
          >
            {variant === "wrong" ? (
              <MaterialIcons name="close" size={23} color="#fff" />
            ) : (
              <AnimatedTick size={18} color="#fff" />
            )}
          </View>
        )}

        <Text
          className={`font-saansSemiBold text-[.95rem] tracking-tight ${textClass} ${
            showIcon ? "pl-8 pr-20" : "pl-0"
          }`}
        >
          {text}
        </Text>

        {isReport && isCorrect && (
          <View className="absolute right-3 top-1/2 -translate-y-3 rounded-md bg-green-200 px-2 py-1">
            <Text className="text-[10px] font-saansSemiBold uppercase tracking-tight text-green-800">
              Correct
            </Text>
          </View>
        )}

        {isReport && isSelected && !isCorrect && (
          <View className="absolute right-3 top-1/2 -translate-y-3 rounded-md bg-red-200 px-2 py-1">
            <Text className="text-[10px] font-saansSemiBold uppercase tracking-tight text-red-800">
              Your Answer
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
};

export default QuestionOption;
