import React, { useEffect, useMemo } from "react";
import { Platform, Pressable, Text, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { getLocales } from "expo-localization";
import Toast from "react-native-toast-message";
import { router } from "expo-router";

import { H2, P } from "@/components/ui/Typography";

import type { ComboOffer } from "@/lib/api/comboOffer/comboOffer.type";

import ComboItemList from "./ComboItemList";

import { useEnrollmentGate } from "@/hooks/useEnrollmentGate";

import { useAuth } from "@/lib/api/auth/auth.hook";

import { useAppleStore } from "@/providers/AppleStoreProvider";

type ComboOfferCardProps = {
  offer: ComboOffer;
};

type AppleProductType = "BATCH" | "COMBO";

/**
 * ---------------------------------------------------------
 * FORMATTING
 * ---------------------------------------------------------
 */

function formatNpr(price: number) {
  return `रु ${price.toLocaleString("en-IN")}`;
}

/**
 * ---------------------------------------------------------
 * APPLE PRODUCT ID
 * ---------------------------------------------------------
 *
 * Stable because it uses
 * the MongoDB document ID.
 *
 * BATCH:
 * batch.69d3e6c31eda02446b2f8f17
 *
 * COMBO:
 * combo.6a76905d9ed77cb1c5bce035
 */

function getAppleProductId(productType: AppleProductType, productId: string) {
  const prefix = productType === "BATCH" ? "batch" : "combo";

  return `${prefix}.${productId}`;
}

export default function ComboOfferCard({ offer }: ComboOfferCardProps) {
  const items = offer.items ?? [];

  const { user, isLoadingUser } = useAuth();

  const enrollmentGate = useEnrollmentGate();

  /**
   * ---------------------------------------------------------
   * REGION / PAYMENT ROUTING
   * ---------------------------------------------------------
   *
   * KEEP YOUR EXISTING LOGIC.
   *
   * Android
   * -> local payment
   *
   * iOS + Nepal
   * -> local payment
   *
   * iOS + outside Nepal
   * -> Apple IAP
   */

  const isNepalRegion = useMemo(() => {
    return getLocales().some(
      (locale) => locale.regionCode?.toUpperCase() === "NP",
    );
  }, []);

  const useAppleIAP = Platform.OS === "ios" && !isNepalRegion;

  const useLocalPayment =
    Platform.OS === "android" || (Platform.OS === "ios" && isNepalRegion);

  /**
   * ---------------------------------------------------------
   * SHARED APPLE STORE
   * ---------------------------------------------------------
   *
   * IMPORTANT:
   *
   * We DO NOT call useIAP()
   * inside this component anymore.
   *
   * AppleStoreProvider owns the
   * StoreKit connection and loads
   * all products once.
   */

  const {
    enabled: appleStoreEnabled,

    connected,

    products,

    isFetchingProducts,

    hasFetchedProducts,

    productLoadError,

    refreshProducts,
  } = useAppleStore();

  /**
   * ---------------------------------------------------------
   * APPLE PRODUCT ID
   * ---------------------------------------------------------
   */

  const appleProductId = useMemo(
    () => getAppleProductId("COMBO", offer.id),
    [offer.id],
  );

  /**
   * ---------------------------------------------------------
   * FIND STOREKIT PRODUCT
   * ---------------------------------------------------------
   */

  const appleProduct = useMemo(
    () => products.find((product) => product.id === appleProductId),
    [products, appleProductId],
  );

  /**
   * Actual localized
   * App Store price.
   *
   * Examples:
   *
   * $7.99
   * £6.99
   * €7.99
   */

  const appleDisplayPrice = appleProduct?.displayPrice;

  /**
   * ---------------------------------------------------------
   * APPLE PRICE STATE
   * ---------------------------------------------------------
   *
   * We must distinguish:
   *
   * 1. Still loading.
   *
   * 2. Loading completed,
   *    but Apple did not
   *    return the SKU.
   *
   * This prevents the
   * infinite "Loading..."
   * problem Apple reported.
   */

  const isApplePriceLoading =
    useAppleIAP && (isFetchingProducts || !hasFetchedProducts);

  const isAppleProductUnavailable =
    useAppleIAP && hasFetchedProducts && !isFetchingProducts && !appleProduct;

  const applePriceText =
    appleDisplayPrice ?? (isApplePriceLoading ? "Loading..." : "Unavailable");

  /**
   * ---------------------------------------------------------
   * DEBUGGING
   * ---------------------------------------------------------
   *
   * Useful when checking
   * Console.app / TestFlight.
   */

  useEffect(() => {
    if (!useAppleIAP) {
      return;
    }

    console.log("[Combo IAP]", {
      appleStoreEnabled,

      connected,

      comboId: offer.id,

      requestedProductId: appleProductId,

      appleDisplayPrice,

      isFetchingProducts,

      hasFetchedProducts,

      productLoadError,

      availableProducts: products.map((product) => ({
        id: product.id,

        displayPrice: product.displayPrice,
      })),
    });
  }, [
    useAppleIAP,
    appleStoreEnabled,
    connected,
    offer.id,
    appleProductId,
    appleDisplayPrice,
    isFetchingProducts,
    hasFetchedProducts,
    productLoadError,
    products,
  ]);

  /**
   * ---------------------------------------------------------
   * LOCAL PRICING
   * ---------------------------------------------------------
   */

  const savings = Math.max(offer.originalPrice - offer.price, 0);

  const canPurchase =
    offer.type === "batch" && items.length >= 2 && offer.price > 0;

  /**
   * ---------------------------------------------------------
   * AUTH
   * ---------------------------------------------------------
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
   * ---------------------------------------------------------
   * LOCAL CHECKOUT
   * ---------------------------------------------------------
   */

  const navigateToLocalCheckout = () => {
    router.push({
      pathname: "/checkout/combo/[slug]",

      params: {
        /**
         * Current combo route
         * uses ID as slug.
         */
        slug: offer.id,

        /**
         * MongoDB ID.
         */
        id: offer.id,

        productType: "COMBO",

        title: offer.title,

        price: String(offer.price),

        originalPrice: String(offer.originalPrice),

        itemCount: String(items.length),
      },
    });
  };

  /**
   * ---------------------------------------------------------
   * APPLE CHECKOUT
   * ---------------------------------------------------------
   */

  const navigateToAppleCheckout = () => {
    console.log("[Combo IAP] Opening checkout:", {
      comboId: offer.id,

      productId: appleProductId,

      displayPrice: appleDisplayPrice,

      title: offer.title,
    });

    router.push({
      pathname: "/checkout/apple/[slug]" as any,

      params: {
        /**
         * Navigation identifier.
         */
        slug: offer.id,

        /**
         * MongoDB product ID.
         */
        id: offer.id,

        /**
         * Backend product type.
         */
        productType: "COMBO",

        title: offer.title,

        /**
         * Exact App Store
         * Connect Product ID.
         */
        productId: appleProductId,

        itemCount: String(items.length),
      },
    });
  };

  /**
   * ---------------------------------------------------------
   * PURCHASE
   * ---------------------------------------------------------
   */

  const handlePurchase = () => {
    /**
     * Validate combo.
     */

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

    if (offer.price <= 0) {
      Toast.show({
        type: "error",

        text1: "Invalid combo price",
      });

      return;
    }

    /**
     * User must login.
     */

    if (!requireAuthentication()) {
      return;
    }

    enrollmentGate.continueWithEnrollmentCheck(() => {
      /**
       * ---------------------------------------------
       * Android OR Nepal iOS
       * ---------------------------------------------
       */

      if (useLocalPayment) {
        navigateToLocalCheckout();

        return;
      }

      /**
       * ---------------------------------------------
       * iOS outside Nepal
       * ---------------------------------------------
       */

      if (useAppleIAP) {
        /**
         * Provider should be
         * enabled for this route.
         */

        if (!appleStoreEnabled) {
          Toast.show({
            type: "error",

            text1: "App Store unavailable",

            text2: "Apple purchases are currently unavailable.",
          });

          return;
        }

        /**
         * StoreKit connection
         * not ready.
         */

        if (!connected) {
          Toast.show({
            type: "error",

            text1: "App Store unavailable",

            text2: "Unable to connect to the App Store. Please try again.",
          });

          return;
        }

        /**
         * Product was not
         * returned by Apple.
         *
         * Do NOT navigate to
         * broken checkout.
         *
         * Trigger one retry.
         */

        if (!appleProduct) {
          Toast.show({
            type: "info",

            text1: "App Store price unavailable",

            text2: "Trying to load the product again.",
          });

          void refreshProducts();

          return;
        }

        /**
         * Everything is ready.
         */

        navigateToAppleCheckout();

        return;
      }

      /**
       * Fallback.
       */

      Toast.show({
        type: "error",

        text1: "Payment unavailable",

        text2: "Unable to determine a payment method.",
      });
    });
  };

  /**
   * ---------------------------------------------------------
   * BUTTON STATE
   * ---------------------------------------------------------
   */

  const purchaseButtonDisabled =
    !canPurchase || isLoadingUser || (useAppleIAP && isApplePriceLoading);

  const purchaseButtonTitle =
    useAppleIAP && isApplePriceLoading
      ? "Loading App Store..."
      : offer.type === "batch"
        ? "Purchase Batch Combo"
        : "Coming Soon";

  return (
    <View className="relative overflow-hidden rounded-[28px] border border-light-primary/10 bg-white">
      {/* Decorative background */}

      <View className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-light-primary/5" />

      <View className="absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-light-secondary/10" />

      <View className="relative z-10 p-5">
        {/* HEADER */}

        <View>
          <H2 className="text-[1.35rem] leading-[1.65rem] tracking-tighter !font-editorialRegular !text-light-primary">
            {offer.title}
          </H2>
        </View>

        {/* ITEMS */}

        <View className="mt-7">
          <ComboItemList items={items} />
        </View>

        {/* FOOTER */}

        <View className="mt-7 border-t border-black/10 border-dashed pt-5">
          <View className="flex-row items-end justify-between gap-3">
            <View className="flex-1">
              <Text className="font-saansSemiBold text-[.7rem] uppercase tracking-widest text-black/50">
                Combo price
              </Text>

              {/**
               * -----------------------------------------
               * LOCAL PAYMENT
               * -----------------------------------------
               */}

              {useLocalPayment ? (
                <View className="mt-0.5 flex-row flex-wrap items-baseline gap-x-2.5">
                  {/*
                    No tabular figures: they give the comma a full digit's
                    width, which opens a gap inside the number.
                  */}
                  <Text
                    className="font-saansBold text-[1.75rem] text-light-primary"
                    style={{ letterSpacing: -1.2 }}
                  >
                    {formatNpr(offer.price)}
                  </Text>

                  {offer.originalPrice > offer.price ? (
                    <Text className="font-saansMedium text-sm text-black/40 line-through">
                      {formatNpr(offer.originalPrice)}
                    </Text>
                  ) : null}
                </View>
              ) : (
                /**
                 * ---------------------------------------
                 * APPLE PAYMENT
                 * ---------------------------------------
                 *
                 * StoreKit localized
                 * price is the source
                 * of truth.
                 */
                <View className="mt-0.5">
                  <Text
                    className="font-saansBold text-[1.75rem] text-light-primary"
                    style={{ letterSpacing: -1.2 }}
                  >
                    {applePriceText}
                  </Text>

                  <Text className="mt-0.5 text-[10px] font-saansMedium uppercase tracking-tight text-black/50">
                    {isAppleProductUnavailable
                      ? "Tap purchase to retry"
                      : "App Store Price"}
                  </Text>
                </View>
              )}
            </View>

            {/**
             * Monetary savings only
             * apply to local/NPR
             * checkout.
             */}

            {useLocalPayment && savings > 0 ? (
              <View className="mb-1.5 rounded-full bg-green-100 px-3 py-1.5">
                <Text className="font-saansSemiBold text-xs text-green-700">
                  Save {formatNpr(savings)}
                </Text>
              </View>
            ) : null}
          </View>

          {/* PURCHASE BUTTON */}

          <Pressable
            disabled={purchaseButtonDisabled}
            onPress={handlePurchase}
            className={`mt-5 w-full items-center justify-center rounded-xl py-3 ${
              !purchaseButtonDisabled ? "bg-light-primary" : "bg-black/10"
            }`}
          >
            <P
              className={`!text-[.85rem] !font-saansBold uppercase tracking-wide ${
                !purchaseButtonDisabled ? "!text-white" : "!text-black/40"
              }`}
            >
              {purchaseButtonTitle}
            </P>
          </Pressable>

          {/**
           * Optional visible error.
           *
           * We intentionally don't
           * show raw StoreKit error
           * strings to users.
           */}

          {useAppleIAP && productLoadError ? (
            <Pressable
              className="mt-3 items-center"
              onPress={() => {
                void refreshProducts();
              }}
            >
              <P className="!text-sm !font-saansSemiBold !text-light-primary">
                Retry App Store
              </P>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}
