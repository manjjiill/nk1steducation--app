import { apiFetch } from "../client";
import type {
  Exam,
  ExamGroup,
  GetPublicBatchExamsParams,
  PublicBatchExamResponse,
  PublicBatchExamsResponse,
} from "./exam.type";

export async function getPublicBatchExams(
  batchId: string,
  params?: GetPublicBatchExamsParams,
): Promise<{
  examsGroup: ExamGroup[];
  dataCount: number;
}> {
  try {
    if (!batchId) {
      return {
        examsGroup: [],
        dataCount: 0,
      };
    }

    const searchParams = new URLSearchParams();

    searchParams.set("groupBy", "category");
    searchParams.set("view", "public");
    searchParams.set("page", String(params?.page ?? 1));
    searchParams.set("limit", String(params?.limit ?? 10));

    if (params?.fields) {
      searchParams.set("fields", params.fields);
    }

    const safeBatchId = encodeURIComponent(batchId);

    const response = await apiFetch<PublicBatchExamsResponse>(
      `/v1/batches/${safeBatchId}/exams?${searchParams.toString()}`,
      {
        method: "GET",
        auth: true,
      },
    );

    if (response.status !== "success") {
      return {
        examsGroup: [],
        dataCount: 0,
      };
    }

    return {
      examsGroup: response.data?.exams ?? [],
      dataCount: response.dataCount ?? 0,
    };
  } catch (error) {
    console.log("GET PUBLIC BATCH EXAMS ERROR:", error);

    return {
      examsGroup: [],
      dataCount: 0,
    };
  }
}

export async function getPublicBatchExam(
  batchId: string,
  examId: string,
): Promise<Exam | null> {
  try {
    if (!batchId || !examId) {
      return null;
    }

    const safeBatchId = encodeURIComponent(batchId);
    const safeExamId = encodeURIComponent(examId);

    const response = await apiFetch<PublicBatchExamResponse>(
      `/v1/batches/${safeBatchId}/exams/${safeExamId}?view=public`,
      {
        method: "GET",
        auth: true,
      },
    );

    if (response.status !== "success") {
      return null;
    }

    return response.data ?? null;
  } catch (error) {
    return null;
  }
}
