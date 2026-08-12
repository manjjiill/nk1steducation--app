import { apiFetch } from "../client";

import type {
  CheckPurchaseStatusResponse,
  CheckPurchaseStatusResult,
  CreatePurchaseInput,
  CreatePurchaseResult,
  GroupedInstrument,
  InstrumentsResponse,
  PurchaseResponse,
} from "./purchase.type";

export async function createPurchase(
  input: CreatePurchaseInput,
): Promise<CreatePurchaseResult> {
  const response = await apiFetch<PurchaseResponse>("/v1/purchases", {
    method: "POST",

    body: JSON.stringify(input),

    headers: {
      "Content-Type": "application/json",
    },
  });

  const purchase = response.data?.purchase;

  if (response.status !== "success" || !purchase) {
    throw new Error(response.message || "Failed to create purchase");
  }

  return {
    purchase,
    paymentData: response.data?.paymentData,
    message: response.message,
  };
}

export async function getPaymentInstruments(): Promise<GroupedInstrument[]> {
  const response = await apiFetch<InstrumentsResponse>(
    "/v1/purchases/instruments",
    {
      method: "GET",
    },
  );

  if (response.status !== "success") {
    throw new Error(response.message || "Failed to load payment methods");
  }

  const instruments = response.data?.instruments;

  if (!instruments) {
    return [];
  }

  if (Array.isArray(instruments)) {
    return instruments;
  }

  return Object.entries(instruments).map(([bankType, bankInstruments]) => ({
    bankType,
    instruments: bankInstruments,
  }));
}

export async function checkPurchaseStatus(
  merchantTxnId: string,
): Promise<CheckPurchaseStatusResult> {
  const response = await apiFetch<CheckPurchaseStatusResponse>(
    "/v1/purchases/check-status",
    {
      method: "POST",

      body: JSON.stringify({
        merchantTxnId,
      }),

      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  if (response.status !== "success" || !response.data) {
    throw new Error(response.message || "Failed to check payment status");
  }

  return response.data;
}
