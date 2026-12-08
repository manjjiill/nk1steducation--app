import React, { useCallback, useEffect, useMemo } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getLocales } from "expo-localization";
import { useIAP } from "expo-iap";

import { H2, P } from "@/components/ui/Typography";
import { FallbackImage } from "@/components/ui/FallbackImage";

import type { ComboSelectableItem } from "@/lib/api/comboOffer/comboOffer.type";
import { useRouter } from "expo-router";
import { richTextToPlainText } from "../TabBar/utils";
import { useScrollSafePress } from "@/hooks/useScrollSafePress";

type ComboBatchCardProps = {
  batch: ComboSelectableItem;
};

function formatPrice(price: number) {
  return `रु ${price.toLocaleString("en-IN")}`;
}

export default function ComboBatchCard({ batch }: ComboBatchCardProps) {
  const router = useRouter();

  const isNepalRegion = useMemo(
    () =>
      getLocales().some((locale) => locale.regionCode?.toUpperCase() === "NP"),
    [],
  );

  const useAppleIAP = Platform.OS === "ios" && !isNepalRegion;
  const useLocalPayment =
    Platform.OS === "android" || (Platform.OS === "ios" && isNepalRegion);

  const batchId = batch.id || batch._id || "";
  const appleProductId = batchId ? `batch.${batchId}` : "";

  const actualPrice =
    batch.actualPrice ?? batch.originalPrice ?? batch.price ?? 0;

  const compactOfferPrice =
    typeof batch.originalPrice === "number" &&
    typeof batch.price === "number" &&
    batch.price >= 0 &&
    batch.price < batch.originalPrice
      ? batch.price
      : undefined;

  const offerPrice = batch.offerPrice ?? compactOfferPrice;

  const hasDiscount =
    typeof offerPrice === "number" &&
    offerPrice >= 0 &&
    offerPrice < actualPrice;

  const displayPrice = hasDiscount ? offerPrice : actualPrice;
  const isFreeBatch = displayPrice === 0;

  const discountPercentage =
    hasDiscount && actualPrice > 0
      ? Math.round(((actualPrice - offerPrice) / actualPrice) * 100)
      : 0;

  const { connected, products, fetchProducts } = useIAP();

  useEffect(() => {
    if (!useAppleIAP || isFreeBatch || !connected || !appleProductId) {
      return;
    }

    const loadAppleProduct = async () => {
      try {
        await fetchProducts({
          skus: [appleProductId],
          type: "in-app",
        });
      } catch (error) {
        console.error("Failed to fetch combo batch Apple product:", error);
      }
    };

    void loadAppleProduct();
  }, [useAppleIAP, isFreeBatch, connected, appleProductId, fetchProducts]);

  const appleProduct = useMemo(
    () => products.find((product) => product.id === appleProductId),
    [products, appleProductId],
  );

  const appleDisplayPrice = appleProduct?.displayPrice;

  const subtitlePreview = useMemo(
    () => richTextToPlainText(batch.subtitle ?? batch.description),
    [batch.description, batch.subtitle],
  );

  const image = batch.image ?? batch.thumbnail;

  const openBatchDetails = useCallback(() => {
    if (!batch.slug) {
      return;
    }

    router.push({
      pathname: "/batches/[slug]",

      params: {
        slug: batch.slug,
      },
    } as never);
  }, [batch.slug, router]);

  const { onTouchStart, onTouchMove, onPress } =
    useScrollSafePress(openBatchDetails);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View details for ${batch.title}`}
      disabled={!batch.slug}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onPress={onPress}
      className="w-full overflow-hidden rounded-2xl border border-black/10 bg-white p-3"
      style={({ pressed }) => ({
        opacity: pressed ? 0.96 : 1,

        transform: [
          {
            scale: pressed ? 0.99 : 1,
          },
        ],
      })}
    >
      <View pointerEvents="none">
        {/* IMAGE */}
        {image ? (
          <FallbackImage
            uri={image}
            containerClassName="w-full aspect-video overflow-hidden rounded-xl bg-black/5"
            imageClassName="w-full h-full"
            resizeMode="cover"
          />
        ) : (
          <View className="aspect-video w-full items-center justify-center rounded-xl bg-light-secondary">
            <Ionicons name="image-outline" size={40} color="rgba(0,0,0,0.25)" />
          </View>
        )}

        {/* CONTENT */}
        <View className="px-1 pb-1 pt-4">
          <H2
            style={{
              lineHeight: 28,
            }}
            className="text-[1.2rem] tracking-tighter font-editorialRegular text-black/80"
          >
            {batch.title}
          </H2>

          {subtitlePreview ? (
            <P
              numberOfLines={3}
              ellipsizeMode="tail"
              className="mt-2 leading-6 text-black/55"
            >
              {subtitlePreview}
            </P>
          ) : null}

          {!isFreeBatch ? (
            <View className="mt-5 flex-row items-end justify-between gap-3">
              <View className="flex-1">
                <P className="!text-[.8rem] !font-saansSemiBold uppercase tracking-wider !text-black/60">
                  {useLocalPayment ? "Batch Price" : "App Store Price"}
                </P>

                {useLocalPayment ? (
                  <View className="mt-1 flex-row flex-wrap items-center gap-2">
                    <Text className="text-[2rem] font-saansHeavy tracking-tighter text-light-primary">
                      {formatPrice(displayPrice)}
                    </Text>

                    {hasDiscount ? (
                      <Text className="text-sm font-saansMedium text-black/45 line-through">
                        {formatPrice(actualPrice)}
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <Text className="mt-1 text-[2rem] font-saansHeavy tracking-tighter text-light-primary">
                    {appleDisplayPrice ?? "Loading..."}
                  </Text>
                )}
              </View>

              {useLocalPayment && hasDiscount ? (
                <View className="mb-1 rounded-md bg-[#DFF1E4] px-2.5 py-2">
                  <P className="text-sm !font-saansSemiBold !text-green-700">
                    {discountPercentage}% Off
                  </P>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
