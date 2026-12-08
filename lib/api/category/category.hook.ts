import { useQuery } from "@tanstack/react-query";
import { getCategories, getSingleCategoryWithPurchased } from "./category.api";

export function useCategories() {
  const {
    data: categories,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60 * 24,
    retry: false,
    refetchOnMount: "always",
    refetchOnReconnect: "always",
    refetchOnWindowFocus: true,
  });

  return {
    categories: categories ?? [],
    isLoadingCategories: isLoading,
    isFetchingCategories: isFetching,
    errorCategories: error,
    refetchCategories: refetch,
  };
}

export function useSingleCategory(categoryIdOrSlug?: string) {
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["category", categoryIdOrSlug],
    queryFn: () => getSingleCategoryWithPurchased(categoryIdOrSlug!),
    enabled: !!categoryIdOrSlug,
    staleTime: 1000 * 60 * 60 * 24,
    gcTime: 1000 * 60 * 60 * 24,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    category: data?.category ?? null,
    courses: data?.courses ?? [],
    isLoadingCategory: isLoading,
    isFetchingCategory: isFetching,
    errorCategory: error,
    refetchCategory: refetch,
  };
}
