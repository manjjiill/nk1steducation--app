import { apiFetch } from "../client";
import type {
  CategoriesResponse,
  Category,
  PurchasedCategoryBatchesResponse,
  SingleCategoryData,
  SingleCategoryResponse,
} from "./category.type";

export async function getCategories(): Promise<Category[]> {
  try {
    const response = await apiFetch<CategoriesResponse>("/v1/categories", {
      method: "GET",
      auth: false,
    });

    if (response.status !== "success") {
      return [];
    }

    return response.data?.categories ?? [];
  } catch (error) {
    return [];
  }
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
      return null;
    }

    return response.data;
  } catch (error) {
    return null;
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
      return [];
    }

    return response.data?.purchasedBatchIds ?? [];
  } catch (error) {
    return [];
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
