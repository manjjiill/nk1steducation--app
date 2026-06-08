import { useQuery } from "@tanstack/react-query";
import { getActiveBanners } from "./banner.api";

export function useBanners() {
  const {
    data: banners,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["banners"],
    queryFn: getActiveBanners,
    staleTime: 1000 * 60 * 60 * 24,
    gcTime: 1000 * 60 * 60 * 24,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    banners: banners ?? [],
    isLoadingBanners: isLoading,
    isFetchingBanners: isFetching,
    errorBanners: error,
    refetchBanners: refetch,
  };
}
