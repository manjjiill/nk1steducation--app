import { useQuery } from "@tanstack/react-query";
import {
  getBatchContent,
  getBatches,
  getMyPurchasedBatches,
  getPublicBatch,
} from "./batch.api";
import { BatchContentTab } from "./batch.type";

export function useBatches(query = "") {
  const {
    data: batches,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["batches", query],
    queryFn: () => getBatches(query),
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    batches: batches ?? [],
    isLoadingBatches: isLoading,
    isFetchingBatches: isFetching,
    errorBatches: error,
    refetchBatches: refetch,
  };
}

export function usePublicBatch(batchIdOrSlug?: string) {
  const {
    data: batch,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["batches", "public", batchIdOrSlug],
    queryFn: () => getPublicBatch(batchIdOrSlug as string),
    enabled: Boolean(batchIdOrSlug),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    batch,
    isLoadingBatch: isLoading,
    isFetchingBatch: isFetching,
    errorBatch: error,
    refetchBatch: refetch,
  };
}

export function useMyPurchasedBatches(enabled = true) {
  const {
    data: batches,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["batches", "purchased", "me"],
    queryFn: getMyPurchasedBatches,
    enabled,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 60,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    purchasedBatches: batches ?? [],
    isLoadingPurchasedBatches: isLoading,
    isFetchingPurchasedBatches: isFetching,
    errorPurchasedBatches: error,
    refetchPurchasedBatches: refetch,
  };
}

export function useBatchContent(batchSlug?: string, tab?: BatchContentTab) {
  const {
    data: batchContent,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["batch-content", batchSlug, tab],
    queryFn: () => getBatchContent(batchSlug as string, tab),
    enabled: Boolean(batchSlug),
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 60,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    batchContent,
    isLoadingBatchContent: isLoading,
    isFetchingBatchContent: isFetching,
    errorBatchContent: error,
    refetchBatchContent: refetch,
  };
}
