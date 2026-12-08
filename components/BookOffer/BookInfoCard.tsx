import { getDeliveryOfferLabel } from "@/lib/api/book/book.type";
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeInDown,
  LinearTransition,
} from "react-native-reanimated";

import RemoteImage from "@/components/ui/RemoteImage";
import { GradientRing, SHUTTLE_PRIMARY } from "@/components/ui/GradientBorder";
import { PriceTag, RupeeText } from "@/components/ui/Price";
import {
  describeBookExtra,
  formatNpr,
  type PublicBookOffer,
} from "@/lib/api/book/book.type";

type Props = {
  offer: PublicBookOffer;
  batchPrice: number;
  /** Prices are hidden where the App Store sets the batch price. */
  showPrices?: boolean;
  /** The student has the batch: only the book is left to buy. */
  isOwned?: boolean;
  /** Buy the batch together with the book. */
  onBuyBundle?: () => void;
  /** Buy the book on its own. */
  onOrderBook?: () => void;
};

/**
 * The printed book that comes with a batch, on the batch detail page.
 *
 * It says what the book is and offers the ways to get it as rows that go
 * straight to that checkout, each with its price: with the batch (the
 * better deal, highlighted) or on its own. A student who already has the
 * batch sees just the book.
 */
export default function BookInfoCard({
  offer,
  batchPrice,
  showPrices = true,
  isOwned = false,
  onBuyBundle,
  onOrderBook,
}: Props) {
  const { book, combinedPrice } = offer;
  const [expanded, setExpanded] = useState(false);

  const description = book.description?.trim() ?? "";
  const isLong = description.length > 140;
  const canBuy = showPrices && book.inStock;

  return (
    <Animated.View
      entering={FadeInDown.duration(380)}
      layout={LinearTransition.duration(220)}
      className="overflow-hidden rounded-3xl border border-black/[.06] bg-white"
    >
      {/* The book */}
      <View className="flex-row gap-4 bg-light-primary/[.06] p-4">
        <View
          style={{
            width: 84,
            height: 112,
            transform: [{ rotate: "-4deg" }],
            shadowColor: "#0f172a",
            shadowOpacity: 0.28,
            shadowRadius: 10,
            shadowOffset: { width: 4, height: 8 },
            elevation: 8,
          }}
          className="overflow-hidden rounded-[5px] bg-black/5"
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
            }}
            className="bg-black/20"
          />
        </View>

        <View className="flex-1 justify-center">
          <RupeeText className="font-saansBold text-[11px] text-light-primary">
            PRINTED BOOK
          </RupeeText>
          <RupeeText className="mt-1 font-editorialMedium text-xl leading-6 tracking-tight text-black/90">
            {book.title}
          </RupeeText>

          <View className="mt-2 flex-row flex-wrap items-center gap-x-3 gap-y-1">
            {book.inStock ? (
              <View className="flex-row items-center gap-1.5">
                <View
                  style={{ width: 6, height: 6, borderRadius: 3 }}
                  className="bg-green-500"
                />
                <RupeeText className="font-saansSemiBold text-xs text-green-700">
                  In stock
                </RupeeText>
              </View>
            ) : (
              <View className="rounded-full bg-red-50 px-2.5 py-0.5">
                <RupeeText className="font-saansBold text-[11px] text-red-600">
                  Out of stock
                </RupeeText>
              </View>
            )}
          </View>

          <View className="mt-1.5 flex-row items-center gap-1.5">
            <Ionicons name="car-outline" size={14} color="rgba(0,0,0,0.45)" />
            <RupeeText
              numberOfLines={2}
              className="flex-1 font-saansMedium text-xs text-black/50"
            >
              {getDeliveryOfferLabel(book)}
            </RupeeText>
          </View>
        </View>
      </View>

      <View className="px-4 pb-4 pt-3.5">
        {description ? (
          <View className="mb-4">
            <RupeeText
              numberOfLines={expanded ? undefined : 3}
              className="font-saansRegular text-[15px] leading-[22px] text-black/65"
            >
              {description}
            </RupeeText>
            {isLong ? (
              <Pressable
                onPress={() => setExpanded((value) => !value)}
                hitSlop={8}
                className="mt-1 self-start"
              >
                <RupeeText className="font-saansSemiBold text-sm text-light-primary">
                  {expanded ? "Show less" : "Read more"}
                </RupeeText>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {!book.inStock ? (
          <RupeeText className="rounded-2xl bg-black/[.04] px-4 py-3 text-center font-saansMedium text-sm text-black/55">
            This book is out of stock right now. Check back soon.
          </RupeeText>
        ) : canBuy ? (
          <>
            <RupeeText className="mb-2.5 font-saansBold text-[11px] text-black/45">
              {isOwned ? "YOU HAVE THIS BATCH" : "HOW TO GET IT"}
            </RupeeText>

            <View className="gap-2.5">
              {!isOwned && onBuyBundle ? (
                <ChoiceRow
                  highlighted
                  badge="BEST VALUE"
                  title="Batch + Book"
                  note={describeBookExtra(batchPrice, combinedPrice)}
                  amount={combinedPrice}
                  onPress={onBuyBundle}
                />
              ) : null}

              {onOrderBook ? (
                <ChoiceRow
                  title={isOwned ? "Order the book" : "Book only"}
                  note={
                    isOwned
                      ? "Delivered to your door"
                      : "Without joining the batch"
                  }
                  amount={book.price}
                  onPress={onOrderBook}
                />
              ) : null}
            </View>
          </>
        ) : null}
      </View>
    </Animated.View>
  );
}

/** One way to buy: what you get, what it costs, and a tap to check out. */
function ChoiceRow({
  title,
  note,
  amount,
  onPress,
  highlighted = false,
  badge,
}: {
  title: string;
  note: string;
  amount: number;
  onPress: () => void;
  /** The better deal: a flowing border and a filled arrow. */
  highlighted?: boolean;
  badge?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${formatNpr(amount)}. ${note}`}
      style={{ borderRadius: 18 }}
      className={`flex-row items-center gap-3 px-4 py-3.5 active:opacity-80 ${
        highlighted ? "" : "border border-black/10 bg-white"
      }`}
    >
      {highlighted ? (
        <GradientRing
          colors={SHUTTLE_PRIMARY}
          background="#f7f6fe"
          radius={18}
          width={2}
        />
      ) : null}

      <View className="flex-1">
        <View className="flex-row flex-wrap items-center gap-2">
          <RupeeText className="font-saansBold text-[15px] text-black/90">
            {title}
          </RupeeText>
          {badge ? (
            <View className="rounded-full bg-light-primary px-2 py-0.5">
              <RupeeText className="font-saansBold text-[9.5px] text-white">
                {badge}
              </RupeeText>
            </View>
          ) : null}
        </View>
        <RupeeText
          className={`mt-0.5 font-saansMedium text-[13px] ${
            highlighted ? "text-green-700" : "text-black/50"
          }`}
        >
          {note}
        </RupeeText>
      </View>

      <PriceTag
        amount={amount}
        className={`font-saansBold text-lg ${
          highlighted ? "text-light-primary" : "text-black/85"
        }`}
      />

      <View
        style={{ width: 30, height: 30, borderRadius: 15 }}
        className={`items-center justify-center ${
          highlighted ? "bg-light-primary" : "bg-black/[.05]"
        }`}
      >
        <Ionicons
          name="arrow-forward"
          size={15}
          color={highlighted ? "#ffffff" : "rgba(0,0,0,0.55)"}
        />
      </View>
    </Pressable>
  );
}
