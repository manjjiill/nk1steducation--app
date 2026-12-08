import { useQuery } from "@tanstack/react-query";

import { getStoreBooks } from "./book.api";

export const STORE_BOOKS_QUERY_KEY = ["store-books"] as const;

export function useStoreBooks(enabled = true) {
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: STORE_BOOKS_QUERY_KEY,
    queryFn: getStoreBooks,
    enabled,
    staleTime: 1000 * 60 * 5,
  });

  return {
    books: data ?? [],
    isLoadingBooks: isLoading,
    isFetchingBooks: isFetching,
    errorBooks: error,
    refetchBooks: refetch,
  };
}
