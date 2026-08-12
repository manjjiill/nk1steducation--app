import React from "react";

import { View } from "react-native";

import { useLocalSearchParams } from "expo-router";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import CheckoutHeader from "../CheckoutHeader";

import ComboCheckoutContent from "@/components/Checkout/ComboCheckoutContent";

export default function ComboCheckoutScreen() {
  const insets = useSafeAreaInsets();

  const params = useLocalSearchParams<{
    slug: string;

    title: string;

    price: string;

    originalPrice: string;

    itemCount: string;
  }>();

  /**
   * For combo offers we currently
   * use the combo ID as this dynamic
   * route value.
   */
  const comboId = params.slug;

  return (
    <View className="flex-1 bg-black/[.035]">
      <CheckoutHeader />

      <ComboCheckoutContent
        comboId={comboId}
        title={params.title ?? ""}
        price={Number(params.price ?? 0)}
        originalPrice={Number(params.originalPrice ?? 0)}
        itemCount={Number(params.itemCount ?? 0)}
        bottomInset={insets.bottom}
      />
    </View>
  );
}
