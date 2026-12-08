import { apiFetch } from "../../client";
import type {
  ExamAttemptStatus,
  GetExamAttemptsResponse,
  GetExamLeaderboardResponse,
  GetMyExamAttemptResponse,
  SaveExamAttemptAnswersResponse,
  StartMyExamAttemptResponse,
  SubmitExamAttemptPayload,
  SubmitExamAttemptResponse,
} from "./attempt.type";

/** Records how far this phone's clock is from the server's. */
function withClockOffset<T extends { serverNow?: string }>(
  response: T,
): T & { clockOffsetMs?: number } {
  const serverTime = response.serverNow
    ? new Date(response.serverNow).getTime()
    : NaN;

  if (Number.isNaN(serverTime)) {
    return response;
  }

  return { ...response, clockOffsetMs: serverTime - Date.now() };
}

export async function getExamAttempts(
  examId: string,
  params?: {
    page?: number;
    limit?: number;
    status?: ExamAttemptStatus;
  },
): Promise<GetExamAttemptsResponse> {
  if (!examId) {
    throw new Error("Exam id is required");
  }

  const searchParams = new URLSearchParams();

  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.status) searchParams.set("status", params.status);

  const query = searchParams.toString();
  const safeExamId = encodeURIComponent(examId);

  const response = await apiFetch<GetExamAttemptsResponse>(
    `/v1/exams/${safeExamId}/attempts${query ? `?${query}` : ""}`,
    {
      method: "GET",
      auth: true,
    },
  );

  if (response.status !== "success") {
    throw new Error("Failed to fetch exam attempts");
  }

  return response;
}

export async function getMyExamAttempt(
  examId: string,
): Promise<GetMyExamAttemptResponse> {
  if (!examId) {
    throw new Error("Exam id is required");
  }

  const safeExamId = encodeURIComponent(examId);

  const response = await apiFetch<GetMyExamAttemptResponse>(
    `/v1/exams/${safeExamId}/attempts/me`,
    {
      method: "GET",
      auth: true,
    },
  );

  if (response.status !== "success") {
    throw new Error("Failed to fetch your exam attempt");
  }

  return withClockOffset(response);
}

export async function startExamAttempt(
  examId: string,
): Promise<StartMyExamAttemptResponse> {
  if (!examId) {
    throw new Error("Exam id is required");
  }

  const safeExamId = encodeURIComponent(examId);

  const response = await apiFetch<StartMyExamAttemptResponse>(
    `/v1/exams/${safeExamId}/attempts/start`,
    {
      method: "POST",
      auth: true,
    },
  );

  if (response.status !== "success") {
    throw new Error("Failed to start exam");
  }

  return withClockOffset(response);
}

/**
 * Saves every answer picked so far on the server. If the exam then ends
 * without a submit reaching the server, these are the answers that get graded.
 */
export async function saveExamAttemptAnswers(
  examId: string,
  payload: SubmitExamAttemptPayload,
): Promise<SaveExamAttemptAnswersResponse> {
  if (!examId) {
    throw new Error("Exam id is required");
  }

  const safeExamId = encodeURIComponent(examId);

  return apiFetch<SaveExamAttemptAnswersResponse>(
    `/v1/exams/${safeExamId}/attempts/me/answers`,
    {
      method: "PUT",
      auth: true,
      body: JSON.stringify(payload),
    },
  );
}

export async function submitExamAttempt(
  examId: string,
  payload: SubmitExamAttemptPayload,
): Promise<SubmitExamAttemptResponse> {
  if (!examId) {
    throw new Error("Exam id is required");
  }

  const safeExamId = encodeURIComponent(examId);

  const response = await apiFetch<SubmitExamAttemptResponse>(
    `/v1/exams/${safeExamId}/attempts/me/submit`,
    {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    },
  );

  if (response.status !== "success") {
    throw new Error("Failed to submit exam");
  }

  return response;
}

export async function getExamLeaderboard(
  examId: string,
  params?: {
    page?: number;
    limit?: number;
  },
): Promise<GetExamLeaderboardResponse> {
  if (!examId) {
    throw new Error("Exam id is required");
  }

  const searchParams = new URLSearchParams();

  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));

  const query = searchParams.toString();
  const safeExamId = encodeURIComponent(examId);

  const response = await apiFetch<GetExamLeaderboardResponse>(
    `/v1/exams/${safeExamId}/attempts/leaderboard${query ? `?${query}` : ""}`,
    {
      method: "GET",
      auth: true,
    },
  );

  if (response.status !== "success") {
    throw new Error("Failed to fetch leaderboard");
  }

  return response;
}
