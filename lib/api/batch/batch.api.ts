import { apiFetch } from "../client";
import type {
  Batch,
  BatchContent,
  BatchContentResponse,
  BatchContentTab,
  BatchesPageResult,
  BatchesResponse,
  BatchResponse,
  GetBatchesPageParams,
  PurchasedBatchesResponse,
} from "./batch.type";

export async function getBatchesPage({
  page,
  limit,
  search = "",
  fields,
}: GetBatchesPageParams): Promise<BatchesPageResult> {
  const searchParams = new URLSearchParams();

  searchParams.set("page", String(page));
  searchParams.set("limit", String(limit));

  if (search.trim()) {
    searchParams.set("search", search.trim());
  }

  if (fields) {
    searchParams.set("fields", fields);
  }

  const response = await apiFetch<BatchesResponse>(
    `/v1/batches?${searchParams.toString()}`,
    {
      method: "GET",
      optionalAuth: true,
    },
  );

  if (response.status !== "success") {
    throw new Error(response.message || "Failed to load batches");
  }

  const batches = response.data?.batches ?? [];

  return {
    batches,

    total: response.dataCount ?? response.data?.total ?? batches.length,

    page,
    limit,
  };
}
export async function getPublicBatch(
  batchIdOrSlug: string,
): Promise<Batch | null> {
  try {
    if (!batchIdOrSlug) {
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
    return [];
  }
}

export async function getBatchContent(
  batchSlug: string,
  tab?: BatchContentTab,
): Promise<BatchContent | null> {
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
}
