import { apiFetch } from "../client";
import type { BatchTermsStatus, TermsAndConditions } from "./siteContent.type";

type ApiResponse<T> = {
  status: "success" | "fail";
  message?: string;
  data: T;
};

export async function getTermsAndConditions(): Promise<TermsAndConditions> {
  const response = await apiFetch<ApiResponse<{ terms: TermsAndConditions }>>(
    "/v1/site-content/terms-and-conditions",
    { method: "GET", auth: false },
  );

  if (response.status !== "success" || !response.data?.terms) {
    throw new Error(response.message || "Could not load the terms");
  }

  return response.data.terms;
}

/** Accepts a batch id or slug. */
export async function getBatchTermsStatus(
  batchId: string,
): Promise<BatchTermsStatus> {
  const response = await apiFetch<ApiResponse<BatchTermsStatus>>(
    `/v1/batches/${encodeURIComponent(batchId)}/terms-acceptance`,
    { method: "GET" },
  );

  if (response.status !== "success" || !response.data) {
    throw new Error(response.message || "Could not check the batch terms");
  }

  return response.data;
}

export async function acceptBatchTerms(
  batchId: string,
): Promise<BatchTermsStatus> {
  const response = await apiFetch<ApiResponse<BatchTermsStatus>>(
    `/v1/batches/${encodeURIComponent(batchId)}/terms-acceptance`,
    { method: "POST" },
  );

  if (response.status !== "success" || !response.data) {
    throw new Error(response.message || "Could not accept the terms");
  }

  return response.data;
}
