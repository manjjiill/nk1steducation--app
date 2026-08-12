import type { Batch } from "../batch/batch.type";

export type Category = {
  _id: string;
  name: string;
  normalizedName?: string;

  parent: string | null;

  depth: number;
  sortOrder: number;

  course?: string | null;
  batch?: string | null;

  createdAt?: string;
  updatedAt?: string;

  __v?: number;
};

export type CategoryTreeNode = Category & {
  children: CategoryTreeNode[];
};

/**
 * Course returned inside the public
 * single-category endpoint.
 */
export type CategoryCourse = {
  _id: string;

  name: string;
  slug: string;

  title?: string;
  description?: string;

  batches: CategoryBatch[];
};

/**
 * Batch inside a category course.
 *
 * isPurchased is added after calling
 * /categories/purchased-batches.
 */
export type CategoryBatch = Batch & {
  isPurchased?: boolean;
};

/**
 * GET /v1/categories
 */
export type CategoriesResponse = {
  status: "success" | "fail";

  dataCount?: number;

  data: {
    categories: Category[];
  };
};

/**
 * Actual data returned from:
 *
 * GET /v1/categories/:categoryIdOrSlug?view=public
 */
export type SingleCategoryData = {
  category: Category;

  courses: CategoryCourse[];
};

/**
 * Response wrapper for public single category.
 */
export type SingleCategoryResponse = {
  status: "success" | "fail";

  data: SingleCategoryData;
};

/**
 * POST /v1/categories/purchased-batches
 */
export type PurchasedCategoryBatchesResponse = {
  status: "success" | "fail";

  data: {
    purchasedBatchIds: string[];
  };
};
