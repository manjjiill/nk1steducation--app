import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getLocales } from "expo-localization";
import { useRouter } from "expo-router";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { H2, P } from "@/components/ui/Typography";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { FallbackImage } from "@/components/ui/FallbackImage";
import { useScrollSafePress } from "@/hooks/useScrollSafePress";
import { useComboOffers } from "@/lib/api/comboOffer/comboOffer.hook";
import type {
  ComboOffer,
  ComboSelectableItem,
} from "@/lib/api/comboOffer/comboOffer.type";
import {
  hasSeenHomeSection,
  subscribeHomeSections,
} from "@/lib/home/sectionVisibility";
import { useAppleStore } from "@/providers/AppleStoreProvider";

/** Offers shown on the home screen; the rest are one tap away. */
const MAX_HOME_OFFERS = 2;

/** Batches shown per offer before collapsing into "+N more". */
const MAX_LISTED_ITEMS = 3;

/** Thumbnail column width; the "+" badge is centred on this column. */
const THUMBNAIL_WIDTH = "46%";

/*
 * Same query as the combo offers page, so both screens share one cached
 * response instead of fetching twice.
 */
const COMBO_OFFERS_QUERY = {
  type: "batch",
  status: "active",
  sort: "-createdAt",
} as const;

/*
 * Entrance timeline, in ms. It tells the offer as a sum:
 * batch → "+" → batch → … → the combo price counts up → the button.
 */
/** A beat after the section settles in view, so the start is not missed. */
const START_DELAY_MS = 250;

/** One flicker step; a batch comes on, dips once, and settles: three steps. */
const BLINK_STEP_MS = 140;
const BLINK_MS = BLINK_STEP_MS * 3;

/** Pause after a batch is on, before the next thing happens. */
const BEAT_MS = 160;

const PLUS_MS = 380;
const ITEM_STEP_MS = BLINK_MS + BEAT_MS + PLUS_MS;
const PRICE_COUNT_MS = 1100;
const BUTTON_GAP_MS = 150;

/** A second card starts a little after the first, so they do not compete. */
const CARD_STAGGER_MS = 500;

function formatNpr(price: number) {
  return `रु ${price.toLocaleString("en-IN")}`;
}

/**
 * Which price may be shown. Mirrors ComboOfferCard: NPR prices and discounts
 * are only for local payment (Android, or iOS in Nepal). Elsewhere on iOS the
 * App Store's own localized price is the only one that may appear.
 */
function useComboPricing(offer: ComboOffer) {
  const isNepalRegion = useMemo(
    () =>
      getLocales().some((locale) => locale.regionCode?.toUpperCase() === "NP"),
    [],
  );

  const useLocalPayment = Platform.OS === "android" || isNepalRegion;

  const { products } = useAppleStore();

  if (useLocalPayment) {
    const savings = Math.max(offer.originalPrice - offer.price, 0);

    return {
      /** Set only for NPR, where the number can count up. */
      numericPrice: offer.price > 0 ? offer.price : null,
      priceText: offer.price > 0 ? formatNpr(offer.price) : null,
      originalPrice: savings > 0 ? formatNpr(offer.originalPrice) : null,
      discountPercentage:
        offer.originalPrice > 0
          ? Math.round((savings / offer.originalPrice) * 100)
          : 0,
    };
  }

  const appleProduct = products.find(
    (product) => product.id === `combo.${offer.id}`,
  );

  return {
    numericPrice: null,
    priceText: appleProduct?.displayPrice ?? null,
    originalPrice: null,
    discountPercentage: 0,
  };
}

/** Flickers in, like a sign switching on. */
function useBlinkIn(play: boolean, delay: number, skip: boolean) {
  const opacity = useSharedValue(skip ? 1 : 0);

  useEffect(() => {
    if (skip) {
      opacity.value = 1;
      return;
    }

    if (!play) {
      return;
    }

    opacity.value = withDelay(
      delay,
      withSequence(
        withTiming(1, { duration: BLINK_STEP_MS }),
        withTiming(0.2, { duration: BLINK_STEP_MS }),
        withTiming(1, { duration: BLINK_STEP_MS }),
      ),
    );
  }, [play, delay, skip, opacity]);

  return useAnimatedStyle(() => ({ opacity: opacity.value }));
}

/** Pops in: scales up with a slight overshoot while fading in. */
function usePopIn(play: boolean, delay: number, skip: boolean) {
  const progress = useSharedValue(skip ? 1 : 0);
  const opacity = useSharedValue(skip ? 1 : 0);

  useEffect(() => {
    if (skip) {
      progress.value = 1;
      opacity.value = 1;
      return;
    }

    if (!play) {
      return;
    }

    progress.value = withDelay(
      delay,
      withSpring(1, { damping: 10, stiffness: 160, mass: 0.8 }),
    );

    opacity.value = withDelay(delay, withTiming(1, { duration: 300 }));
  }, [play, delay, skip, progress, opacity]);

  return useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: 0.4 + progress.value * 0.6 }],
  }));
}

/** Counts from 0 to `target` once `play` is set, after `delay`. */
function useCountUp(
  target: number | null,
  play: boolean,
  delay: number,
  skip: boolean,
) {
  const [value, setValue] = useState(skip ? (target ?? 0) : 0);

  useEffect(() => {
    if (target === null) {
      return;
    }

    if (skip) {
      setValue(target);
      return;
    }

    if (!play) {
      return;
    }

    let frame: number | undefined;
    let startedAt: number | null = null;

    const tick = (now: number) => {
      if (startedAt === null) {
        startedAt = now;
      }

      const progress = Math.min((now - startedAt) / PRICE_COUNT_MS, 1);

      // Ease-out: fast at first, settling onto the final price.
      const eased = 1 - Math.pow(1 - progress, 3);

      setValue(Math.round(target * eased));

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    const timer = setTimeout(() => {
      frame = requestAnimationFrame(tick);
    }, delay);

    return () => {
      clearTimeout(timer);

      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }
    };
  }, [target, play, delay, skip]);

  return value;
}

function ComboItemRow({
  item,
  play,
  delay,
  skip,
}: {
  item: ComboSelectableItem;
  play: boolean;
  delay: number;
  skip: boolean;
}) {
  const style = useBlinkIn(play, delay, skip);

  return (
    <Animated.View style={style} className="flex-row items-center gap-x-3.5">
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
    </Animated.View>
  );
}

/** The "+" joining two batches; it straddles both thumbnails. */
function ComboPlus({
  play,
  delay,
  skip,
}: {
  play: boolean;
  delay: number;
  skip: boolean;
}) {
  const style = usePopIn(play, delay, skip);

  return (
    <View
      pointerEvents="none"
      className="z-10 h-3 items-center justify-center"
      style={{ width: THUMBNAIL_WIDTH }}
    >
      <Animated.View
        style={style}
        className="h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-light-primary"
      >
        <Ionicons name="add" size={20} color="#fff" />
      </Animated.View>
    </View>
  );
}

function HomeComboCard({
  offer,
  play,
  startDelay,
  onOpen,
}: {
  offer: ComboOffer;
  play: boolean;
  startDelay: number;
  onOpen: () => void;
}) {
  const reduceMotion = useReducedMotion();

  const items = offer.items ?? [];
  const listedItems = items.slice(0, MAX_LISTED_ITEMS);
  const hiddenItemCount = items.length - listedItems.length;

  const { numericPrice, priceText, originalPrice, discountPercentage } =
    useComboPricing(offer);

  const itemsEndDelay =
    startDelay +
    Math.max(listedItems.length - 1, 0) * ITEM_STEP_MS +
    (listedItems.length > 0 ? BLINK_MS + BEAT_MS : 0);

  const buttonDelay = itemsEndDelay + PRICE_COUNT_MS + BUTTON_GAP_MS;

  const countedPrice = useCountUp(
    numericPrice,
    play,
    itemsEndDelay,
    reduceMotion,
  );

  const priceStyle = usePopIn(play, itemsEndDelay, reduceMotion);
  const buttonStyle = usePopIn(play, buttonDelay, reduceMotion);

  // The card sits in the home scroll view; a drag must not count as a tap.
  const { onTouchStart, onTouchMove, onPress } = useScrollSafePress(onOpen);

  const itemLabel = offer.type === "batch" ? "batches" : "courses";

  const shownPrice =
    numericPrice !== null ? formatNpr(countedPrice) : priceText;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View combo offer: ${offer.title}${
        priceText ? `, ${priceText}` : ""
      }`}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onPress={onPress}
      className="w-full rounded-2xl border border-black/10 bg-white p-5"
      style={({ pressed }) => ({
        opacity: pressed ? 0.96 : 1,
        transform: [{ scale: pressed ? 0.99 : 1 }],
      })}
    >
      <View pointerEvents="none">
        <View className="flex-row items-center justify-between">
          <Text className="font-saansSemiBold text-[.7rem] uppercase tracking-widest text-black/50">
            {items.length} {itemLabel} · 1 bundle
          </Text>

          {discountPercentage > 0 ? (
            <View className="rounded-md bg-light-accent/10 px-2.5 py-1">
              <Text className="font-saansBold text-[.7rem] uppercase tracking-wide text-light-accent">
                Save {discountPercentage}%
              </Text>
            </View>
          ) : null}
        </View>

        <H2 className="mt-3 !text-[1.6rem] !leading-[1.9rem] tracking-tighter !font-editorialRegular !text-black/85">
          {offer.title}
        </H2>

        {offer.description ? (
          <P
            numberOfLines={2}
            className="mt-1.5 !text-[.95rem] leading-6 !text-black/55"
          >
            {offer.description}
          </P>
        ) : null}

        {listedItems.length > 0 ? (
          <View className="mt-5">
            {listedItems.map((item, index) => (
              <React.Fragment key={item.id}>
                {index > 0 ? (
                  <ComboPlus
                    play={play}
                    delay={
                      startDelay +
                      (index - 1) * ITEM_STEP_MS +
                      BLINK_MS +
                      BEAT_MS
                    }
                    skip={reduceMotion}
                  />
                ) : null}

                <ComboItemRow
                  item={item}
                  play={play}
                  delay={startDelay + index * ITEM_STEP_MS}
                  skip={reduceMotion}
                />
              </React.Fragment>
            ))}

            {hiddenItemCount > 0 ? (
              <Text className="mt-3 font-saansMedium text-sm text-black/50">
                +{hiddenItemCount} more {itemLabel}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View className="mt-5 flex-row items-end justify-between border-t border-black/10 pt-4">
          <Animated.View
            style={[priceStyle, { transformOrigin: "left bottom" }]}
            className="flex-1"
          >
            {shownPrice ? (
              <>
                <Text className="font-saansSemiBold text-[.7rem] uppercase tracking-widest text-black/50">
                  Combo price
                </Text>

                <View className="mt-0.5 flex-row flex-wrap items-baseline gap-x-2.5">
                  {/*
                    No tabular figures: they give the comma a full digit's
                    width, which opens a gap inside the number.
                  */}
                  <Text
                    className="font-saansBold text-[1.6rem] text-light-primary"
                    style={{ letterSpacing: -1.2 }}
                  >
                    {shownPrice}
                  </Text>

                  {originalPrice ? (
                    <Text className="font-saansMedium text-sm text-black/40 line-through">
                      {originalPrice}
                    </Text>
                  ) : null}
                </View>
              </>
            ) : null}
          </Animated.View>

          {/* Same shape as "Explore Category" on the category cards. */}
          <Animated.View
            style={buttonStyle}
            className="mb-1 flex-row items-center gap-2"
          >
            <P className="!font-saansSemiBold text-[1.05rem] tracking-tight !text-black/85">
              View Offer
            </P>

            <View className="h-8 w-12 items-center justify-center rounded-full bg-light-primary">
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </View>
          </Animated.View>
        </View>
      </View>
    </Pressable>
  );
}

/** Holds the card's space while offers load, so the page does not jump. */
function HomeComboSkeleton() {
  return (
    <View className="w-full rounded-2xl border border-black/10 bg-white p-5">
      <View className="h-3 w-28 rounded bg-black/5" />
      <View className="mt-4 h-7 w-3/4 rounded bg-black/5" />

      <View className="mt-6 gap-y-3">
        {[0, 1].map((row) => (
          <View key={row} className="flex-row items-center gap-x-3.5">
            <View
              className="aspect-video rounded-xl bg-black/5"
              style={{ width: THUMBNAIL_WIDTH }}
            />
            <View className="h-4 flex-1 rounded bg-black/5" />
          </View>
        ))}
      </View>

      <View className="mt-5 flex-row items-center justify-between border-t border-black/10 pt-4">
        <View className="h-8 w-28 rounded bg-black/5" />
        <View className="h-8 w-32 rounded-full bg-black/5" />
      </View>
    </View>
  );
}

const hasSeenComboSection = () => hasSeenHomeSection("combo");

export default function ComboOffer() {
  const router = useRouter();

  const { comboOffers, isLoadingComboOffers } =
    useComboOffers(COMBO_OFFERS_QUERY);

  /*
   * The entrance plays once, the first time the section is scrolled into
   * view. The home list mounts it earlier than that, off screen.
   */
  const play = useSyncExternalStore(
    subscribeHomeSections,
    hasSeenComboSection,
    hasSeenComboSection,
  );

  const openComboOffers = useCallback(() => {
    router.push("/comboOffers" as never);
  }, [router]);

  /*
   * Nothing to sell (or the request failed): leave the section out rather
   * than advertise offers that the next screen cannot show.
   */
  if (!isLoadingComboOffers && comboOffers.length === 0) {
    return null;
  }

  const homeOffers = comboOffers.slice(0, MAX_HOME_OFFERS);
  const remainingOfferCount = comboOffers.length - homeOffers.length;

  return (
    <View className="mb-[3.5rem] w-full">
      {/* Left-aligned, matching the Categories section above. */}
      <View className="mb-4 px-[1.5rem]">
        <SectionHeader title="Combo Offers" showSeeAll={false} />

        <P className="text-lg tracking-tight opacity-60">
          Bundle batches and pay less
        </P>
      </View>

      <View className="px-5">
        {isLoadingComboOffers ? (
          <HomeComboSkeleton />
        ) : (
          <View className="gap-y-4">
            {homeOffers.map((offer, index) => (
              <HomeComboCard
                key={offer.id}
                offer={offer}
                play={play}
                startDelay={START_DELAY_MS + index * CARD_STAGGER_MS}
                onOpen={openComboOffers}
              />
            ))}

            {remainingOfferCount > 0 ? (
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={openComboOffers}
                className="flex-row items-center justify-center gap-x-1.5 py-2 active:opacity-70"
              >
                <Text className="font-saansSemiBold text-sm tracking-tight text-light-primary">
                  See {remainingOfferCount} more combo{" "}
                  {remainingOfferCount === 1 ? "offer" : "offers"}
                </Text>

                <Ionicons name="arrow-forward" size={15} color="#5749da" />
              </Pressable>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
}
