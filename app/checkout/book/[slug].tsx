import React from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import CheckoutHeader from "../CheckoutHeader";
import BookCheckoutContent from "@/components/Checkout/BookCheckoutContent";

/**
 * A printed book: a batch's book with the batch (`mode=bundle`) or on its
 * own (`mode=book`), or a book from the store (`mode=store`, slug = book id).
 */
export default function BookCheckoutScreen() {
  const insets = useSafeAreaInsets();

  const params = useLocalSearchParams<{
    slug: string;
    mode?: string;
    quantity?: string;
  }>();

  return (
    <View className="flex-1 bg-black/[.035]">
      <CheckoutHeader />

      <BookCheckoutContent
        slug={params.slug}
        mode={
          params.mode === "store"
            ? "store"
            : params.mode === "book"
              ? "book"
              : "bundle"
        }
        initialQuantity={Number(params.quantity) || 1}
        bottomInset={insets.bottom}
      />
    </View>
  );
}
