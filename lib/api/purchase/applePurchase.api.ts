import { apiFetch } from "../client";

export type ApplePurchaseProductType = "BATCH" | "COMBO";

export type VerifyApplePurchaseInput = {
  productType: ApplePurchaseProductType;
  productId: string;
  transactionId: string;
};

export type VerifyApplePurchaseResponse = {
  status: "success";

  message?: string;

  data?: {
    alreadyProcessed: boolean;

    environment: "PRODUCTION" | "SANDBOX";

    transactionId: string;

    productId: string;

    purchase?: unknown;
  };
};

export async function verifyApplePurchase(input: VerifyApplePurchaseInput) {
  return apiFetch<VerifyApplePurchaseResponse>(
    "/v2/mobile-purchases/apple/verify",
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(input),
    },
  );
}

/**
 * Keep temporarily if old parts
 * of the app still use this.
 */
export async function verifyAppleBatchPurchase(input: {
  batchId: string;
  transactionId: string;
}) {
  return verifyApplePurchase({
    productType: "BATCH",

    productId: input.batchId,

    transactionId: input.transactionId,
  });
}
