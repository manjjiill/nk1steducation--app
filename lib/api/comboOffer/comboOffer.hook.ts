import { useQuery } from "@tanstack/react-query";

import { getComboOffer, getComboOffers } from "./comboOffer.api";

import type { GetComboOffersParams } from "./comboOffer.type";

export const comboOfferQueryKeys = {
  all: ["combo-offers"] as const,

  lists: () => [...comboOfferQueryKeys.all, "list"] as const,

  list: (params: GetComboOffersParams = {}) =>
    [...comboOfferQueryKeys.lists(), params] as const,

  details: () => [...comboOfferQueryKeys.all, "detail"] as const,

  detail: (comboOfferId?: string) =>
    [...comboOfferQueryKeys.details(), comboOfferId ?? ""] as const,
};

/**
 * Get combo offers.
 */
export function useComboOffers(params: GetComboOffersParams = {}) {
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: comboOfferQueryKeys.list(params),

    queryFn: () => getComboOffers(params),

    staleTime: 1000 * 60 * 30,

    gcTime: 1000 * 60 * 60,

    retry: false,

    refetchOnWindowFocus: false,
  });

  return {
    comboOffers: data?.comboOffers ?? [],
    totalComboOffers: data?.total ?? 0,

    isLoadingComboOffers: isLoading,
    isFetchingComboOffers: isFetching,

    errorComboOffers: error,

    refetchComboOffers: refetch,
  };
}

/**
 * Get one combo offer.
 */
export function useComboOffer(comboOfferId?: string) {
  const {
    data: comboOffer,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: comboOfferQueryKeys.detail(comboOfferId),

    queryFn: () => getComboOffer(comboOfferId as string),

    enabled: Boolean(comboOfferId),

    staleTime: 1000 * 60 * 30,

    gcTime: 1000 * 60 * 60,

    retry: false,

    refetchOnWindowFocus: false,
  });

  return {
    comboOffer,

    isLoadingComboOffer: isLoading,
    isFetchingComboOffer: isFetching,

    errorComboOffer: error,

    refetchComboOffer: refetch,
  };
}
