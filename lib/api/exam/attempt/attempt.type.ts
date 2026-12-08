export type ExamAttemptStatus =
  | "started"
  | "submitted"
  | "auto_submitted"
  | "expired";

export type ExamAnswer = {
  question: string;
  questionImage?: string;
  selectedOption: string | null;
  isCorrect: boolean;
  marksAwarded: number;
};

export type ExamAttemptUser = {
  _id: string;
  name: string;
  photo?: string | null;
};

export type ExamAttempt = {
  _id: string;
  exam: string;
  user: ExamAttemptUser;
  batch: string;
  startedAt: string;
  expiresAt: string;
  submittedAt?: string | null;
  status: ExamAttemptStatus;
  answers: ExamAnswer[];
  totalQuestions: number;
  answeredQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  score: number;
  rank?: number | null;
  rankVisible: boolean;
  isFinalRank: boolean;
  createdAt: string;
  updatedAt: string;
  __v?: number;
};

export type StartExamAttempt = {
  _id: string;
  exam: string;
  user: string;
  batch: string;
  startedAt: string;
  expiresAt: string;
  submittedAt?: string | null;
  status: ExamAttemptStatus;
  answers: null | ExamAnswer[];
  totalQuestions: number;
  answeredQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  score: number;
  rank?: number | null;
  rankVisible: boolean;
  isFinalRank: boolean;
  createdAt: string;
  updatedAt: string;
  __v?: number;
};

export type GetExamAttemptsResponse = {
  status: "success" | "fail";
  dataCount: number;
  data: ExamAttempt[];
};

/*
 * `serverNow` is the server's time when it answered. `clockOffsetMs` is added
 * by the app on receipt: server time minus this phone's time, so the exam
 * timer follows the server's deadline even when the phone's clock is wrong.
 */
type ServerClock = {
  serverNow?: string;
  clockOffsetMs?: number;
};

export type GetMyExamAttemptResponse = ServerClock & {
  status: "success" | "fail";
  data: ExamAttempt;
};

export type StartMyExamAttemptResponse = ServerClock & {
  status: "success" | "fail";
  data: StartExamAttempt;
};

export type SaveExamAttemptAnswersResponse = {
  status: "success" | "fail";
  data: {
    savedAt: string;
    savedCount: number;
  };
};

export type SubmitExamAttemptPayload = {
  answers: Array<{
    questionId: string;
    selectedOptionId: string | null;
  }>;
};

export type SubmitExamAttemptResponse = {
  status: "success" | "error" | "fail";
  message?: string;
  data: StartExamAttempt;
};

export type ExamLeaderboardUser = {
  _id: string;
  email?: string;
  name: string;
  photo?: string | null;
};

export type ExamLeaderboardItem = {
  _id: string;
  user: ExamLeaderboardUser;
  score: number;
  correctAnswers: number;
  wrongAnswers: number;
  answeredQuestions: number;
  startedAt: string | null;
  submittedAt: string | null;
  timeTakenSeconds: number | null;
  rank: number | null;
  rankVisible: boolean;
  isFinalRank: boolean;
};

export type GetExamLeaderboardResponse = {
  status: "success" | "fail";
  dataCount: number;
  page: number;
  limit: number;
  data: {
    leaderboard: ExamLeaderboardItem[];
  };
};
