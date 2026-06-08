import { Batch, BatchCourse } from "../batch/batch.type";

export type CategoryCourse = {
  _id: string;
  name: string;
  slug: string;
};

export type Category = {
  _id: string;
  icon: string;
  name: string;
  slug: string;
  title: string;
  subTitle: string;
  description?: string;
  banner?: string;
  color?: string;
  courses?: CategoryCourse[];
};

export type CategoriesResponse = {
  status: "success" | "fail";
  results: number;
  data: {
    categories: Category[];
  };
};

export type CourseWithBatches = BatchCourse & {
  batches: (Batch & { isPurchased?: boolean })[];
  batchesMeta?: {
    total: number;
    shown: number;
    hasMore: boolean;
  };
};

export type SingleCategoryData = {
  category: Category;
  courses: CourseWithBatches[];
};

export type SingleCategoryResponse = {
  status: "success" | "fail";
  data: SingleCategoryData;
};

export type PurchasedCategoryBatchesResponse = {
  status: "success" | "fail";
  data: {
    purchasedBatchIds: string[];
  };
};
