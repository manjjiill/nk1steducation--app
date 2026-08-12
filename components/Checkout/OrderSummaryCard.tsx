import React from "react";
import { Text, View } from "react-native";

type Props = {
  title: string;
  courseName?: string;

  actualPrice: number;
  offerPrice: number;
  total: number;
  savings: number;

  hasDiscount: boolean;
  discountPercentage: number;
};

export default function OrderSummaryCard({
  title,
  courseName,
  actualPrice,
  offerPrice,
  total,
  savings,
  hasDiscount,
  discountPercentage,
}: Props) {
  return (
    <View className="mb-5 rounded-3xl bg-white py-5 px-5 shadow-custom-1 border border-black/5">
      <Text className="mb-6 text-xl font-editorialMedium tracking-tighter text-dark-primary">
        Order Summary
      </Text>

      <SummaryRow label="Type" value="Batch" badge />

      <View className="mt-5 flex-row items-start justify-between gap-5">
        <Text className="text-base font-saansMedium text-black/45">
          Product
        </Text>

        <Text className="max-w-[65%] text-right text-base font-saansBold leading-6 text-black/85">
          {title}
        </Text>
      </View>

      {courseName && (
        <View className="mt-4">
          <SummaryRow label="Course" value={courseName} />
        </View>
      )}

      <View className="my-6 h-px bg-black/5" />

      <SummaryRow
        label="Original Price"
        value={`रु ${actualPrice.toLocaleString()}`}
      />

      {hasDiscount && (
        <>
          <View className="mt-4">
            <SummaryRow
              label={`Discount (${discountPercentage}%)`}
              value={`- रु ${savings.toLocaleString()}`}
              valueClassName="text-green-600"
            />
          </View>

          <View className="mt-4">
            <SummaryRow
              label="Offer Price"
              value={`रु ${offerPrice.toLocaleString()}`}
            />
          </View>
        </>
      )}

      <View className="mt-6 h-px bg-black/5" />

      <View className="mt-6 flex-row items-center justify-between">
        <Text className="text-xl font-saansBold text-black">Total</Text>

        <Text className="text-[1.65rem] font-saansBold text-light-primary">
          रु {total.toLocaleString()}
        </Text>
      </View>
    </View>
  );
}

function SummaryRow({
  label,
  value,
  badge = false,
  valueClassName = "",
}: {
  label: string;
  value: string;
  badge?: boolean;
  valueClassName?: string;
}) {
  return (
    <View className="flex-row items-center justify-between gap-5">
      <Text className="text-base font-saansMedium text-black/45">{label}</Text>

      {badge ? (
        <View className="rounded-full bg-light-primary/10 px-3 py-1.5">
          <Text className="text-sm font-saansBold text-light-primary">
            {value}
          </Text>
        </View>
      ) : (
        <Text
          className={`max-w-[65%] text-right font-saansSemiBold text-black/80 ${valueClassName}`}
        >
          {value}
        </Text>
      )}
    </View>
  );
}
