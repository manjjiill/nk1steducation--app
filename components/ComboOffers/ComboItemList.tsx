import React from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { FallbackImage } from "@/components/ui/FallbackImage";
import { useScrollSafePress } from "@/hooks/useScrollSafePress";
import type { ComboSelectableItem } from "@/lib/api/comboOffer/comboOffer.type";

/* Same proportions as the home page's combo card. */
const THUMBNAIL_WIDTH = "46%";

function ComboItemRow({ item }: { item: ComboSelectableItem }) {
  const openBatch = () => {
    if (!item.slug) return;

    router.push({
      pathname: "/batches/[slug]",
      params: { slug: item.slug },
    } as never);
  };

  // Does not open the batch when the touch was part of a scroll.
  const { onTouchStart, onTouchMove, onPress } = useScrollSafePress(openBatch);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View details for ${item.title}`}
      disabled={!item.slug}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onPress={onPress}
      className="flex-row items-center gap-x-3.5 active:opacity-80"
    >
      <FallbackImage
        uri={item.image ?? item.thumbnail}
        containerClassName="aspect-video overflow-hidden rounded-xl bg-black/5"
        containerStyle={{ width: THUMBNAIL_WIDTH }}
        imageClassName="h-full w-full"
        resizeMode="cover"
      />

      <Text
        numberOfLines={3}
        className="flex-1 font-saansMedium text-base leading-[1.35rem] tracking-tight text-black/80"
      >
        {item.title}
      </Text>
    </Pressable>
  );
}

/** The "+" joining two batches; it straddles both thumbnails. */
function ComboPlus() {
  return (
    <View
      pointerEvents="none"
      className="z-10 h-3 items-center justify-center"
      style={{ width: THUMBNAIL_WIDTH }}
    >
      <View className="h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-light-primary">
        <Ionicons name="add" size={20} color="#fff" />
      </View>
    </View>
  );
}

/**
 * The batches in a combo, drawn like the home page's combo card (thumbnail
 * and title, joined by "+"), without its entrance animation.
 */
export default function ComboItemList({
  items,
}: {
  items: ComboSelectableItem[];
}) {
  return (
    <View>
      {items.map((item, index) => (
        <React.Fragment key={item.id || item._id || index}>
          {index > 0 ? <ComboPlus /> : null}

          <ComboItemRow item={item} />
        </React.Fragment>
      ))}
    </View>
  );
}
