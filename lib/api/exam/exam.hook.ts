import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  getPublicBatchExam,
  getPublicBatchExamCategories,
  getPublicBatchExams,
} from "./exam.api";
import type { GetPublicBatchExamsParams } from "./exam.type";

export function usePublicBatchExamCategories(batchId?: string) {
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["public-batch-exam-categories", batchId],
    queryFn: () => getPublicBatchExamCategories(batchId as string),
    enabled: Boolean(batchId),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    examCategories: data?.examCategories ?? [],
    totalPublishedExams: data?.totalPublishedExams ?? 0,
    isLoadingExamCategories: isLoading,
    isFetchingExamCategories: isFetching,
    errorExamCategories: error,
    refetchExamCategories: refetch,
  };
}

export function usePublicBatchExams(
  batchId?: string,
  params?: GetPublicBatchExamsParams,
  enabled = true,
) {
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: [
      "public-batch-exams",
      batchId,
      params?.page ?? 1,
      params?.limit ?? 10,
      params?.fields ?? "",
      params?.category ?? "",
    ],
    queryFn: () => getPublicBatchExams(batchId as string, params),
    enabled: Boolean(batchId) && enabled,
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

export function useInfinitePublicBatchExams(
  batchId?: string,
  params?: Omit<GetPublicBatchExamsParams, "page">,
  totalItems?: number,
  enabled = true,
) {
  const pageSize = params?.limit ?? 10;

  const query = useInfiniteQuery({
    queryKey: [
      "public-batch-exams-infinite",
      batchId,
      pageSize,
      params?.fields ?? "",
      params?.category ?? "",
      totalItems ?? null,
    ],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      getPublicBatchExams(batchId as string, {
        ...params,
        page: Number(pageParam),
        limit: pageSize,
      }),
    getNextPageParam: (lastPage, allPages) => {
      const lastPageExamCount = lastPage.examsGroup.reduce(
        (count, group) => count + (group.exams?.length ?? 0),
        0,
      );

      const loadedExamCount = allPages.reduce((pageCount, page) => {
        return (
          pageCount +
          page.examsGroup.reduce(
            (groupCount, group) =>
              groupCount + (group.exams?.length ?? 0),
            0,
          )
        );
      }, 0);

      if (typeof totalItems === "number" && loadedExamCount >= totalItems) {
        return undefined;
      }

      if (lastPageExamCount < pageSize) {
        return undefined;
      }

      return allPages.length + 1;
    },
    enabled: Boolean(batchId) && enabled,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    examsGroup: query.data?.pages.flatMap((page) => page.examsGroup) ?? [],
    isLoadingExams: query.isLoading,
    isFetchingExams: query.isFetching,
    errorExams: query.error,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    refetchExams: query.refetch,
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
