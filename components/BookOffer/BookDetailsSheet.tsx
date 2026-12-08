import { getDeliveryOfferLabel } from "@/lib/api/book/book.type";
import React, { useCallback, useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { CountingPriceTag, RupeeText } from "@/components/ui/Price";
import { CoverStage, QuantityStepper } from "@/components/Cards/BookStoreCard";
import { formatNpr, type PublicOfferBook } from "@/lib/api/book/book.type";

type Props = {
  book: PublicOfferBook;
  initialQuantity: number;
  onClose: () => void;
  onBuy: (quantity: number) => void;
};

/** How far down a drag must go (or how fast) to close the sheet. */
const CLOSE_DISTANCE = 110;
const CLOSE_VELOCITY = 900;

/**
 * A store book's details as a bottom sheet. It sizes to the screen, closes
 * by dragging the top part (handle and cover) down, by the close button, the
 * backdrop or Android's back button. The total counts to its new amount as
 * the copies change.
 */
export default function BookDetailsSheet({
  book,
  initialQuantity,
  onClose,
  onBuy,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const [quantity, setQuantity] = useState(initialQuantity);
  const description = book.description?.trim();

  // Sizes follow the screen, so small phones keep the price and button.
  const maxSheetHeight = windowHeight * 0.92 - insets.top;
  const stageHeight = Math.round(
    Math.min(260, Math.max(170, windowHeight * 0.26)),
  );

  const translateY = useSharedValue(windowHeight);
  const backdrop = useSharedValue(0);

  useEffect(() => {
    backdrop.value = withTiming(1, { duration: 220 });
    translateY.value = withSpring(0, {
      damping: 22,
      stiffness: 210,
      mass: 0.9,
    });
  }, [backdrop, translateY]);

  const close = useCallback(() => {
    backdrop.value = withTiming(0, { duration: 200 });
    translateY.value = withTiming(
      windowHeight,
      { duration: 240, easing: Easing.in(Easing.cubic) },
      (finished) => {
        if (finished) scheduleOnRN(onClose);
      },
    );
  }, [backdrop, onClose, translateY, windowHeight]);

  const drag = Gesture.Pan()
    .activeOffsetY(6)
    .failOffsetX([-24, 24])
    .onUpdate((event) => {
      translateY.value = Math.max(0, event.translationY);
      backdrop.value = Math.max(0, 1 - event.translationY / 500);
    })
    .onEnd((event) => {
      if (
        event.translationY > CLOSE_DISTANCE ||
        event.velocityY > CLOSE_VELOCITY
      ) {
        backdrop.value = withTiming(0, { duration: 180 });
        translateY.value = withTiming(
          windowHeight,
          { duration: 220 },
          (finished) => {
            if (finished) scheduleOnRN(onClose);
          },
        );
        return;
      }

      backdrop.value = withTiming(1, { duration: 160 });
      translateY.value = withSpring(0, { damping: 20, stiffness: 260 });
    });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value,
  }));

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={close}
    >
      <GestureHandlerRootView style={{ flex: 1, justifyContent: "flex-end" }}>
        <Animated.View
          style={[
            {
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: "rgba(0,0,0,0.45)",
            },
            backdropStyle,
          ]}
        >
          <Pressable
            style={{ flex: 1 }}
            accessibilityLabel="Close"
            onPress={close}
          />
        </Animated.View>

        <Animated.View
          style={[{ maxHeight: maxSheetHeight }, sheetStyle]}
          className="overflow-hidden rounded-t-[1.75rem] bg-white"
          accessibilityViewIsModal
        >
          {/* Drag this part down to close. */}
          <GestureDetector gesture={drag}>
            <View className="px-5">
              <View className="h-11 flex-row items-center justify-center">
                <View className="h-1.5 w-11 rounded-full bg-black/10" />

                <Pressable
                  onPress={close}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  style={{ position: "absolute", right: -4 }}
                  className="p-1 active:opacity-50"
                >
                  <Ionicons name="close" size={22} color="rgba(0,0,0,0.45)" />
                </Pressable>
              </View>

              <CoverStage book={book} height={stageHeight} />
            </View>
          </GestureDetector>

          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 18,
              paddingBottom: 16,
            }}
            showsVerticalScrollIndicator={false}
          >
            <RupeeText className="font-saansBold text-[11px] uppercase text-light-primary">
              Printed book
            </RupeeText>
            <RupeeText className="mt-1 font-editorialMedium text-[1.7rem] leading-[32px] tracking-tight text-black/90">
              {book.title}
            </RupeeText>

            <RupeeText className="mt-2.5 font-saansRegular text-[15px] leading-[23px] text-black/60">
              {description || "A printed book, delivered to your door."}
            </RupeeText>

            <View className="mt-4 gap-2.5 rounded-2xl bg-light-primary/[.05] p-4">
              <Fact
                icon="car-outline"
                text={
                  getDeliveryOfferLabel(book)
                }
              />
              <Fact
                icon="location-outline"
                text="Pin your exact spot on a map at checkout"
              />
              <Fact
                icon="layers-outline"
                text="Order up to 10 copies at once"
              />
            </View>
          </ScrollView>

          <View
            className="border-t border-black/5 bg-white px-5 pt-3.5"
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          >
            <View className="mb-3.5 flex-row items-center gap-4">
              <View className="flex-1">
                <CountingPriceTag
                  amount={book.price * quantity}
                  className="font-saansBold text-2xl text-black/90"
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

            <Button
              title={book.inStock ? "Buy Now" : "Sold out"}
              variant="blockPrimary"
              radius="full"
              disabled={!book.inStock}
              onPress={() => onBuy(quantity)}
              className={`w-full ${book.inStock ? "" : "opacity-40"}`}
              textClassName="uppercase !font-saansBold text-sm"
            />
          </View>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

function Fact({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  return (
    <View className="flex-row items-start gap-2.5">
      <Ionicons
        name={icon}
        size={17}
        color="#5749da"
        style={{ marginTop: 1 }}
      />
      <RupeeText className="flex-1 font-saansMedium text-sm leading-5 text-black/70">
        {text}
      </RupeeText>
    </View>
  );
}
