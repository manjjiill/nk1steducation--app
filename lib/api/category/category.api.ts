import {
  ApiError,
  apiFetch,
  isNotFoundError,
  isUnauthorizedError,
} from "../client";
import type {
  CategoriesResponse,
  Category,
  PurchasedCategoryBatchesResponse,
  SingleCategoryData,
  SingleCategoryResponse,
} from "./category.type";

export async function getCategories(): Promise<Category[]> {
  const response = await apiFetch<CategoriesResponse>("/v1/categories", {
    method: "GET",
    auth: false,
  });

  if (response.status !== "success") {
    throw new Error("Unable to load categories");
  }

  return response.data?.categories ?? [];
}

export async function getSingleCategoryPublic(
  categoryIdOrSlug: string,
): Promise<SingleCategoryData | null> {
  try {
    const response = await apiFetch<SingleCategoryResponse>(
      `/v1/categories/${categoryIdOrSlug}?view=public`,
      {
        method: "GET",
        auth: false,
      },
    );

    if (response.status !== "success") {
      throw new Error("Unable to load this category");
    }

    return response.data;
  } catch (error) {
    // A failed request is not "no such category"; see course.api.ts.
    if (isNotFoundError(error)) {
      return null;
    }

    throw error;
  }
}

export async function getPurchasedCategoryBatches(
  batchIds: string[],
): Promise<string[]> {
  if (!batchIds.length) return [];

  try {
    const response = await apiFetch<PurchasedCategoryBatchesResponse>(
      "/v1/categories/purchased-batches",
      {
        method: "POST",
        auth: true,
        body: JSON.stringify({ batchIds }),
      },
    );

    if (response.status !== "success") {
      throw new Error("Unable to check your purchased batches");
    }

    return response.data?.purchasedBatchIds ?? [];
  } catch (error) {
    // Not signed in, or the server refused the request: nothing to mark.
    if (
      isUnauthorizedError(error) ||
      (error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500 &&
        error.status !== 408 &&
        error.status !== 429)
    ) {
      return [];
    }

    // A timeout or server error fails the whole load. Returning [] here
    // marked every batch as not purchased, and that was cached for a day.
    throw error;
  }
}

export async function getSingleCategoryWithPurchased(
  categoryIdOrSlug: string,
): Promise<SingleCategoryData | null> {
  const publicData = await getSingleCategoryPublic(categoryIdOrSlug);

  if (!publicData) {
    return null;
  }

  const batchIds = publicData.courses.flatMap((course) =>
    (course.batches ?? []).map((batch) => String(batch._id)),
  );

  const purchasedBatchIds = await getPurchasedCategoryBatches(batchIds);

  const purchasedSet = new Set(purchasedBatchIds.map(String));

  return {
    category: publicData.category,
    courses: publicData.courses.map((course) => ({
      ...course,
      batches: (course.batches ?? []).map((batch) => ({
        ...batch,
        isPurchased: purchasedSet.has(String(batch._id)),
      })),
    })),
  };
}
