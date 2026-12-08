import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { router, useLocalSearchParams } from "expo-router";

import { useEffect, useMemo, useRef, useState } from "react";

import Toast from "react-native-toast-message";

import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/Button";
import { H2, P } from "@/components/ui/Typography";

import { showErrorToast } from "@/utils/showErrorToast";

import CheckoutHeader from "../CheckoutHeader";

import { verifyApplePurchase } from "@/lib/api/purchase/applePurchase.api";

import { useAppleStore } from "@/providers/AppleStoreProvider";
import RemoteImage from "../../../components/ui/RemoteImage";

type AppleProductType = "BATCH" | "COMBO";

export default function AppleBatchCheckout() {
  /**
   * ---------------------------------------------------------
   * ROUTE PARAMS
   * ---------------------------------------------------------
   */
  const params = useLocalSearchParams<{
    slug: string;

    /**
     * MongoDB Batch / Combo ID.
     */
    id: string;

    title: string;

    /**
     * Exact App Store Connect product ID.
     *
     * batch.<mongoId>
     * combo.<mongoId>
     */
    productId: string;

    productType?: AppleProductType;

    thumbnail?: string;

    courseName?: string;

    itemCount?: string;
  }>();

  const queryClient = useQueryClient();

  const [isProcessingPurchase, setIsProcessingPurchase] = useState(false);

  /**
   * StoreKit can occasionally deliver
   * the same purchase callback multiple times.
   *
   * Avoid processing the same transaction
   * concurrently.
   */
  const processingTransactionsRef = useRef<Set<string>>(new Set());

  /**
   * ---------------------------------------------------------
   * PRODUCT TYPE
   * ---------------------------------------------------------
   *
   * Older batch routes may not contain
   * productType.
   *
   * Default those to BATCH.
   */
  const productType: AppleProductType =
    params.productType === "COMBO" ? "COMBO" : "BATCH";

  /**
   * ---------------------------------------------------------
   * SHARED APPLE STORE
   * ---------------------------------------------------------
   *
   * AppleStoreProvider owns useIAP().
   *
   * Do NOT create another useIAP()
   * instance on this screen.
   */
  const {
    enabled,

    connected,

    products,

    isFetchingProducts,

    hasFetchedProducts,

    productLoadError,

    refreshProducts,

    requestPurchase,

    finishTransaction,

    currentPurchase,

    currentPurchaseError,

    clearPurchaseResult,
  } = useAppleStore();

  /**
   * ---------------------------------------------------------
   * PRODUCT
   * ---------------------------------------------------------
   *
   * Products were fetched centrally by
   * AppleStoreProvider.
   */
  const product = useMemo(
    () => products.find((item) => item.id === params.productId),
    [products, params.productId],
  );

  /**
   * Real StoreKit loading state.
   */
  const isProductLoading =
    enabled && (!connected || isFetchingProducts || !hasFetchedProducts);

  /**
   * StoreKit finished loading,
   * but this product was not returned.
   *
   * This prevents an infinite loader.
   */
  const isProductUnavailable =
    enabled &&
    connected &&
    hasFetchedProducts &&
    !isFetchingProducts &&
    !product;

  /**
   * ---------------------------------------------------------
   * DEBUG
   * ---------------------------------------------------------
   */
  useEffect(() => {
    console.log("[Apple Checkout]", {
      enabled,

      connected,

      productType,

      mongoId: params.id,

      requestedProductId: params.productId,

      productFound: Boolean(product),

      displayPrice: product?.displayPrice,

      isFetchingProducts,

      hasFetchedProducts,

      productLoadError,

      returnedProducts: products.map((item) => ({
        id: item.id,

        displayPrice: item.displayPrice,
      })),
    });
  }, [
    enabled,
    connected,
    productType,
    params.id,
    params.productId,
    product,
    products,
    isFetchingProducts,
    hasFetchedProducts,
    productLoadError,
  ]);

  /**
   * ---------------------------------------------------------
   * PROCESS SUCCESSFUL STOREKIT PURCHASE
   * ---------------------------------------------------------
   *
   * AppleStoreProvider receives
   * onPurchaseSuccess and places the
   * purchase in currentPurchase.
   *
   * Flow:
   *
   * StoreKit
   * ↓
   * currentPurchase
   * ↓
   * backend verification
   * ↓
   * backend access fulfillment
   * ↓
   * finishTransaction()
   */
  useEffect(() => {
    if (!currentPurchase) {
      return;
    }

    /**
     * Ignore purchases belonging
     * to a different checkout.
     */
    if (currentPurchase.productId !== params.productId) {
      return;
    }

    /**
     * Depending on expo-iap version,
     * StoreKit transaction ID may be
     * exposed through transactionId or id.
     */
    const transactionId = currentPurchase.transactionId ?? currentPurchase.id;

    if (!transactionId) {
      Toast.show({
        type: "error",

        text1: "Purchase verification failed",

        text2: "Apple did not return a transaction ID.",
      });

      clearPurchaseResult();

      setIsProcessingPurchase(false);

      return;
    }

    /**
     * Prevent duplicate concurrent
     * processing.
     */
    if (processingTransactionsRef.current.has(transactionId)) {
      return;
    }

    processingTransactionsRef.current.add(transactionId);

    const processPurchase = async () => {
      setIsProcessingPurchase(true);

      try {
        console.log("[Apple Checkout] Processing transaction:", {
          mongoId: params.id,

          productId: currentPurchase.productId,

          productType,

          transactionId,
        });

        /**
         * ------------------------------------------------
         * XCODE LOCAL STOREKIT
         * ------------------------------------------------
         *
         * When using a local .storekit file,
         * StoreKit can return:
         *
         * transactionId = "0"
         *
         * That transaction does NOT exist on
         * Apple's App Store Server API.
         *
         * Therefore:
         *
         * - development build: finish locally
         * - TestFlight/production: always verify
         *
         * NEVER make the backend accept "0".
         */
        if (__DEV__ && transactionId === "0") {
          console.log("[Apple Checkout] Local StoreKit transaction detected.", {
            productType,
            productId: currentPurchase.productId,
            transactionId,
          });

          if (!finishTransaction) {
            throw new Error("StoreKit finishTransaction is unavailable.");
          }

          /**
           * Complete only the LOCAL StoreKit
           * test transaction.
           *
           * No production database access
           * is granted by this branch.
           */
          await finishTransaction({
            purchase: currentPurchase,

            isConsumable: false,
          });

          processingTransactionsRef.current.delete(transactionId);

          clearPurchaseResult();

          Toast.show({
            type: "success",

            text1: "Local StoreKit test successful",

            text2:
              productType === "COMBO"
                ? "Combo purchase flow completed locally."
                : "Batch purchase flow completed locally.",
          });

          setIsProcessingPurchase(false);

          return;
        }

        /**
         * ------------------------------------------------
         * REAL APPLE SERVER VERIFICATION
         * ------------------------------------------------
         *
         * Request:
         *
         * BATCH:
         *
         * {
         *   productType: "BATCH",
         *   productId: "<batch mongo id>",
         *   transactionId: "<apple transaction>"
         * }
         *
         * COMBO:
         *
         * {
         *   productType: "COMBO",
         *   productId: "<combo mongo id>",
         *   transactionId: "<apple transaction>"
         * }
         */
        const verificationPayload = {
          productType,

          productId: params.id,

          transactionId,
        };

        console.log(
          "[Apple Checkout] Sending verification:",
          verificationPayload,
        );

        await verifyApplePurchase(verificationPayload);

        console.log("[Apple Checkout] Backend verification successful:", {
          productType,

          productId: params.id,

          transactionId,
        });

        /**
         * ------------------------------------------------
         * FINISH STOREKIT
         * ------------------------------------------------
         *
         * IMPORTANT:
         *
         * Only finish after the backend:
         *
         * 1. verified Apple
         * 2. created the Purchase
         * 3. granted access
         */
        if (!finishTransaction) {
          throw new Error("StoreKit finishTransaction is unavailable.");
        }

        await finishTransaction({
          purchase: currentPurchase,

          /**
           * Batch and Combo products
           * are non-consumable.
           */
          isConsumable: false,
        });

        console.log(
          "[Apple Checkout] StoreKit transaction finished:",
          transactionId,
        );

        /**
         * ------------------------------------------------
         * REFRESH APPLICATION DATA
         * ------------------------------------------------
         */
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: ["batches"],
          }),

          queryClient.invalidateQueries({
            queryKey: ["userBatches"],
          }),

          queryClient.invalidateQueries({
            queryKey: ["batches", "purchased", "me"],
          }),

          queryClient.invalidateQueries({
            queryKey: ["purchases"],
          }),

          queryClient.invalidateQueries({
            queryKey: ["currentUser"],
          }),

          /**
           * Useful after a combo purchase.
           *
           * If this query does not exist,
           * React Query simply ignores it.
           */
          queryClient.invalidateQueries({
            queryKey: ["comboOffers"],
          }),
        ]);

        /**
         * Transaction is fully handled.
         */
        processingTransactionsRef.current.delete(transactionId);

        clearPurchaseResult();

        Toast.show({
          type: "success",

          text1: "Purchase successful",

          text2:
            productType === "COMBO"
              ? "Your combo batches have been added to your account."
              : "The batch has been added to your account.",
        });

        /**
         * Both batch and combo purchases
         * eventually grant batch access.
         */
        router.replace("/profile/batches" as any);
      } catch (error) {
        /**
         * Allow StoreKit to retry/redeliver
         * the transaction if verification
         * failed.
         *
         * DO NOT finishTransaction here.
         */
        processingTransactionsRef.current.delete(transactionId);

        console.error("[Apple Checkout] Purchase verification failed:", error);

        showErrorToast(error, "Purchase verification failed");
      } finally {
        setIsProcessingPurchase(false);
      }
    };

    void processPurchase();
  }, [
    currentPurchase,
    params.productId,
    params.id,
    productType,
    finishTransaction,
    clearPurchaseResult,
    queryClient,
  ]);

  /**
   * ---------------------------------------------------------
   * STOREKIT PURCHASE ERROR
   * ---------------------------------------------------------
   */
  useEffect(() => {
    if (!currentPurchaseError) {
      return;
    }

    setIsProcessingPurchase(false);

    const errorMessage =
      currentPurchaseError instanceof Error
        ? currentPurchaseError.message
        : String(currentPurchaseError);

    /**
     * User cancellation is normal.
     */
    if (errorMessage.toLowerCase().includes("cancel")) {
      clearPurchaseResult();

      return;
    }

    console.warn("[Apple Checkout] Purchase error:", currentPurchaseError);

    showErrorToast(currentPurchaseError, "Purchase failed");

    clearPurchaseResult();
  }, [currentPurchaseError, clearPurchaseResult]);

  /**
   * ---------------------------------------------------------
   * START PURCHASE
   * ---------------------------------------------------------
   */
  const handlePurchase = async () => {
    /**
     * Provider disabled.
     */
    if (!enabled) {
      Toast.show({
        type: "error",

        text1: "App Store unavailable",

        text2: "Apple purchases are not available for this device.",
      });

      return;
    }

    /**
     * StoreKit connection unavailable.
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
     * Route configuration error.
     */
    if (!params.id || !params.productId) {
      Toast.show({
        type: "error",

        text1: "Invalid product",

        text2: "This purchase is not configured correctly.",
      });

      return;
    }

    /**
     * Product catalog completed but
     * the requested product is missing.
     */
    if (!product) {
      Toast.show({
        type: "info",

        text1: "App Store product unavailable",

        text2: "Trying to load the product again.",
      });

      void refreshProducts();

      return;
    }

    /**
     * Purchase function unavailable.
     */
    if (!requestPurchase) {
      Toast.show({
        type: "error",

        text1: "App Store unavailable",

        text2: "Unable to start the purchase.",
      });

      return;
    }

    /**
     * Stop accidental double taps.
     */
    if (isProcessingPurchase) {
      return;
    }

    try {
      setIsProcessingPurchase(true);

      /**
       * IMPORTANT:
       *
       * Do NOT call clearPurchaseResult()
       * here.
       *
       * There could be an unfinished StoreKit
       * transaction waiting to be processed.
       */

      console.log("[Apple Checkout] Starting purchase:", {
        mongoId: params.id,

        productType,

        productId: product.id,

        displayPrice: product.displayPrice,
      });

      /**
       * Start native Apple purchase flow.
       *
       * Actual purchase success arrives
       * through AppleStoreProvider.
       */
      await requestPurchase({
        request: {
          apple: {
            sku: product.id,

            /**
             * We manually finish ONLY after
             * backend verification succeeds.
             */
            andDangerouslyFinishTransactionAutomatically: false,
          },
        },

        type: "in-app",
      });
    } catch (error) {
      setIsProcessingPurchase(false);

      const message =
        error instanceof Error
          ? error.message.toLowerCase()
          : String(error).toLowerCase();

      /**
       * User cancellation is expected.
       */
      if (message.includes("cancel")) {
        return;
      }

      console.error("[Apple Checkout] Unable to start purchase:", error);

      showErrorToast(error, "Unable to start purchase");
    }
  };

  /**
   * ---------------------------------------------------------
   * RETRY PRODUCT CATALOG
   * ---------------------------------------------------------
   */
  const handleRetryProducts = () => {
    void refreshProducts();
  };

  return (
    <View className="flex-1 bg-white">
      <CheckoutHeader />

      <View className="flex-1 px-5 pt-6">
        {/* THUMBNAIL */}

        {params.thumbnail ? (
          <RemoteImage
            source={{
              uri: params.thumbnail,
            }}
            className="aspect-video w-full rounded-2xl bg-black/5"
            resizeMode="cover"
          />
        ) : null}

        {/* PRODUCT INFORMATION */}

        <View className="mt-6">
          <H2 className="text-[1.8rem] font-editorialLight tracking-tight">
            {params.title}
          </H2>

          {params.courseName ? (
            <P className="mt-2 text-black/60">{params.courseName}</P>
          ) : null}

          {productType === "COMBO" ? (
            <P className="mt-2 text-black/50">
              {params.itemCount
                ? `${params.itemCount} Batch Combo`
                : "Batch Combo"}
            </P>
          ) : null}
        </View>

        {/* PRICE */}

        <View className="mt-8 rounded-2xl bg-gray-50 p-5">
          <P className="text-sm text-black/60">Total</P>

          {product ? (
            /**
             * StoreKit returned the exact
             * localized product price.
             */
            <Text className="mt-1 text-[2.5rem] font-saansBold tracking-tighter text-light-primary">
              {product.displayPrice}
            </Text>
          ) : isProductLoading ? (
            /**
             * Genuine loading state.
             */
            <View className="mt-3 flex-row items-center gap-3">
              <ActivityIndicator />

              <P>Loading App Store price...</P>
            </View>
          ) : (
            /**
             * StoreKit finished fetching,
             * but Apple returned no matching
             * product.
             *
             * Never show an infinite loader.
             */
            <View className="mt-3">
              <P className="!font-saansSemiBold !text-black/70">
                App Store product unavailable
              </P>

              <P className="mt-1 text-sm !text-black/50">
                We couldn't load this product from the App Store.
              </P>

              <Pressable
                className="mt-4 self-start"
                onPress={handleRetryProducts}
              >
                <P className="!font-saansBold !text-light-primary">Retry</P>
              </Pressable>
            </View>
          )}

          <P className="mt-3 text-sm text-black/50">
            Price and currency are provided by the App Store.
          </P>

          {productLoadError ? (
            <P className="mt-2 text-xs !text-red-500">
              Unable to load App Store information.
            </P>
          ) : null}
        </View>

        {/* PURCHASE BUTTON */}

        <View className="mt-auto pb-10">
          {isProductUnavailable ? (
            <Button
              title="Retry App Store"
              variant="blockPrimary"
              disabled={isFetchingProducts}
              onPress={handleRetryProducts}
              className="w-full"
            />
          ) : (
            <Button
              title={
                isProcessingPurchase
                  ? "Processing..."
                  : product
                    ? `Buy ${product.displayPrice}`
                    : "Loading App Store..."
              }
              variant="blockPrimary"
              disabled={
                !enabled ||
                !connected ||
                !product ||
                isProductLoading ||
                isProcessingPurchase
              }
              onPress={handlePurchase}
              className="w-full"
            />
          )}
        </View>
      </View>
    </View>
  );
}
