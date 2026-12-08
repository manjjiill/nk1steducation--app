import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { Platform } from "react-native";
import { getLocales } from "expo-localization";
import { useIAP } from "expo-iap";

export const APPLE_IAP_PRODUCT_IDS = [
  "batch.69d3e6c31eda02446b2f8f17",
  "batch.6a6b8a4f5b2c9de2a7922885",
  "batch.6a035a3d8fa8aca78adf4d14",
  "batch.6aabc4c280881e33707acf1d",
  "combo.6a76905d9ed77cb1c5bce035",
] as const;

type IAPHook = ReturnType<typeof useIAP>;

type Purchase = IAPHook["availablePurchases"][number];

type AppleStoreContextValue = {
  enabled: boolean;

  connected: boolean;

  products: IAPHook["products"];

  isFetchingProducts: boolean;

  hasFetchedProducts: boolean;

  productLoadError: string | null;

  refreshProducts: () => Promise<void>;

  requestPurchase: IAPHook["requestPurchase"] | null;

  finishTransaction: IAPHook["finishTransaction"] | null;

  currentPurchase: Purchase | null;

  currentPurchaseError: unknown | null;

  clearPurchaseResult: () => void;
};

const AppleStoreContext = createContext<AppleStoreContextValue | null>(null);

type Props = {
  children: React.ReactNode;
};

export function AppleStoreProvider({ children }: Props) {
  const isNepalRegion = useMemo(() => {
    return getLocales().some(
      (locale) => locale.regionCode?.toUpperCase() === "NP",
    );
  }, []);

  /**
   * KEEP YOUR EXISTING ROUTING:
   *
   * Android       -> local
   * iOS Nepal     -> local
   * iOS elsewhere -> Apple IAP
   */
  const enabled = Platform.OS === "ios" && !isNepalRegion;

  if (!enabled) {
    return (
      <AppleStoreContext.Provider
        value={{
          enabled: false,

          connected: false,

          products: [],

          isFetchingProducts: false,

          hasFetchedProducts: false,

          productLoadError: null,

          refreshProducts: async () => {},

          requestPurchase: null,

          finishTransaction: null,

          currentPurchase: null,

          currentPurchaseError: null,

          clearPurchaseResult: () => {},
        }}
      >
        {children}
      </AppleStoreContext.Provider>
    );
  }

  return <EnabledAppleStoreProvider>{children}</EnabledAppleStoreProvider>;
}

function EnabledAppleStoreProvider({ children }: Props) {
  const [isFetchingProducts, setIsFetchingProducts] = useState(false);

  const [hasFetchedProducts, setHasFetchedProducts] = useState(false);

  const [productLoadError, setProductLoadError] = useState<string | null>(null);

  const [currentPurchase, setCurrentPurchase] = useState<Purchase | null>(null);

  const [currentPurchaseError, setCurrentPurchaseError] = useState<
    unknown | null
  >(null);

  /**
   * THIS is the application's only useIAP().
   */
  const {
    connected,
    products,
    fetchProducts,
    requestPurchase,
    finishTransaction,
  } = useIAP({
    onPurchaseSuccess: (purchase) => {
      console.log("[Apple IAP] Purchase received:", {
        productId: purchase.productId,

        transactionId: purchase.transactionId ?? purchase.id,
      });

      setCurrentPurchaseError(null);

      setCurrentPurchase(purchase);
    },

    onPurchaseError: (error) => {
      console.warn("[Apple IAP] Purchase error:", error);

      setCurrentPurchaseError(error);
    },

    onError: (error) => {
      console.error("[Apple IAP] StoreKit error:", error);
    },
  });

  /**
   * Fetch all real App Store products
   * through a single StoreKit request.
   */
  const refreshProducts = useCallback(async () => {
    if (!connected) {
      console.warn(
        "[Apple IAP] Cannot fetch because StoreKit is disconnected.",
      );

      return;
    }

    try {
      setIsFetchingProducts(true);

      setProductLoadError(null);

      console.log("[Apple IAP] Fetching:", APPLE_IAP_PRODUCT_IDS);

      await fetchProducts({
        skus: [...APPLE_IAP_PRODUCT_IDS],

        type: "in-app",
      });

      setHasFetchedProducts(true);
    } catch (error) {
      console.error("[Apple IAP] Product fetch failed:", error);

      setProductLoadError(
        error instanceof Error
          ? error.message
          : "Unable to load App Store products.",
      );

      setHasFetchedProducts(true);
    } finally {
      setIsFetchingProducts(false);
    }
  }, [connected, fetchProducts]);

  /**
   * Fetch catalog once when StoreKit connects.
   */
  useEffect(() => {
    if (!connected) {
      return;
    }

    if (hasFetchedProducts) {
      return;
    }

    void refreshProducts();
  }, [connected, hasFetchedProducts, refreshProducts]);

  useEffect(() => {
    if (!hasFetchedProducts) {
      return;
    }

    console.log("[Apple IAP] Catalog response:", {
      requested: APPLE_IAP_PRODUCT_IDS,

      returned: products.map((product) => ({
        id: product.id,

        displayPrice: product.displayPrice,
      })),
    });
  }, [products, hasFetchedProducts]);

  const clearPurchaseResult = useCallback(() => {
    setCurrentPurchase(null);

    setCurrentPurchaseError(null);
  }, []);

  const value = useMemo<AppleStoreContextValue>(
    () => ({
      enabled: true,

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
    }),
    [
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
    ],
  );

  return (
    <AppleStoreContext.Provider value={value}>
      {children}
    </AppleStoreContext.Provider>
  );
}

export function useAppleStore() {
  const context = useContext(AppleStoreContext);

  if (!context) {
    throw new Error("useAppleStore must be used inside AppleStoreProvider.");
  }

  return context;
}
