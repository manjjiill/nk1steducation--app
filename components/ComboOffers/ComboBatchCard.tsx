import React, { useCallback, useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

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

  const subtitlePreview = useMemo(
    () => richTextToPlainText(batch.subtitle),
    [batch.subtitle],
  );

  const openBatchDetails = useCallback(() => {
    if (!batch.slug) {
      return;
    }

    router.push({
      pathname: "/(tabs)/batches/[slug]",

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
        {batch.image ? (
          <FallbackImage
            uri={batch.image}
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

          <View className="mt-5">
            <P className="!text-[.8rem] !font-saansSemiBold uppercase tracking-wider !text-black/60">
              Batch Price
            </P>

            <Text className="!text-[2rem] !font-saansHeavy tracking-tighter !text-light-primary">
              {formatPrice(batch.price)}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
