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

/**
 * eSewa paid on eSewa's website, shown inside the app, for students who do
 * not have the eSewa app.
 */
export const ESEWA_WEB_INSTRUMENT_CODE = "ESEWA_WEB";

export function isEsewaInstrument(code: string | null | undefined) {
  return code === ESEWA_INSTRUMENT_CODE || code === ESEWA_WEB_INSTRUMENT_CODE;
}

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

type EsewaPurchaseInput = {
  productType: ProductType;
  product: string;
  /** A batch bought with its book; needs `delivery`. */
  includeBook?: boolean;
  delivery?: BookDelivery;
  quantity?: number;
};

async function bookEsewaPayment(
  input: EsewaPurchaseInput,
  esewaFlow: "INTENT" | "EPAY",
) {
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

  return response.data.paymentData ?? null;
}

async function rememberPending(merchantTxnId: string) {
  await AsyncStorage.setItem(
    PENDING_KEY,
    JSON.stringify({
      merchantTxnId,
      startedAt: Date.now(),
    } satisfies PendingEsewaPayment),
  );
}

/** eSewa's web checkout, shown inside the app like the NPS gateway. */
async function startEsewaWebPayment(
  input: EsewaPurchaseInput,
): Promise<StartEsewaPaymentResult> {
  const paymentData = await bookEsewaPayment(input, "EPAY");

  if (!paymentData) return { kind: "enrolled" };

  if (paymentData.flow !== "EPAY") {
    throw new Error("eSewa did not return a web checkout");
  }

  // Remembered so coming back to the app still confirms it.
  await rememberPending(paymentData.merchantTxnId);

  return { kind: "epay", paymentData };
}

/**
 * Books an eSewa payment for the product.
 *
 * Opens the eSewa app (INTENT) by default. Uses eSewa's web checkout (EPAY),
 * which the caller shows inside the app in EsewaEpayModal, when:
 * - the student chose to pay on the eSewa website (`preferWeb`),
 * - the backend has the app flow switched off, or
 * - the app flow could not be started, e.g. the eSewa app is not installed,
 *   so the student can still pay instead of seeing an error.
 */
export async function startEsewaPayment(
  input: EsewaPurchaseInput & { preferWeb?: boolean },
): Promise<StartEsewaPaymentResult> {
  const { preferWeb, ...purchase } = input;

  const esewaConfig = await getEsewaConfig().catch(() => null);

  const intentOn = esewaConfig?.flows.INTENT !== false;
  // Unknown config: try it anyway, the backend refuses it if it is off.
  const webOn = esewaConfig?.flows.EPAY !== false;

  if (!intentOn && !webOn) {
    throw new Error("eSewa payment is not available right now.");
  }

  if (preferWeb && webOn) return startEsewaWebPayment(purchase);
  if (!intentOn) return startEsewaWebPayment(purchase);

  let intentTxnId: string | null = null;

  try {
    const paymentData = await bookEsewaPayment(purchase, "INTENT");

    if (!paymentData) return { kind: "enrolled" };

    // The backend may answer with the web checkout itself.
    if (paymentData.flow === "EPAY") {
      await rememberPending(paymentData.merchantTxnId);
      return { kind: "epay", paymentData };
    }

    if (!paymentData.deeplink) {
      throw new Error("eSewa did not return a payment link");
    }

    intentTxnId = paymentData.merchantTxnId;
    await rememberPending(paymentData.merchantTxnId);

    /*
     * The deeplink is an https link: it opens the eSewa app when installed and
     * eSewa's web page otherwise.
     */
    await Linking.openURL(paymentData.deeplink);

    return { kind: "redirected", merchantTxnId: paymentData.merchantTxnId };
  } catch (intentError) {
    await clearPendingEsewaPayment();

    // The unused app payment must not stay payable next to the new one.
    if (intentTxnId) {
      await cancelEsewaPayment(intentTxnId).catch(() => {});
    }

    if (!webOn) {
      throw intentError instanceof Error
        ? intentError
        : new Error("Could not open eSewa. Please try again.");
    }

    console.warn("eSewa app payment failed; using the web checkout", intentError);

    return startEsewaWebPayment(purchase);
  }
}

/** Cancels an unpaid eSewa payment so it can no longer be completed. */
export async function cancelEsewaPayment(merchantTxnId: string) {
  await apiFetch("/v1/purchases/esewa/cancel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ merchantTxnId }),
  });
}
