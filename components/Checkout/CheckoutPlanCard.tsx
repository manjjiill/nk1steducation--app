import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import RemoteImage from "../ui/RemoteImage";
import { CountingPriceTag } from "../ui/Price";

type CheckoutPlanCardProps = {
  title: string;
  thumbnail?: string;
  total: number;
};

export default function CheckoutPlanCard({
  title,
  thumbnail,
  total,
}: CheckoutPlanCardProps) {
  return (
    <View className="mb-5 min-h-[6.5rem] flex-row items-center overflow-hidden rounded-3xl border border-light-primary/50 bg-light-primary/5 p-3">
      {/*
       * Small thumbnail, never cropped: 16:9 like the batch posters, and
       * "contain" so an image of another shape still shows whole.
       */}
      <View className="aspect-video w-[7.5rem] items-center justify-center overflow-hidden rounded-xl bg-light-primary">
        {thumbnail ? (
          <RemoteImage
            source={{ uri: thumbnail }}
            className="h-full w-full"
            resizeMode="contain"
            accessibilityLabel={title}
          />
        ) : (
          <Ionicons name="school-outline" size={27} color="#ffffff" />
        )}
      </View>

      <View className="flex-1 px-3">
        <Text className="text-xs font-saansBold uppercase tracking-wider text-light-primary">
          Your Batch
        </Text>

        <Text
          numberOfLines={2}
          className="mt-1 text-lg font-editorialMedium tracking-tight text-black/90"
        >
          {title}
        </Text>
      </View>

      <View className="shrink-0 rounded-full bg-light-primary px-4 py-2.5">
        <CountingPriceTag
          amount={total}
          countOnMount={false}
          className="font-saansBold text-white"
        />
      </View>
    </View>
  );
}
