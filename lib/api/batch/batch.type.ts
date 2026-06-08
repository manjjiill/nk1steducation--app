export type BatchLectureMode = "RECORDED" | "LIVE";
export type BatchContentTab = "liveClass" | "notes" | "recordedClasses";

export type BatchCourse = {
  _id: string;
  name: string;
  slug: string;
  title?: string;
};

export interface Note {
  _id: string;
  title: string;
  pdfUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface LiveClass {
  _id: string;
  title: string;
  youtubeUrl: string;
  startTime: string;
  isLive: boolean;
}

export interface RecordedClass {
  _id: string;
  title: string;
  videoUrl: string;
  order: number;
}

export interface SubjectNotes {
  _id: string;
  name: string;
  notes: Note[];
}

export interface SubjectRecordedClasses {
  _id: string;
  name: string;
  recordedClasses: RecordedClass[];
}

export type BatchSubject = {
  _id: string;
  name: string;
  batch?: string;
};

export type Batch = {
  _id: string;
  title: string;
  slug: string;

  course: string | BatchCourse;

  startDate: string;
  endDate: string;

  lectureMode: BatchLectureMode;

  description: string;
  thumbnail: string;

  actualPrice: number;
  offerPrice?: number;

  detailsVideo?: string;
  resourceLink: string;

  subjects: Array<string | BatchSubject>;

  whatsappGroupLink?: string;

  createdAt: string;
  updatedAt: string;

  isPurchased?: boolean;
};

export type BatchesResponse = {
  status: "success" | "fail";
  results: number;
  data: {
    batches: Batch[];
  };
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

export interface BatchContent {
  liveClasses?: LiveClass[];
  notes?: SubjectNotes[];
  recordedClasses?: SubjectRecordedClasses[];
}

export type BatchContentResponse = {
  success: boolean;
  data: BatchContent;
};
