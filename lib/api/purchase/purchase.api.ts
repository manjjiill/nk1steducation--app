import { apiFetch } from "../client";
import { CreatePurchaseInput, PurchaseResponse } from "./purchase.type";

export async function createPurchase(
  input: CreatePurchaseInput,
): Promise<PurchaseResponse> {
  const response = await apiFetch<PurchaseResponse>("/v1/purchases", {
    method: "POST",
    body: JSON.stringify(input),
  });

  if (response.status !== "success") {
    throw new Error(response.message || "Failed to create purchase");
  }

  return response;
}
