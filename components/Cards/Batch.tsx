import Toast from "react-native-toast-message";
import EnrollmentProfileModal from "../Modals/EnrollmentProfileModal";
import { View, Image, Text, Pressable, Platform } from "react-native";
import { H2, P } from "../ui/Typography";
import { Ionicons } from "@expo/vector-icons";
import { Button } from "../ui/Button";
import { Batch } from "../../lib/api/batch/batch.type";
import { memo, useEffect, useMemo, useState } from "react";
import { FreeEnrollModal } from "../Modals/FreeEnroll";
import { showErrorToast } from "../../utils/showErrorToast";
import { useCreatePurchase } from "../../lib/api/purchase/purchase.hook";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { FallbackImage } from "../ui/FallbackImage";
import { useAuth } from "@/lib/api/auth/auth.hook";
import { useEnrollmentGate } from "@/hooks/useEnrollmentGate";
import { isEnrollmentProfileRequiredError } from "@/utils/isEnrollmentProfileRequiredError";
import { getLocales } from "expo-localization";
import BuyOptionsSheet from "../BookOffer/BuyOptionsSheet";
import { PriceTag, RupeeText } from "../ui/Price";
import { useBatchBookOffer } from "@/hooks/useBatchBookOffer";
import { describeBookExtra } from "@/lib/api/book/book.type";

import { useAppleStore } from "@/providers/AppleStoreProvider";
import { useStartBatchSlug } from "@/lib/home/startBatch";
import StartBatchIntro from "../Batch/StartBatchIntro";
import { useBatchTermsGate } from "@/hooks/useBatchTermsGate";

type AppleProductType = "BATCH" | "COMBO";

function getAppleProductId(productType: AppleProductType, productId: string) {
  const prefix = productType === "BATCH" ? "batch" : "combo";

  return `${prefix}.${productId}`;
}

interface Props {
  batch: Batch;

  course?: {
    name: string;
    slug: string;
  };

  variant?: "default" | "profile";
}

function formatNpr(price: number) {
  return `रु ${price.toLocaleString("en-IN")}`;
}

function BatchCardComponent({ batch, course, variant = "default" }: Props) {
  const queryClient = useQueryClient();

  const { user, isLoadingUser } = useAuth();

  const enrollmentGate = useEnrollmentGate();

  const [isFreeEnrollModalVisible, setIsFreeEnrollModalVisible] =
    useState(false);

  const { createPurchase, isCreatingPurchase } = useCreatePurchase();

  const bookOffer = useBatchBookOffer(batch);

  const isProfile = variant === "profile";

  // The batch the student set to open when the app starts.
  const isStartBatch = useStartBatchSlug(user?._id) === batch.slug && isProfile;

  // Manually added students accept the terms before Explore opens the batch.
  const termsGate = useBatchTermsGate();
  const exploreBatch = (open: () => void) =>
    void termsGate.openExplore({
      batchId: batch._id,
      batchTitle: batch.title,
      open,
    });
  const [startInfoVisible, setStartInfoVisible] = useState(false);

  /**
   * ---------------------------------------------------------
   * REGION
   * ---------------------------------------------------------
   *
   * KEEP CURRENT PAYMENT ROUTING.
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
   * APPLE STORE
   * ---------------------------------------------------------
   *
   * We DO NOT call useIAP() here anymore.
   *
   * Products are loaded once by AppleStoreProvider.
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
   *
   * Uses stable MongoDB _id.
   *
   * Example:
   *
   * batch.69d3e6c31eda02446b2f8f17
   */
  const appleProductId = useMemo(
    () => getAppleProductId("BATCH", batch._id),
    [batch._id],
  );

  /**
   * ---------------------------------------------------------
   * PRICING
   * ---------------------------------------------------------
   */
  const actualPrice = batch.actualPrice ?? 0;

  const offerPrice = batch.offerPrice;

  const hasDiscount =
    typeof offerPrice === "number" &&
    offerPrice > 0 &&
    offerPrice < actualPrice;

  const displayPrice = hasDiscount ? offerPrice : actualPrice;

  const discountPercentage =
    hasDiscount && actualPrice > 0
      ? Math.round(((actualPrice - offerPrice) / actualPrice) * 100)
      : 0;

  const isPurchased = Boolean(batch.isPurchased);

  const isFreeBatch = displayPrice === 0;

  /**
   * ---------------------------------------------------------
   * APPLE PRODUCT
   * ---------------------------------------------------------
   *
   * Find this batch inside the shared StoreKit catalog.
   */
  const appleProduct = useMemo(
    () => products.find((product) => product.id === appleProductId),
    [products, appleProductId],
  );

  /**
   * Real localized StoreKit price.
   *
   * Examples:
   *
   * $9.99
   * £7.99
   * €8.99
   */
  const appleDisplayPrice = appleProduct?.displayPrice;

  /**
   * We distinguish:
   *
   * 1. StoreKit is still loading
   * 2. StoreKit finished but product
   *    was not returned
   *
   * This prevents infinite "Loading..."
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
   * Useful in Xcode / TestFlight Console.
   */
  useEffect(() => {
    if (!useAppleIAP || isProfile || isFreeBatch) {
      return;
    }

    console.log("[Batch IAP]", {
      appleStoreEnabled,

      connected,

      batchId: batch._id,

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
    isProfile,
    isFreeBatch,
    appleStoreEnabled,
    connected,
    batch._id,
    appleProductId,
    appleDisplayPrice,
    isFetchingProducts,
    hasFetchedProducts,
    productLoadError,
    products,
  ]);

  /**
   * ---------------------------------------------------------
   * NAVIGATION
   * ---------------------------------------------------------
   */
  const goToBatchDetails = () => {
    router.push(`/batches/${batch.slug}` as any);
  };

  const goToCourseDetails = () => {
    if (!course?.slug) {
      return;
    }

    router.push(`/courses/${course.slug}` as any);
  };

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

      text2: "Please login before enrolling in a batch.",
    });

    router.push("/(auth)/auth");

    return false;
  };

  /**
   * ---------------------------------------------------------
   * FREE ENROLLMENT
   * ---------------------------------------------------------
   */
  const openFreeEnrollment = () => {
    if (!requireAuthentication()) {
      return;
    }

    enrollmentGate.continueWithEnrollmentCheck(() => {
      setIsFreeEnrollModalVisible(true);
    });
  };

  const handleFreeEnroll = async () => {
    try {
      const response = await createPurchase({
        productType: "BATCH",

        product: batch._id,

        client: "MOBILE",
      });

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["batches"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["userBatches"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["currentUser"],
        }),
      ]);

      setIsFreeEnrollModalVisible(false);

      Toast.show({
        type: "success",

        text1: "Enrolled successfully",

        text2: response.message ?? "This batch has been added to your batches.",
      });

      router.replace("/profile/batches" as any);
    } catch (error) {
      if (isEnrollmentProfileRequiredError(error)) {
        setIsFreeEnrollModalVisible(false);

        enrollmentGate.requireEnrollment(() => {
          setIsFreeEnrollModalVisible(true);
        });

        return;
      }

      showErrorToast(error, "Enrollment failed");
    }
  };

  /**
   * ---------------------------------------------------------
   * LOCAL CHECKOUT
   * ---------------------------------------------------------
   */
  const navigateToLocalCheckout = () => {
    router.push({
      pathname: "/checkout/batch/[slug]",

      params: {
        slug: batch.slug,

        id: batch._id,

        productType: "BATCH",

        title: batch.title,

        actualPrice: String(batch.actualPrice ?? 0),

        offerPrice: String(batch.offerPrice ?? 0),

        thumbnail: batch.thumbnail ?? "",

        courseName: course?.name ?? "",
      },
    });
  };

  /**
   * ---------------------------------------------------------
   * APPLE CHECKOUT
   * ---------------------------------------------------------
   */
  const navigateToAppleCheckout = () => {
    console.log("[Batch IAP] Opening checkout:", {
      batchId: batch._id,

      productId: appleProductId,

      displayPrice: appleDisplayPrice,

      title: batch.title,
    });

    router.push({
      pathname: "/checkout/apple/[slug]" as any,

      params: {
        /**
         * Navigation only.
         */
        slug: batch.slug,

        /**
         * MongoDB ID.
         */
        id: batch._id,

        /**
         * Backend product type.
         */
        productType: "BATCH",

        title: batch.title,

        /**
         * Exact App Store
         * Connect Product ID.
         */
        productId: appleProductId,

        thumbnail: batch.thumbnail ?? "",

        courseName: course?.name ?? "",
      },
    });
  };

  /**
   * ---------------------------------------------------------
   * BUY NOW
   * ---------------------------------------------------------
   */
  const handleBuyNow = () => {
    if (!batch?._id || !batch?.slug) {
      Toast.show({
        type: "error",

        text1: "Invalid batch",
      });

      return;
    }

    if (!requireAuthentication()) {
      return;
    }

    enrollmentGate.continueWithEnrollmentCheck(() => {
      /**
       * Android OR
       * iOS + Nepal.
       */
      if (useLocalPayment) {
        /*
         * A batch with a printed book: choose the batch, the book, or
         * both. Otherwise straight to the batch checkout.
         */
        void bookOffer.openBuyOptions().then((opened) => {
          if (!opened) navigateToLocalCheckout();
        });

        return;
      }

      /**
       * iOS outside Nepal.
       */
      if (useAppleIAP) {
        /**
         * Provider and card region
         * should always agree.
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
         * StoreKit hasn't connected.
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
         * Product wasn't returned
         * by Apple's catalog.
         *
         * Retry rather than entering
         * a broken checkout screen.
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

        navigateToAppleCheckout();

        return;
      }

      Toast.show({
        type: "error",

        text1: "Payment unavailable",

        text2: "Unable to determine a payment method.",
      });
    });
  };

  return (
    <>
      <View className="w-full rounded-2xl bg-light-primary p-[1px]">
        <View className="relative rounded-2xl bg-white px-3 py-5">
          {/* ONLINE BADGE */}

          <View className="absolute -left-[.95rem] -top-[2.25rem] z-20">
            <Image
              source={require("../../assets/icons/online-badge.png")}
              className="h-[5rem] w-[9rem]"
              resizeMode="contain"
            />
          </View>

          {/* THUMBNAIL */}

          <Pressable onPress={goToBatchDetails} className="relative">
            <FallbackImage
              uri={batch.thumbnail}
              containerClassName="w-full h-auto aspect-video overflow-hidden rounded-xl bg-black/5"
              imageClassName="w-full h-full"
              resizeMode="cover"
            />

            {isStartBatch ? (
              <Pressable
                onPress={() => setStartInfoVisible(true)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Opens when the app starts. Tap to learn more"
                className="flex-row items-center gap-1.5 rounded-full bg-white py-1 pl-1 pr-2.5"
                style={{
                  position: "absolute",
                  top: 10,
                  right: 10,
                  borderWidth: 1,
                  borderColor: "rgba(87,73,218,0.25)",
                  shadowColor: "#000",
                  shadowOpacity: 0.25,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 3 },
                  elevation: 5,
                }}
              >
                <View className="h-6 w-6 items-center justify-center rounded-full bg-light-primary">
                  <Ionicons name="flash" size={13} color="#ffffff" />
                </View>
                <Text className="font-saansBold text-[11px] tracking-tight text-light-primary">
                  OPENS ON START
                </Text>
                <Ionicons
                  name="information-circle-outline"
                  size={15}
                  color="#5749da"
                />
              </Pressable>
            ) : null}

            {!isProfile && useLocalPayment && hasDiscount ? (
              <View
                pointerEvents="none"
                className="rounded-md bg-[#DFF1E4] px-2.5 py-1.5"
                style={{
                  position: "absolute",
                  top: 10,
                  right: 10,
                  shadowColor: "#000",
                  shadowOpacity: 0.12,
                  shadowRadius: 4,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 3,
                }}
              >
                <Text className="font-saansBold text-sm tracking-tight text-green-700">
                  {discountPercentage}% OFF
                </Text>
              </View>
            ) : null}
          </Pressable>

          {/* TITLE */}

          <View className="mt-4 w-full">
            <Pressable onPress={goToBatchDetails}>
              <H2
                style={{
                  lineHeight: 30,
                }}
                className="text-[1.5rem] font-editorialRegular tracking-tighter text-black/80"
              >
                {batch.title}
              </H2>
            </Pressable>
          </View>

          {/* INFORMATION */}

          {/*
           * In "Your batches" there is nothing to list here, so the block is
           * left out: the title-to-buttons gap then equals the gap from the
           * buttons to the card's edge.
           */}
          <View
            className={
              isProfile && !course?.name
                ? "hidden"
                : `mt-5 gap-3.5 ${
                    !isFreeBatch ? "border-b border-black/10 pb-6" : ""
                  }`
            }
          >
            {course?.name ? (
              <View className="flex-row items-center gap-4">
                <Ionicons
                  name="people-outline"
                  size={22}
                  color="rgba(0,0,0,0.75)"
                />

                <P className="text-base font-saansMedium text-black/75">
                  For{" "}
                  <P
                    onPress={goToCourseDetails}
                    className="!text-light-primary font-saansSemiBold capitalize underline"
                  >
                    {course.name}
                  </P>
                </P>
              </View>
            ) : null}

            {bookOffer.hasOffer && !isProfile ? (
              <View className="flex-row items-center gap-4">
                <Ionicons
                  name="book-outline"
                  size={22}
                  color="rgba(0,0,0,0.75)"
                />

                <View className="flex-1 flex-row flex-wrap items-center gap-x-2 gap-y-1">
                  <P className="text-base font-saansMedium text-black/75">
                    Printed book available
                  </P>

                  {bookOffer.offer && useLocalPayment && !isPurchased ? (
                    <View className="rounded-full bg-green-50 px-2.5 py-0.5">
                      <RupeeText className="font-saansBold text-[11px] text-green-700">
                        {describeBookExtra(
                          displayPrice,
                          bookOffer.offer.combinedPrice,
                        )}
                      </RupeeText>
                    </View>
                  ) : null}
                </View>
              </View>
            ) : null}
          </View>

          {/* PRICE */}

          {!isProfile && !isFreeBatch ? (
            <View className="pt-4">
              {useLocalPayment ? (
                <View className="flex-row flex-wrap items-baseline gap-x-3">
                  <PriceTag
                    amount={displayPrice}
                    className="text-[2rem] font-saansBold tracking-tighter text-light-primary"
                  />

                  {hasDiscount ? (
                    <PriceTag
                      amount={actualPrice}
                      strikethrough
                      className="text-base font-saansMedium tracking-tighter text-black/50"
                    />
                  ) : null}
                </View>
              ) : (
                <>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    className="text-[2rem] font-saansBold tracking-tighter text-light-primary"
                  >
                    {applePriceText}
                  </Text>

                  <Text className="mt-1 text-[10px] font-saansMedium uppercase tracking-tight text-black/65">
                    {isAppleProductUnavailable
                      ? "Tap Buy Now to retry"
                      : "App Store Price"}
                  </Text>
                </>
              )}
            </View>
          ) : null}

          {/* BUTTONS */}

          {/* mt-4 where the title sits right above: its line box adds the rest. */}
          <View
            className={`flex-row gap-3 ${
              isProfile && !course?.name ? "mt-4" : "mt-5"
            }`}
          >
            <View className="flex-1">
              <Button
                title="Details"
                variant="outline"
                onPress={goToBatchDetails}
                className="w-full"
                textClassName="uppercase font-saansBold text-sm"
              />
            </View>

            <View className="flex-1">
              {isProfile ? (
                <Button
                  variant="blockPrimary"
                  title="Explore"
                  loading={termsGate.checking}
                  onPress={() =>
                    exploreBatch(() =>
                      router.push({
                        pathname: "/batches/details/[slug]",

                        params: {
                          slug: batch.slug,

                          from: "/profile/batches",
                        },
                      }),
                    )
                  }
                  className="w-full"
                  textClassName="uppercase font-saansBold text-sm"
                />
              ) : isPurchased ? (
                <Button
                  variant="blockPrimary"
                  title="Explore"
                  loading={termsGate.checking}
                  onPress={() =>
                    exploreBatch(() =>
                      router.push(`/batches/details/${batch.slug}` as any),
                    )
                  }
                  className="w-full"
                  textClassName="uppercase font-saansBold text-sm"
                />
              ) : isFreeBatch ? (
                <Button
                  variant="blockPrimary"
                  title={isCreatingPurchase ? "Enrolling..." : "Free Enroll"}
                  disabled={isCreatingPurchase || isLoadingUser}
                  onPress={openFreeEnrollment}
                  className="w-full"
                  textClassName="uppercase font-saansBold text-sm"
                />
              ) : (
                <Button
                  variant="blockPrimary"
                  title={
                    (useAppleIAP && isFetchingProducts) ||
                    bookOffer.isResolvingOffer
                      ? "Loading..."
                      : "Buy Now"
                  }
                  disabled={isLoadingUser || bookOffer.isResolvingOffer}
                  onPress={handleBuyNow}
                  className="w-full"
                  textClassName="uppercase font-saansBold text-sm"
                />
              )}
            </View>
          </View>
        </View>
      </View>

      <FreeEnrollModal
        visible={isFreeEnrollModalVisible}
        batchTitle={batch.title}
        isLoading={isCreatingPurchase}
        onClose={() => setIsFreeEnrollModalVisible(false)}
        onConfirm={handleFreeEnroll}
      />

      <EnrollmentProfileModal
        visible={enrollmentGate.enrollmentModalVisible}
        onClose={enrollmentGate.closeEnrollmentModal}
        onCompleted={enrollmentGate.completeEnrollment}
      />

      {bookOffer.sheetOffer ? (
        <BuyOptionsSheet
          visible={bookOffer.isBuyOptionsVisible}
          onClose={bookOffer.closeBuyOptions}
          batchTitle={batch.title}
          batchThumbnail={batch.thumbnail}
          batchPrice={displayPrice}
          book={bookOffer.sheetOffer.book}
          combinedPrice={bookOffer.sheetOffer.combinedPrice}
          onContinue={(option) => {
            bookOffer.closeBuyOptions();

            if (option === "batch") navigateToLocalCheckout();
            else bookOffer.goToBookCheckout(option);
          }}
        />
      ) : null}

      {isStartBatch ? (
        <StartBatchIntro
          visible={startInfoVisible}
          variant="info"
          batchTitle={batch.title}
          onClose={() => setStartInfoVisible(false)}
          onOpenExplore={() => {
            setStartInfoVisible(false);
            exploreBatch(() =>
              router.push(`/batches/details/${batch.slug}` as any),
            );
          }}
        />
      ) : null}

      {termsGate.termsModal}
    </>
  );
}

/*
 * Memoized because this is a large card rendered in long lists. Lists pass a
 * freshly built `course` object on every render, so it is compared by value;
 * `batch` comes from the query cache and keeps its identity until it changes.
 */
export const BatchCard = memo(
  BatchCardComponent,
  (previous, next) =>
    previous.batch === next.batch &&
    previous.variant === next.variant &&
    previous.course?.name === next.course?.name &&
    previous.course?.slug === next.course?.slug,
);
