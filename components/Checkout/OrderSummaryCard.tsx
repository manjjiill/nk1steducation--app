import React from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutUp } from "react-native-reanimated";

import { CountingPriceTag } from "../ui/Price";

type Props = {
  title: string;
  courseName?: string;

  actualPrice: number;
  offerPrice: number;
  total: number;
  savings: number;

  hasDiscount: boolean;
  discountPercentage: number;

  /** Taken off when paying with eSewa; `total` is before it. */
  esewaDiscount?: number;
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
  esewaDiscount = 0,
}: Props) {
  return (
    <View className="mb-5 rounded-3xl bg-white py-5 px-5 shadow-custom-1 border border-black/5">
      <Text className="mb-4 text-lg font-editorialMedium tracking-tighter text-dark-primary">
        Order Summary
      </Text>

      <SummaryRow label="Type" value="Batch" badge />

      <View className="mt-3.5 flex-row items-start justify-between gap-5">
        <Text className="text-sm font-saansMedium text-black/45">Product</Text>

        <Text className="max-w-[65%] text-right text-sm font-saansBold leading-5 text-black/85">
          {title}
        </Text>
      </View>

      {courseName && (
        <View className="mt-3">
          <SummaryRow label="Course" value={courseName} />
        </View>
      )}

      <View className="my-4 h-px bg-black/5" />

      <SummaryRow
        label="Original Price"
        value={`रु ${actualPrice.toLocaleString()}`}
      />

      {hasDiscount && (
        <>
          <View className="mt-3">
            <SummaryRow
              label={`Discount (${discountPercentage}%)`}
              value={`- रु ${savings.toLocaleString()}`}
              valueClassName="text-green-600"
            />
          </View>

          <View className="mt-3">
            <SummaryRow
              label="Offer Price"
              value={`रु ${offerPrice.toLocaleString()}`}
            />
          </View>
        </>
      )}

      {esewaDiscount > 0 ? (
        <Animated.View
          entering={FadeInDown.duration(260)}
          exiting={FadeOutUp.duration(180)}
          className="mt-3"
        >
          <SummaryRow
            label="eSewa discount"
            value={`- रु ${esewaDiscount.toLocaleString()}`}
            valueClassName="text-green-600"
          />
        </Animated.View>
      ) : null}

      <View className="mt-4 h-px bg-black/5" />

      <View className="mt-4 flex-row items-center justify-between">
        <Text className="text-xl font-saansBold text-black">Total</Text>

        <CountingPriceTag
          amount={Math.max(0, total - esewaDiscount)}
          countOnMount={false}
          className="text-[1.65rem] font-saansBold text-light-primary"
        />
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
      <Text className="text-sm font-saansMedium text-black/45">{label}</Text>

      {badge ? (
        <View className="rounded-full bg-light-primary/10 px-2.5 py-1">
          <Text className="text-xs font-saansBold text-light-primary">
            {value}
          </Text>
        </View>
      ) : (
        <Text
          className={`max-w-[65%] text-right text-sm font-saansSemiBold text-black/80 ${valueClassName}`}
        >
          {value}
        </Text>
      )}
    </View>
  );
}
