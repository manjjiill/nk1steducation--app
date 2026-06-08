import React from "react";
import { Pressable, Text, View } from "react-native";

type ReportFilter = "total" | "correct" | "wrong" | "unattempted";

type Props = {
  total: number;
  correct: number;
  wrong: number;
  unattempted: number;
  activeFilter: ReportFilter;
  onSelectFilter: (filter: ReportFilter) => void;
};

const ReportSummary: React.FC<Props> = ({
  total,
  correct,
  wrong,
  unattempted,
  activeFilter,
  onSelectFilter,
}) => {

  

  return (
    <View className="flex-row flex-wrap gap-4">
      <SummaryCard
        label="Total Questions"
        value={total}
        type="total"
        active={activeFilter === "total"}
        onPress={() => onSelectFilter("total")}
      />

      <SummaryCard
        label="Correct Answers"
        value={correct}
        type="correct"
        active={activeFilter === "correct"}
        onPress={() => onSelectFilter("correct")}
      />

      <SummaryCard
        label="Wrong Answers"
        value={wrong}
        type="wrong"
        active={activeFilter === "wrong"}
        onPress={() => onSelectFilter("wrong")}
      />

      <SummaryCard
        label="Unattempted"
        value={unattempted}
        type="warning"
        active={activeFilter === "unattempted"}
        onPress={() => onSelectFilter("unattempted")}
      />
    </View>
  );
};

const SummaryCard = ({
  label,
  value,
  type,
  active,
  onPress,
}: {
  label: string;
  value: number;
  type: "total" | "correct" | "wrong" | "warning";
  active: boolean;
  onPress: () => void;
}) => {
  const bgClass =
    type === "total"
      ? "bg-light-primary/10"
      : type === "correct"
        ? "bg-green-50"
        : type === "wrong"
          ? "bg-red-50"
          : "bg-yellow-50";

  const textClass =
    type === "total"
      ? "text-light-primary"
      : type === "correct"
        ? "text-green-700"
        : type === "wrong"
          ? "text-red-700"
          : "text-yellow-700";

  return (
    <Pressable
      onPress={onPress}
      className={`w-[47.5%] rounded-xl border px-4 py-4 ${bgClass} ${
        active ? "border-black/50" : "border-transparent"
      }`}
    >
      <Text className={`text-xs font-saansSemiBold uppercase ${textClass}`}>
        {label}
      </Text>

      <Text className={`mt-3 text-3xl font-saansSemiBold ${textClass}`}>
        {value}
      </Text>
    </Pressable>
  );
};

export default ReportSummary;
