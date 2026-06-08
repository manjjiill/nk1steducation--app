import { apiFetch } from "../client";
import type {
  Batch,
  BatchContent,
  BatchContentResponse,
  BatchContentTab,
  BatchesResponse,
  BatchResponse,
  PurchasedBatchesResponse,
} from "./batch.type";

export async function getBatches(query = ""): Promise<Batch[]> {
  try {
    const response = await apiFetch<BatchesResponse>(`/v1/batches${query}`, {
      method: "GET",
      optionalAuth: true,
    });

    if (response.status !== "success") {
      return [];
    }

    return response.data?.batches ?? [];
  } catch (error) {
    return [];
  }
}

export async function getPublicBatch(
  batchIdOrSlug: string,
): Promise<Batch | null> {
  try {
    if (!batchIdOrSlug) {
      console.log("Missing batchIdOrSlug");
      return null;
    }

    const safeBatchIdOrSlug = encodeURIComponent(batchIdOrSlug);

    const url = `/v1/batches/${safeBatchIdOrSlug}?view=public`;

    const response = await apiFetch<BatchResponse>(url, {
      method: "GET",
      optionalAuth: true,
    });

    if (response.status !== "success") {
      return null;
    }

    return response.data?.batch ?? null;
  } catch (error) {
    return null;
  }
}

export async function getMyPurchasedBatches(): Promise<Batch[]> {
  try {
    const response = await apiFetch<PurchasedBatchesResponse>(
      "/v1/users/me/purchased-batches",
      {
        method: "GET",
      },
    );

    if (response.status !== "success") {
      return [];
    }

    return response.data?.batches ?? [];
  } catch (error) {
    console.log("GET MY PURCHASED BATCHES ERROR:", error);
    return [];
  }
}

export async function getBatchContent(
  batchSlug: string,
  tab?: BatchContentTab,
): Promise<BatchContent | null> {
  try {
    if (!batchSlug) {
      return null;
    }

    const query = tab ? `?tab=${tab}` : "";

    const response = await apiFetch<BatchContentResponse>(
      `/v1/batch-content/${batchSlug}${query}`,
      {
        method: "GET",
        auth: true,
      },
    );

    if (!response.success) {
      return null;
    }

    return response.data ?? null;
  } catch (error) {
    console.log("GET BATCH CONTENT ERROR:", error);
    return null;
  }
}
