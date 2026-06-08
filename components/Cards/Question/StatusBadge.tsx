import React from "react";
import { View, Text } from "react-native";

type Props = {
  label: string;
  type: "correct" | "wrong" | "warning";
};

const StatusBadge: React.FC<Props> = ({ label, type }) => {
  const containerClass =
    type === "correct"
      ? "border-green-500/30 bg-green-100"
      : type === "wrong"
        ? "border-red-500/30 bg-red-100"
        : "border-yellow-500/30 bg-yellow-100";

  const textClass =
    type === "correct"
      ? "text-green-700"
      : type === "wrong"
        ? "text-red-700"
        : "text-yellow-700";

  return (
    <View className={`rounded-md border px-3 py-2 ${containerClass}`}>
      <Text
        className={`text-xs font-saansSemiBold uppercase tracking-tight ${textClass}`}
      >
        {label}
      </Text>
    </View>
  );
};

export default StatusBadge;
