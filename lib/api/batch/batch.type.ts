import type { Note } from "../note/note.type";
import type { BatchBookOffer } from "../book/book.type";

export type BatchLectureMode = "RECORDED" | "LIVE";

export type BatchContentTab = "liveClass" | "notes" | "recordedClasses";

export type BatchCourse = {
  _id: string;
  name: string;
  slug: string;
  title?: string;
  /** Filled in when the batch is fetched with `populate=course.category`. */
  category?: string | { _id: string; name: string; slug?: string } | null;
};

export interface LiveClass {
  _id: string;
  title: string;
  /** Legacy; live classes no longer carry a YouTube link. */
  youtubeUrl?: string;
  startTime: string;
  /** Minutes. */
  duration?: number;
  isLive: boolean;
}

export interface RecordedClass {
  _id: string;
  title: string;
  videoUrl: string;
  order: number;

  subject?:
    | string
    | {
        _id: string;
        name?: string;
      }
    | null;

  createdAt?: string;
  updatedAt?: string;
}

/**
 * Base subject/category structure used
 * by batch notes and recorded classes.
 */
export type BatchContentSubjectBase = {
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
};

/**
 * Subject/category returned from:
 *
 * GET /v1/batch-content/:slug?tab=notes
 *
 * Important:
 * notes contains ONLY notes directly attached
 * to this subject/category.
 *
 * A subject can have:
 * - child subjects
 * - notes
 * - both
 */
export interface SubjectNotes extends BatchContentSubjectBase {
  notes: Note[];
}

/**
 * Subject/category returned from:
 *
 * GET /v1/batch-content/:slug?tab=recordedClasses
 */
export interface SubjectRecordedClasses extends BatchContentSubjectBase {
  recordedClasses: RecordedClass[];
}

export type BatchesResponse = {
  status: "success" | "fail";

  message?: string;

  dataCount?: number;

  data?: {
    batches?: Batch[];
    total?: number;
  };
};

export type GetBatchesPageParams = {
  page: number;
  limit: number;
  search?: string;
  fields?: string;
};

export type BatchesPageResult = {
  batches: Batch[];
  total: number;
  page: number;
  limit: number;
};

/**
 * Subject type returned/populated inside
 * a normal Batch response.
 */
export type BatchSubject = {
  _id: string;

  name: string;
  normalizedName?: string;

  parent?: string | null;

  depth?: number;
  sortOrder?: number;

  batch?: string | null;
  course?: string | null;
};

export type Batch = {
  _id: string;

  title: string;
  slug: string;

  course: string | BatchCourse;

  lectureMode: BatchLectureMode;

  description: string;
  thumbnail: string;

  actualPrice: number;
  offerPrice?: number;

  detailsVideo?: string;

  resourceLink: string;

  subjects: Array<string | BatchSubject>;

  whatsappGroupLink?: string;

  enrolledStudents?: number | null;

  /** The printed book sold with this batch, when there is one. */
  bookOffer?: BatchBookOffer | null;

  createdAt?: string;
  updatedAt: string;

  isPurchased?: boolean;
};

export type BatchResponse = {
  status: "success" | "fail";

  data: {
    batch: Batch;
  };
};

export type PurchasedBatchesResponse = {
  status: "success" | "fail";

  data: {
    batches: Batch[];
  };
};

/**
 * Purchased batch content.
 *
 * Depending on the requested tab,
 * only one section may be present.
 */
export interface BatchContent {
  liveClasses?: LiveClass[];

  notes?: SubjectNotes[];

  recordedClasses?: SubjectRecordedClasses[];
}

export type BatchContentResponse = {
  success?: boolean;

  status?: "success" | "fail";

  message?: string;

  data?: BatchContent;
};
