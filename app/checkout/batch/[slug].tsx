import React from "react";
import CheckoutHeader from "../CheckoutHeader";
import BatchCheckoutContent from "@/components/Checkout/BatchCheckoutContent";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function BatchCheckoutScreen() {
  const insets = useSafeAreaInsets();

  const params = useLocalSearchParams<{
    slug: string;
    id: string;
    title: string;
    actualPrice: string;
    offerPrice: string;
    thumbnail?: string;
    courseName?: string;
  }>();

  return (
    <View className="flex-1 bg-black/[.035]">
      <CheckoutHeader />

      <BatchCheckoutContent
        batchId={params.id}
        title={params.title}
        courseName={params.courseName}
        thumbnail={params.thumbnail}
        actualPrice={Number(params.actualPrice || 0)}
        offerPrice={Number(params.offerPrice || 0)}
        bottomInset={insets.bottom}
      />
    </View>
  );
}
