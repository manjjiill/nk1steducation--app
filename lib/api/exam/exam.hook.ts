import { useQuery } from "@tanstack/react-query";
import { getPublicBatchExam, getPublicBatchExams } from "./exam.api";
import type { GetPublicBatchExamsParams } from "./exam.type";

export function usePublicBatchExams(
  batchId?: string,
  params?: GetPublicBatchExamsParams,
) {
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: [
      "public-batch-exams",
      batchId,
      params?.page ?? 1,
      params?.limit ?? 10,
      params?.fields ?? "",
    ],
    queryFn: () => getPublicBatchExams(batchId as string, params),
    enabled: Boolean(batchId),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    examsGroup: data?.examsGroup ?? [],
    dataCount: data?.dataCount ?? 0,

    isLoadingExams: isLoading,
    isFetchingExams: isFetching,
    errorExams: error,
    refetchExams: refetch,
  };
}

export function usePublicBatchExam(batchId?: string, examId?: string) {
  const { data, isPending, isFetching, error, refetch } = useQuery({
    queryKey: ["public-batch-exam", batchId, examId],
    queryFn: () => getPublicBatchExam(batchId as string, examId as string),
    enabled: Boolean(batchId && examId),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    exam: data ?? null,
    isLoadingExam: isPending,
    isFetchingExam: isFetching,
    errorExam: error,
    refetchExam: refetch,
  };
}
