export type ExamStatus = "draft" | "published" | "archived";

export type ExamResultMode = "result_instant" | "result_after_end";

export interface ExamCategory {
  _id: string;
  name: string;
}

export interface ExamCategoryWithCount extends ExamCategory {
  publishedExamCount: number;
}

export interface ExamQuestionOption {
  _id?: string;
  id?: string;
  text: string;
  isCorrect?: boolean;
}

export interface ExamQuestion {
  _id: string;
  id?: string;
  question: string;
  options: ExamQuestionOption[];
  marks: number;
  explanation?: string | null;
  hint?: string | null;
  order?: number;
  correctOptionId?: string;
}

export interface Exam {
  _id: string;
  title: string;
  slug?: string;

  batch: string;

  startAt: string;
  endAt?: string | null;

  durationMinutes?: number | null;

  totalMarks: number;
  totalQuestions: number;

  status: ExamStatus;
  resultMode: ExamResultMode;

  isActive: boolean;

  sourceExam?: string | null;

  category?: string | ExamCategory | null;

  questions?: ExamQuestion[];

  leaderboardFinalizedAt?: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface ExamGroup {
  _id?: string | null;
  category?: ExamCategory | null;
  exams: Exam[];
}

export type PublicBatchExamsResponse = {
  status: "success" | "fail";
  dataCount: number;
  data: {
    exams: ExamGroup[];
  };
};

export type GetPublicBatchExamsParams = {
  page?: number;
  limit?: number;
  fields?: string;
  category?: string;
};

export type PublicBatchExamCategoriesResponse = {
  status: "success" | "fail";
  dataCount: number;
  data: {
    examCategories: ExamCategoryWithCount[];
    totalPublishedExams: number;
  };
};

export type PublicBatchExamResponse = {
  status: "success" | "fail";
  data: Exam;
};
