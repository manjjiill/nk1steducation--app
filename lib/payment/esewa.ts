import AsyncStorage from "@react-native-async-storage/async-storage";
import { Linking } from "react-native";

import { apiFetch } from "../api/client";
import type { BookDelivery } from "../api/book/book.type";
import type { ProductType } from "../api/purchase/purchase.type";

/*
 * Direct eSewa payment ("Intent" flow, see backend docs/esewa-integration.md):
 *
 * 1. The backend books the payment and returns a deeplink.
 * 2. The deeplink opens the eSewa app, where the student pays with their MPIN.
 * 3. eSewa returns the student to nkeducation://payment/esewa, handled by
 *    app/payment/esewa.tsx, which confirms the payment with the backend.
 *
 * If the student comes back by switching apps instead, the checkout screen
 * sees the pending payment stored here and runs the same confirmation.
 */

/** Selection code for direct eSewa in the payment method list. */
export const ESEWA_INSTRUMENT_CODE = "ESEWA_DIRECT";

export const ESEWA_RETURN_PATH = "/payment/esewa";

const PENDING_KEY = "esewa:pendingPayment";

export type EsewaConfig = {
  enabled: boolean;
  flows: { EPAY: boolean; INTENT: boolean };
  environment: "test" | "production";
  discountAmount: number;
};

type EsewaIntentPaymentData = {
  provider: "ESEWA";
  flow: "INTENT";
  merchantTxnId: string;
  amount: number;
  esewaDiscount: number;
  bookingId: string;
  deeplink: string;
};

/** eSewa's web checkout: a signed form the app posts inside a WebView. */
export type EsewaEpayPaymentData = {
  provider: "ESEWA";
  flow: "EPAY";
  merchantTxnId: string;
  amount: number;
  esewaDiscount: number;
  formUrl: string;
  formMethod: "POST";
  formFields: Record<string, string>;
};

type CreateEsewaPurchaseResponse = {
  status: "success" | "fail";
  message?: string;
  data?: {
    purchase?: { _id: string };
    paymentData?: EsewaIntentPaymentData | EsewaEpayPaymentData;
  };
};

export type PendingEsewaPayment = {
  merchantTxnId: string;
  startedAt: number;
};

export async function getEsewaConfig(): Promise<EsewaConfig> {
  const response = await apiFetch<{ status: string; data: EsewaConfig }>(
    "/v1/purchases/esewa/config",
  );

  return response.data;
}

export async function getPendingEsewaPayment(): Promise<PendingEsewaPayment | null> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_KEY);

    return raw ? (JSON.parse(raw) as PendingEsewaPayment) : null;
  } catch {
    return null;
  }
}

export async function clearPendingEsewaPayment() {
  await AsyncStorage.removeItem(PENDING_KEY).catch(() => {});
}

export type StartEsewaPaymentResult =
  | { kind: "redirected"; merchantTxnId: string }
  /** Web checkout: show `paymentData` in EsewaEpayModal. */
  | { kind: "epay"; paymentData: EsewaEpayPaymentData }
  /** Free product: the backend enrolled the student without payment. */
  | { kind: "enrolled" };

/**
 * Books an eSewa payment for the product.
 *
 * Uses the eSewa app (INTENT) when the backend has it, otherwise eSewa's web
 * checkout (EPAY), whose form the caller shows in EsewaEpayModal. Throws with
 * the backend's message when eSewa is unavailable.
 */
export async function startEsewaPayment(input: {
  productType: ProductType;
  product: string;
  /** A batch bought with its book; needs `delivery`. */
  includeBook?: boolean;
  delivery?: BookDelivery;
  quantity?: number;
}): Promise<StartEsewaPaymentResult> {
  const esewaConfig = await getEsewaConfig().catch(() => null);

  if (esewaConfig && !esewaConfig.flows.INTENT && !esewaConfig.flows.EPAY) {
    throw new Error("eSewa payment is not available right now.");
  }

  // The app flow when it is set up on the backend; the web checkout otherwise.
  const esewaFlow = esewaConfig?.flows.INTENT === false ? "EPAY" : "INTENT";

  const response = await apiFetch<CreateEsewaPurchaseResponse>(
    "/v1/purchases",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...input,
        client: "MOBILE",
        paymentMethod: "ESEWA",
        esewaFlow,
      }),
    },
  );

  if (response.status !== "success" || !response.data?.purchase) {
    throw new Error(response.message || "Unable to start eSewa payment");
  }

  const paymentData = response.data.paymentData;

  if (!paymentData) {
    return { kind: "enrolled" };
  }

  if (paymentData.flow === "EPAY") {
    // Remembered so coming back to the app still confirms it.
    await AsyncStorage.setItem(
      PENDING_KEY,
      JSON.stringify({
        merchantTxnId: paymentData.merchantTxnId,
        startedAt: Date.now(),
      } satisfies PendingEsewaPayment),
    );

    return { kind: "epay", paymentData };
  }

  if (!paymentData.deeplink) {
    throw new Error("eSewa did not return a payment link");
  }

  const pending: PendingEsewaPayment = {
    merchantTxnId: paymentData.merchantTxnId,
    startedAt: Date.now(),
  };

  await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(pending));

  /*
   * The deeplink is an https link: it opens the eSewa app when installed and
   * eSewa's web checkout otherwise.
   */
  try {
    await Linking.openURL(paymentData.deeplink);
  } catch {
    await clearPendingEsewaPayment();

    throw new Error("Could not open eSewa. Please try again.");
  }

  return { kind: "redirected", merchantTxnId: paymentData.merchantTxnId };
}

/** Cancels an unpaid eSewa payment so it can no longer be completed. */
export async function cancelEsewaPayment(merchantTxnId: string) {
  await apiFetch("/v1/purchases/esewa/cancel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ merchantTxnId }),
  });
}
