import { getDeliveryOfferLabel } from "@/lib/api/book/book.type";
import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import RemoteImage from "@/components/ui/RemoteImage";
import CardBadge, { CARD_BADGE_POSITION } from "@/components/ui/CardBadge";
import { Button } from "@/components/ui/Button";
import { CountingPriceTag, RupeeText } from "@/components/ui/Price";
import { formatNpr, type PublicOfferBook } from "@/lib/api/book/book.type";

export const MAX_BOOK_COPIES = 10;

type Props = {
  book: PublicOfferBook;
  index?: number;
  onDetails: (quantity: number) => void;
  onBuy: (quantity: number) => void;
};

/**
 * A book in the store, in the same frame as a batch card. Mirrors the
 * website's BookCard: the cover stands on a soft stage (and floats gently),
 * copies are picked here, Details opens the book, Buy now goes to checkout.
 */
export default function BookStoreCard({
  book,
  index = 0,
  onDetails,
  onBuy,
}: Props) {
  const [quantity, setQuantity] = useState(1);
  const total = book.price * quantity;

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 70).duration(400)}
      className="w-full rounded-2xl bg-light-primary p-[1px]"
    >
      <View className="rounded-2xl bg-white px-3 pb-4 pt-5">
        {/* The batch card's badge, labelled BOOK, in the same spot. */}
        <View
          style={{
            position: "absolute",
            zIndex: 20,
            ...CARD_BADGE_POSITION,
          }}
        >
          <CardBadge label="Book" />
        </View>

        <Pressable
          onPress={() => onDetails(quantity)}
          accessibilityRole="button"
          accessibilityLabel={`See details of ${book.title}`}
        >
          <CoverStage book={book} />
        </Pressable>

        <View className="px-1 pt-4">
          <Pressable onPress={() => onDetails(quantity)}>
            <RupeeText
              numberOfLines={2}
              className="font-editorialRegular text-[1.5rem] leading-[30px] text-black/85"
            >
              {book.title}
            </RupeeText>
          </Pressable>

          <RupeeText
            numberOfLines={2}
            className="mt-1 font-saansRegular text-sm leading-5 text-black/50"
          >
            {book.description?.trim() ||
              "A printed book, delivered to your door."}
          </RupeeText>

          <View className="mt-3 flex-row items-center gap-1.5 self-start rounded-full bg-light-primary/[.07] px-2.5 py-1">
            <Ionicons name="car-outline" size={14} color="#5749da" />
            <RupeeText className="font-saansMedium text-[11.5px] text-light-primary">
              {getDeliveryOfferLabel(book)}
            </RupeeText>
          </View>

          <View
            style={{ borderStyle: "dashed" }}
            className="mt-4 flex-row items-center justify-between gap-3 border-t border-black/15 pt-3.5"
          >
            <View className="flex-1">
              <CountingPriceTag
                amount={total}
                countOnMount={false}
                className="font-saansBold text-[1.6rem] text-black/90"
              />
              <RupeeText className="font-saansMedium text-[11px] text-black/40">
                {quantity > 1
                  ? `${formatNpr(book.price)} × ${quantity} copies`
                  : "per copy"}
              </RupeeText>
            </View>

            {book.inStock ? (
              <QuantityStepper value={quantity} onChange={setQuantity} />
            ) : null}
          </View>
        </View>

        <View className="mt-5 flex-row gap-3">
          <View className="flex-1">
            <Button
              title="Details"
              variant="outline"
              onPress={() => onDetails(quantity)}
              className="w-full"
              textClassName="uppercase font-saansBold text-sm"
            />
          </View>
          <View className="flex-1">
            <Button
              title={book.inStock ? "Buy Now" : "Sold out"}
              variant="blockPrimary"
              disabled={!book.inStock}
              onPress={() => onBuy(quantity)}
              className={`w-full ${book.inStock ? "" : "opacity-40"}`}
              textClassName="uppercase font-saansBold text-sm"
            />
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

/** The cover standing on a soft stage, with a floor shadow, floating gently. */
export function CoverStage({
  book,
  height = 210,
}: {
  book: PublicOfferBook;
  height?: number;
}) {
  const float = useSharedValue(0);

  useEffect(() => {
    float.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
    );
  }, [float]);

  const coverStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { translateY: -6 * float.value },
      { rotateY: "-14deg" },
    ],
  }));

  const shadowStyle = useAnimatedStyle(() => ({
    opacity: 0.14 - 0.06 * float.value,
    transform: [{ scaleX: 1 - 0.12 * float.value }],
  }));

  const coverHeight = height * 0.76;
  const coverWidth = coverHeight * 0.75;

  return (
    <View
      style={{ height }}
      className="w-full items-center justify-center overflow-hidden rounded-xl bg-[#f1f1fa]"
    >
      {/* Soft glows */}
      <View
        style={{
          position: "absolute",
          right: -50,
          top: -50,
          width: 170,
          height: 170,
          borderRadius: 85,
          backgroundColor: "rgba(87,73,218,0.10)",
        }}
      />
      <View
        style={{
          position: "absolute",
          left: -40,
          bottom: -60,
          width: 150,
          height: 150,
          borderRadius: 75,
          backgroundColor: "rgba(87,73,218,0.06)",
        }}
      />

      {/* Floor shadow */}
      <Animated.View
        style={[
          {
            position: "absolute",
            bottom: height * 0.06,
            width: coverWidth * 0.8,
            height: 8,
            borderRadius: 999,
            backgroundColor: "#1e1b4b",
          },
          shadowStyle,
        ]}
      />

      <Animated.View
        style={[
          {
            width: coverWidth,
            height: coverHeight,
            borderTopLeftRadius: 3,
            borderBottomLeftRadius: 3,
            borderTopRightRadius: 6,
            borderBottomRightRadius: 6,
            overflow: "hidden",
            backgroundColor: "#e5e5f0",
            shadowColor: "#0f172a",
            shadowOpacity: 0.28,
            shadowRadius: 12,
            shadowOffset: { width: 8, height: 12 },
            elevation: 10,
          },
          coverStyle,
        ]}
      >
        <RemoteImage
          source={{ uri: book.coverImage }}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
          accessibilityLabel={book.title}
        />
        <View
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            width: 6,
            backgroundColor: "rgba(0,0,0,0.22)",
          }}
        />
      </Animated.View>

      <View
        style={{ position: "absolute", top: 10, right: 10 }}
        className={`flex-row items-center gap-1.5 rounded-full border bg-white px-2.5 py-1 ${
          book.inStock ? "border-green-200" : "border-black/10"
        }`}
      >
        <View
          style={{ width: 6, height: 6, borderRadius: 3 }}
          className={book.inStock ? "bg-green-500" : "bg-black/30"}
        />
        <RupeeText
          className={`font-saansBold text-[10px] uppercase ${
            book.inStock ? "text-green-700" : "text-black/45"
          }`}
        >
          {book.inStock ? "In stock" : "Out of stock"}
        </RupeeText>
      </View>
    </View>
  );
}

export function QuantityStepper({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <View className="flex-row items-center gap-2.5 rounded-full border border-black/10 px-1.5 py-1">
      <StepButton
        icon="remove"
        disabled={value <= 1}
        onPress={() => onChange(Math.max(1, value - 1))}
      />
      <RupeeText
        style={{ minWidth: 20, textAlign: "center" }}
        className="font-saansBold text-base text-black/85"
      >
        {String(value)}
      </RupeeText>
      <StepButton
        icon="add"
        disabled={value >= MAX_BOOK_COPIES}
        onPress={() => onChange(Math.min(MAX_BOOK_COPIES, value + 1))}
      />
    </View>
  );
}

function StepButton({
  icon,
  disabled,
  onPress,
}: {
  icon: "add" | "remove";
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={icon === "add" ? "More copies" : "Fewer copies"}
      style={{ width: 30, height: 30, borderRadius: 15 }}
      className={`items-center justify-center bg-light-primary/[.08] active:bg-light-primary/20 ${
        disabled ? "opacity-35" : ""
      }`}
    >
      <Ionicons name={icon} size={16} color="#5749da" />
    </Pressable>
  );
}
