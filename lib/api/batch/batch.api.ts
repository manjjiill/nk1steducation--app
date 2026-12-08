import { apiFetch, isNotFoundError, isUnauthorizedError } from "../client";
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
  if (!batchIdOrSlug) {
    return null;
  }

  const safeBatchIdOrSlug = encodeURIComponent(batchIdOrSlug);

  // The course and its category name the batch on its detail page.
  const url = `/v1/batches/${safeBatchIdOrSlug}?view=public&populate=course.category`;

  try {
    const response = await apiFetch<BatchResponse>(url, {
      method: "GET",
      optionalAuth: true,
    });

    if (response.status !== "success") {
      throw new Error("Unable to load this batch");
    }

    return response.data?.batch ?? null;
  } catch (error) {
    // Only a real 404 means the batch is gone. A failed request must not be
    // cached as "no batch": that showed a purchased batch as unavailable.
    if (isNotFoundError(error)) {
      return null;
    }

    throw error;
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
      throw new Error("Unable to load your batches");
    }

    return response.data?.batches ?? [];
  } catch (error) {
    // Not signed in: there are no purchased batches to show.
    if (isUnauthorizedError(error)) {
      return [];
    }

    // Anything else is a failed request, not an empty list.
    throw error;
  }
}

export async function getBatchContent(
  batchIdOrSlug: string,
  tab?: BatchContentTab,
): Promise<BatchContent> {
  const normalizedBatchIdentifier = batchIdOrSlug.trim();

  if (!normalizedBatchIdentifier) {
    throw new Error("A batch is required to load its content");
  }

  /*
   * Older navigation paths (notably the exam/discussion paths) can return to
   * batch details with the MongoDB ID in the dynamic `slug` segment. The
   * public batch endpoint accepts either value, but batch-content accepts only
   * the real slug. Resolve legacy/deep-link IDs here as a final safety net.
   */
  const isBatchId = /^[a-f\d]{24}$/i.test(normalizedBatchIdentifier);
  const resolvedBatch = isBatchId
    ? await getPublicBatch(normalizedBatchIdentifier)
    : null;
  const batchSlug = isBatchId
    ? resolvedBatch?.slug?.trim()
    : normalizedBatchIdentifier;

  if (!batchSlug) {
    throw new Error("Batch not found");
  }

  const query = tab ? `?tab=${tab}` : "";
  const safeBatchSlug = encodeURIComponent(batchSlug);

  const response = await apiFetch<BatchContentResponse>(
    `/v1/batch-content/${safeBatchSlug}${query}`,
    {
      method: "GET",
      auth: true,
    },
  );

  const requestSucceeded =
    response.success === true || response.status === "success";

  if (!requestSucceeded) {
    throw new Error(response.message || "Failed to load batch content");
  }

  if (!response.data || typeof response.data !== "object") {
    throw new Error("The batch content response is incomplete");
  }

  return response.data;
}
