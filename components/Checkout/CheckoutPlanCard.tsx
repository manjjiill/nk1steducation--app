import React from "react";
import { Image, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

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
    <View className="relative mb-5 min-h-[6.5rem] overflow-hidden rounded-3xl bg-light-primary/5 border border-light-primary/50">
      <View className="absolute bottom-0 left-0 top-0 w-[6rem] overflow-hidden bg-light-primary">
        {thumbnail ? (
          <Image
            source={{ uri: thumbnail }}
            className="h-full w-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-full w-full items-center justify-center">
            <Ionicons name="school-outline" size={27} color="#ffffff" />
          </View>
        )}
      </View>

      <View className="min-h-[6.5rem] flex-row items-center py-4 pl-[7rem] pr-4">
        <View className="flex-1 pr-3">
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
          <Text className="font-saansBold text-white">
            रु {total.toLocaleString()}
          </Text>
        </View>
      </View>
    </View>
  );
}
