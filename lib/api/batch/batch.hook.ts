import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  getBatchContent,
  getBatchesPage,
  getMyPurchasedBatches,
  getPublicBatch,
} from "./batch.api";
import { BatchContentTab } from "./batch.type";

type UseInfiniteBatchesOptions = {
  search?: string;
  fields?: string;
  limit?: number;
};

export function useInfiniteBatches({
  search = "",
  fields,
  limit = 2,
}: UseInfiniteBatchesOptions = {}) {
  const normalizedSearch = search.trim();

  const query = useInfiniteQuery({
    queryKey: [
      "batches",
      "infinite",
      {
        search: normalizedSearch,
        fields,
        limit,
      },
    ],

    initialPageParam: 1,

    queryFn: ({ pageParam }) =>
      getBatchesPage({
        page: pageParam,
        limit,
        search: normalizedSearch,
        fields,
      }),

    getNextPageParam: (lastPage, allPages) => {
      const loadedBatchCount = allPages.reduce(
        (total, page) => total + page.batches.length,
        0,
      );

      if (!lastPage.batches.length || loadedBatchCount >= lastPage.total) {
        return undefined;
      }

      return lastPage.page + 1;
    },

    staleTime: 1000 * 60 * 10,

    gcTime: 1000 * 60 * 60,

    retry: 1,

    refetchOnWindowFocus: false,
  });

  const batches = query.data?.pages.flatMap((page) => page.batches) ?? [];

  const totalBatches = query.data?.pages[0]?.total ?? 0;

  return {
    batches,
    totalBatches,

    isLoadingBatches: query.isLoading,
    isFetchingBatches: query.isFetching,
    isRefetchingBatches: query.isRefetching,

    errorBatches: query.error,

    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,

    refetchBatches: query.refetch,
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
    isRefetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["batch-content", batchSlug, tab],
    /*
     * Do not consume React Query's automatic unmount signal here. Notes and
     * recorded-video payloads are small, reusable reads. Letting an in-flight
     * request finish means navigating away and immediately returning can use
     * the successful response from the shared cache instead of starting over.
     */
    queryFn: () => getBatchContent(batchSlug as string, tab),
    enabled: Boolean(batchSlug),
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 60 * 6,
    // apiFetch already retries safe GET requests once.
    retry: false,
    /*
     * A remount displays the last successful payload at once. If that is
     * older than `staleTime`, or was restored from the phone at launch, it is
     * also refreshed in the background, so saved content cannot stay out of
     * date until the student pulls to refresh.
     */
    refetchOnMount: true,
    refetchOnReconnect: "always",
    refetchOnWindowFocus: false,
    networkMode: "offlineFirst",
  });

  return {
    batchContent,
    isLoadingBatchContent: isLoading,
    isFetchingBatchContent: isFetching,
    isRefetchingBatchContent: isRefetching,
    errorBatchContent: error,
    refetchBatchContent: refetch,
  };
}
