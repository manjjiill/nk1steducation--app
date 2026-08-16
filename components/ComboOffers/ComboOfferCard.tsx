import React from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { H2, P } from "@/components/ui/Typography";

import type { ComboOffer } from "@/lib/api/comboOffer/comboOffer.type";
import ComboBatchCard from "./ComboBatchCard";
import Toast from "react-native-toast-message";
import { router } from "expo-router";
import { useEnrollmentGate } from "@/hooks/useEnrollmentGate";
import { useAuth } from "@/lib/api/auth/auth.hook";

type ComboOfferCardProps = {
  offer: ComboOffer;
};

function formatPrice(price: number) {
  return `रु ${price.toLocaleString("en-IN")}`;
}

export default function ComboOfferCard({ offer }: ComboOfferCardProps) {
  const items = offer.items ?? [];

  const { user, isLoadingUser } = useAuth();

  const enrollmentGate = useEnrollmentGate();

  const savings = Math.max(offer.originalPrice - offer.price, 0);

  const discountPercentage =
    offer.originalPrice > 0
      ? Math.round((savings / offer.originalPrice) * 100)
      : 0;

  const canPurchase =
    offer.type === "batch" && items.length >= 2 && offer.price > 0;

  /**
   * Same authentication behavior
   * as BatchCard.
   */
  const requireAuthentication = () => {
    if (user) {
      return true;
    }

    Toast.show({
      type: "info",

      text1: "Login required",

      text2: "Please login before purchasing this combo.",
    });

    router.push("/(auth)/auth");

    return false;
  };

  /**
   * Navigate to combo checkout.
   *
   * We only send display information
   * through route params.
   *
   * Backend remains authoritative
   * for the actual combo price.
   */
  const navigateToCheckout = () => {
    router.push({
      pathname: "/checkout/combo/[slug]",

      params: {
        /**
         * We're using the combo ID as
         * the dynamic route value.
         */
        slug: offer.id,

        title: offer.title,

        price: String(offer.price),

        originalPrice: String(offer.originalPrice),

        itemCount: String(items.length),
      },
    });
  };

  /**
   * Same paid-purchase gate
   * as BatchCard.
   */
  const handlePurchase = () => {
    if (!offer?.id || offer.type !== "batch") {
      Toast.show({
        type: "error",
        text1: "Invalid combo offer",
      });

      return;
    }

    if (items.length < 2) {
      Toast.show({
        type: "error",

        text1: "Invalid combo",

        text2: "This combo does not contain enough batches.",
      });

      return;
    }

    if (!requireAuthentication()) {
      return;
    }

    enrollmentGate.continueWithEnrollmentCheck(navigateToCheckout);
  };

  return (
    <View className="relative overflow-hidden rounded-[28px] border border-light-primary/10 bg-white">
      {/* Decorative background */}
      <View className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-light-primary/5" />

      <View className="absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-light-secondary/10" />

      <View className="relative z-10 p-5">
        {/* HEADER */}
        <View>
          <H2 className="text-[1.75rem] leading-[2rem] tracking-tighter !font-editorialRegular !text-light-primary">
            {offer.title}
          </H2>

          {/* BADGES */}
          <View className="mb-2 flex-row flex-wrap gap-2">
            <View className="flex-row items-center gap-2 rounded-full bg-light-accent/10 px-3 py-1.5">
              <Ionicons name="layers-outline" size={15} color="#f64ad2" />

              <P className="!text-[.8rem] leading-[14px] !font-saansSemiBold uppercase tracking-wider !text-light-accent">
                {items.length} {offer.type === "batch" ? "Batches" : "Courses"}
              </P>
            </View>

            {discountPercentage > 0 && (
              <View className="flex-row items-center gap-2 rounded-full bg-light-primary/10 px-3 py-1.5">
                <Ionicons name="pricetag-outline" size={15} color="#6d28d9" />

                <P className="!text-[.8rem] leading-[14px] !font-saansBold uppercase tracking-wide !text-light-primary">
                  {discountPercentage}% Discount
                </P>
              </View>
            )}
          </View>

          {offer.description ? (
            <P className="mt-5 mb-3 leading-6 text-black/60">
              {offer.description}
            </P>
          ) : null}
        </View>

        {/* ITEMS */}
        <View className="mt-7">
          {items.map((item, index) => (
            <View key={item.id}>
              <ComboBatchCard batch={item} />

              {index < items.length - 1 && (
                <View className="relative z-20 h-8 items-center justify-center">
                  <View className="h-12 w-12 items-center justify-center rounded-full border border-light-primary/10 bg-light-accent">
                    <Ionicons name="add" size={25} color="#fff" />
                  </View>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* FOOTER */}
        <View className="mt-7 border-t border-black/10 border-dashed pt-6">
          <P className="!text-[.8rem] !font-saansBold uppercase tracking-wider !text-black/60">
            Total Combo Price
          </P>

          <View className="mt-2 flex-row w-full flex-wrap items-center gap-5">
            <Text className="text-[2rem] leading-[2.4rem] font-saansBold tracking-tighter text-light-primary">
              {formatPrice(offer.price)}
            </Text>

            {offer.originalPrice > offer.price && (
              <Text className="text-base font-saansMedium inline-block bg-green-400 text-black/45 line-through">
                {formatPrice(offer.originalPrice)}
              </Text>
            )}
          </View>

          {savings > 0 && (
            <View className="mt-3 self-start rounded-lg bg-green-100 px-3 py-2">
              <P className="text-sm !font-saansSemiBold !text-green-700">
                Save {formatPrice(savings)}
              </P>
            </View>
          )}

          <Pressable
            disabled={!canPurchase || isLoadingUser}
            onPress={handlePurchase}
            className={`mt-6 w-full items-center justify-center rounded-xl py-4 ${
              canPurchase && !isLoadingUser ? "bg-light-primary" : "bg-black/10"
            }`}
          >
            <P
              className={`!font-saansBold uppercase tracking-wide ${
                canPurchase && !isLoadingUser ? "!text-white" : "!text-black/40"
              }`}
            >
              {offer.type === "batch" ? "Purchase Batch Combo" : "Coming Soon"}
            </P>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
