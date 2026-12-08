import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  acceptBatchTerms,
  getTermsAndConditions,
} from "./siteContent.api";

export const batchTermsQueryKey = (batchId: string) => [
  "batch-terms",
  batchId,
];

export function useTermsAndConditions(enabled = true) {
  return useQuery({
    queryKey: ["site-content", "terms-and-conditions"],
    queryFn: getTermsAndConditions,
    enabled,
    staleTime: 1000 * 60 * 30,
  });
}

export function useAcceptBatchTerms(batchId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => acceptBatchTerms(batchId as string),
    onSuccess: (status) => {
      queryClient.setQueryData(batchTermsQueryKey(batchId ?? ""), status);
    },
  });
}
