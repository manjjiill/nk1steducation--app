import { GradientRing, SHUTTLE_PRIMARY } from "@/components/ui/GradientBorder";
import { getDeliveryOfferLabel } from "@/lib/api/book/book.type";
import React, { useEffect, useRef, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import RemoteImage from "@/components/ui/RemoteImage";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  FadeInDown,
  FadeOutUp,
  ZoomIn,
  ZoomOut,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PriceTag, RupeeText } from "@/components/ui/Price";

import {
  describeBookExtra,
  formatNpr,
  type PublicOfferBook,
} from "@/lib/api/book/book.type";

export type BuyOption = "bundle" | "batch" | "book";

type Props = {
  visible: boolean;
  onClose: () => void;
  batchTitle: string;
  batchThumbnail?: string;
  batchPrice: number;
  book: PublicOfferBook;
  combinedPrice: number;
  onContinue: (option: BuyOption) => void;
};

const SHEET_OFFSET = 700;

/**
 * Buy Now on a batch that comes with a book: the student picks the batch
 * with the printed book, the batch alone, or just the book, then continues.
 * Mirrors the website's BuyOptionsModal, as a bottom sheet.
 */
export default function BuyOptionsSheet({
  visible,
  onClose,
  batchTitle,
  batchThumbnail,
  batchPrice,
  book,
  combinedPrice,
  onContinue,
}: Props) {
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const [choice, setChoice] = useState<BuyOption>("bundle");

  const translateY = useSharedValue(SHEET_OFFSET);
  const backdrop = useSharedValue(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const bookPrice = Number(book.price ?? 0);
  const price =
    choice === "bundle"
      ? combinedPrice
      : choice === "batch"
        ? batchPrice
        : bookPrice;

  const deliveryFeature = getDeliveryOfferLabel(book);

  useEffect(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }

    if (visible) {
      setChoice("bundle");
      setMounted(true);
      translateY.value = SHEET_OFFSET;
      backdrop.value = withTiming(1, { duration: 220 });
      translateY.value = withSpring(0, {
        damping: 22,
        stiffness: 210,
        mass: 0.9,
      });
      return;
    }

    if (!mounted) return;

    backdrop.value = withTiming(0, { duration: 200 });
    translateY.value = withTiming(SHEET_OFFSET, {
      duration: 240,
      easing: Easing.in(Easing.cubic),
    });
    closeTimer.current = setTimeout(() => setMounted(false), 250);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value,
  }));

  if (!mounted) return null;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end">
        <Animated.View
          style={[
            {
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: "rgba(0,0,0,0.5)",
            },
            backdropStyle,
          ]}
        >
          <Pressable
            className="flex-1"
            accessibilityLabel="Close"
            onPress={onClose}
          />
        </Animated.View>

        <Animated.View
          style={[sheetStyle, { paddingBottom: Math.max(insets.bottom, 18) }]}
          className="rounded-t-[2rem] bg-white px-5 pt-3"
          accessibilityViewIsModal
        >
          <View className="mb-3 items-center">
            <View className="h-1.5 w-12 rounded-full bg-black/10" />
          </View>

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={10}
            className="absolute right-4 top-4 z-10 h-9 w-9 items-center justify-center rounded-full bg-black/[.05] active:bg-light-primary/15"
          >
            <Ionicons name="close" size={19} color="rgba(0,0,0,0.6)" />
          </Pressable>

          <View className="pr-10">
            <RupeeText className="text-[11px] font-saansBold uppercase tracking-tight text-light-primary">
              Choose your plan
            </RupeeText>
            <RupeeText className="mt-1 text-[1.6rem] font-editorialMedium tracking-tighter text-black/90">
              How would you like to join?
            </RupeeText>
            <RupeeText
              numberOfLines={1}
              className="mt-0.5 font-saansMedium text-sm text-black/45"
            >
              {batchTitle}
            </RupeeText>
          </View>

          <View accessibilityRole="radiogroup" className="mt-5 gap-3.5">
            <OptionCard
              index={0}
              selected={choice === "bundle"}
              onSelect={() => setChoice("bundle")}
              badge="Best value"
              visual={
                <View className="flex-row items-center">
                  <Thumb uri={batchThumbnail} small />
                  <View className="mx-1 h-5 w-5 items-center justify-center rounded-full border border-light-primary/20 bg-white">
                    <Ionicons name="add" size={13} color="#5749da" />
                  </View>
                  <Cover uri={book.coverImage} tilt />
                </View>
              }
              title="Batch + Book"
              features={[
                "Full access to this batch",
                `Printed book: ${book.title}`,
                deliveryFeature,
              ]}
              price={combinedPrice}
              highlight={describeBookExtra(batchPrice, combinedPrice)}
            />

            <OptionCard
              index={1}
              selected={choice === "batch"}
              onSelect={() => setChoice("batch")}
              visual={<Thumb uri={batchThumbnail} />}
              title="Batch only"
              features={["Full access to this batch", "Learn online"]}
              price={batchPrice}
            />

            <OptionCard
              index={2}
              selected={choice === "book"}
              onSelect={() => setChoice("book")}
              visual={<Cover uri={book.coverImage} />}
              title="Book only"
              features={[`Printed book: ${book.title}`, deliveryFeature]}
              price={bookPrice}
            />
          </View>

          <Pressable
            onPress={() => onContinue(choice)}
            accessibilityRole="button"
            accessibilityLabel={`Continue, ${formatNpr(price)}`}
            className="mt-5 h-14 flex-row items-center justify-center rounded-full bg-light-primary active:opacity-85"
          >
            <RupeeText className="font-saansBold text-sm text-white">
              CONTINUE
            </RupeeText>
            <RupeeText className="mx-2.5 font-saansBold text-white/60">
              ·
            </RupeeText>
            <View className="flex-row overflow-hidden">
              <Animated.View
                key={price}
                entering={FadeInDown.duration(170)}
                exiting={FadeOutUp.duration(130)}
              >
                <PriceTag
                  amount={price}
                  className="font-saansBold text-sm text-white"
                />
              </Animated.View>
            </View>
            <Ionicons
              name="arrow-forward"
              size={17}
              color="#ffffff"
              style={{ marginLeft: 6 }}
            />
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

function Thumb({ uri, small = false }: { uri?: string; small?: boolean }) {
  return (
    <View
      style={small ? { width: 48, height: 27 } : { width: 82, height: 46 }}
      className="items-center justify-center overflow-hidden rounded-md bg-light-primary"
    >
      {uri ? (
        <RemoteImage
          source={{ uri }}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
        />
      ) : (
        <Ionicons name="school-outline" size={20} color="#ffffff" />
      )}
    </View>
  );
}

function Cover({ uri, tilt = false }: { uri: string; tilt?: boolean }) {
  return (
    <View
      style={{
        width: 40,
        height: 54,
        transform: [{ rotate: tilt ? "-6deg" : "0deg" }],
        shadowColor: "#0f172a",
        shadowOpacity: 0.25,
        shadowRadius: 6,
        shadowOffset: { width: 3, height: 4 },
        elevation: 5,
      }}
      className="overflow-hidden rounded-[3px] bg-black/5"
    >
      <RemoteImage
        source={{ uri }}
        style={{ width: "100%", height: "100%" }}
        resizeMode="cover"
      />
      <View className="absolute bottom-0 left-0 top-0 w-1 bg-black/20" />
    </View>
  );
}

function OptionCard({
  index,
  selected,
  onSelect,
  visual,
  title,
  features,
  price,
  highlight,
  badge,
}: {
  index: number;
  selected: boolean;
  onSelect: () => void;
  visual: React.ReactNode;
  title: string;
  features: string[];
  price: number;
  /** A short green note beside the price, e.g. "Book for just रु 21 more". */
  highlight?: string;
  badge?: string;
}) {
  const scale = useSharedValue(1);
  const ring = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    ring.value = withTiming(selected ? 1 : 0, { duration: 180 });
  }, [ring, selected]);

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.value,
  }));

  return (
    <Animated.View
      entering={FadeInDown.delay(80 + index * 60)
        .springify()
        .damping(18)}
      style={pressStyle}
    >
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={`${title}, ${formatNpr(price)}`}
        onPress={onSelect}
        onPressIn={() => {
          scale.value = withSpring(0.98, { damping: 20, stiffness: 400 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 18, stiffness: 300 });
        }}
        className={`flex-row items-center gap-3.5 rounded-2xl border p-3 ${
          selected
            ? "border-light-primary bg-light-primary/[.05]"
            : "border-black/10 bg-white"
        }`}
      >
        {/* The chosen option gets a flowing "shuttle" border. */}
        <Animated.View
          pointerEvents="none"
          style={[
            { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
            ringStyle,
          ]}
        >
          {selected ? (
            <GradientRing
              colors={SHUTTLE_PRIMARY}
              background="#f7f6fe"
              radius={17}
              width={2}
              inset={-1}
            />
          ) : null}
        </Animated.View>

        {badge ? (
          <View
            style={{ position: "absolute", top: -10, left: 14, zIndex: 20 }}
            className="rounded-full bg-light-primary px-2.5 py-0.5"
          >
            <RupeeText className="font-saansBold text-[10px] uppercase tracking-tight text-white">
              {badge}
            </RupeeText>
          </View>
        ) : null}

        <View
          style={{ width: 112, height: 74 }}
          className={`items-center justify-center rounded-xl ${
            selected ? "bg-light-primary/10" : "bg-black/[.035]"
          }`}
        >
          {visual}
        </View>

        <View className="flex-1">
          <View className="flex-row items-center justify-between gap-2">
            <RupeeText className="font-saansBold text-base tracking-tight text-black/90">
              {title}
            </RupeeText>

            <View
              className={`h-5 w-5 items-center justify-center rounded-full border-2 ${
                selected
                  ? "border-light-primary bg-light-primary"
                  : "border-black/20 bg-white"
              }`}
            >
              {selected ? (
                <Animated.View
                  entering={ZoomIn.duration(160)}
                  exiting={ZoomOut.duration(120)}
                >
                  <Ionicons name="checkmark" size={12} color="#ffffff" />
                </Animated.View>
              ) : null}
            </View>
          </View>

          <View className="mt-1.5 gap-0.5">
            {features.map((feature) => (
              <View key={feature} className="flex-row items-start gap-1.5">
                <Ionicons
                  name="checkmark"
                  size={13}
                  color="#16a34a"
                  style={{ marginTop: 2 }}
                />
                <RupeeText
                  numberOfLines={2}
                  className="flex-1 font-saansMedium text-[12.5px] leading-[18px] text-black/55"
                >
                  {feature}
                </RupeeText>
              </View>
            ))}
          </View>

          <View className="mt-2 flex-row flex-wrap items-center gap-x-2 gap-y-1">
            <PriceTag
              amount={price}
              className="font-saansBold text-lg tracking-tight text-black/90"
            />
            {highlight ? (
              <View className="rounded-full border border-green-200 bg-green-50 px-2 py-0.5">
                <RupeeText className="font-saansBold text-[10.5px] text-green-700">
                  {highlight}
                </RupeeText>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}
