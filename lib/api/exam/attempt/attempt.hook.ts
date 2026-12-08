import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import Toast from "react-native-toast-message";
import {
  getExamAttempts,
  getExamLeaderboard,
  getMyExamAttempt,
  startExamAttempt,
  submitExamAttempt,
} from "./attempt.api";
import type {
  ExamAttemptStatus,
  SubmitExamAttemptPayload,
} from "./attempt.type";

export function useExamAttempts(
  examId?: string,
  params?: {
    page?: number;
    limit?: number;
    status?: ExamAttemptStatus;
  },
) {
  return useQuery({
    queryKey: [
      "exam-attempts",
      examId,
      params?.page ?? 1,
      params?.limit ?? 10,
      params?.status ?? "all",
    ],
    queryFn: () => getExamAttempts(examId as string, params),
    enabled: Boolean(examId),
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useMyExamAttempt(examId?: string) {
  return useQuery({
    queryKey: ["my-exam-attempt", examId],
    queryFn: () => getMyExamAttempt(examId as string),
    enabled: Boolean(examId),
    // Short on purpose: an old copy of a running attempt must not be shown
    // as current when the exam is opened again much later.
    gcTime: 1000 * 60 * 5,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useStartExamAttempt(examId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => startExamAttempt(examId as string),

    onSuccess: async (data) => {
      queryClient.setQueryData(["my-exam-attempt", examId], data);

      await queryClient.invalidateQueries({
        queryKey: ["my-exam-attempt", examId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["exam-attempts", examId],
      });
    },

    onError: (error: any) => {
      Toast.show({
        type: "error",
        text1: "Could not start exam",
        text2: error?.message || "Failed to start exam.",
      });
    },
  });
}

export function useSubmitExamAttempt(examId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitExamAttemptPayload) =>
      submitExamAttempt(examId as string, payload),

    onSuccess: async (data) => {
      queryClient.setQueryData(["my-exam-attempt", examId], data);

      await queryClient.invalidateQueries({
        queryKey: ["my-exam-attempt", examId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["exam-attempts", examId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["exam-leaderboard", examId],
      });

      // The correct options are only sent once the attempt is graded, and
      // the report needs them, so the exam is fetched again.
      await queryClient.invalidateQueries({
        queryKey: ["public-batch-exam"],
      });

      Toast.show({
        type: "success",
        text1: "Exam submitted",
        text2: "Your answers have been submitted.",
      });
    },

    onError: async (error: any) => {
      Toast.show({
        type: "error",
        text1: "Submit failed",
        text2: error?.message || "Failed to submit exam.",
      });

      // The server may have closed the attempt already (time ran out). Fetch
      // it again so the screen shows what the server has.
      await queryClient.invalidateQueries({
        queryKey: ["my-exam-attempt", examId],
      });
    },
  });
}

export function useExamLeaderboard(examId?: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: ["exam-leaderboard", examId],
    initialPageParam: 1,

    queryFn: ({ pageParam }) =>
      getExamLeaderboard(examId as string, {
        page: Number(pageParam),
        limit: 50,
      }),

    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage.dataCount || 0;

      const loadedItems = allPages.reduce((count, page) => {
        return count + (page.data.leaderboard?.length || 0);
      }, 0);

      if (loadedItems >= total) {
        return undefined;
      }

      return allPages.length + 1;
    },

    enabled: Boolean(examId) && enabled,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
