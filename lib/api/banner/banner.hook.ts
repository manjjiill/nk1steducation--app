import { useCallback } from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { getActiveBanners } from "./banner.api";
import type { Banner } from "./banner.type";

const BANNERS_QUERY_KEY = ["banners"] as const;

const BANNERS_STORAGE_KEY = "@home_banners_v1";

/*
 * Banners rarely change, so the saved copy is trusted for this long before the
 * server is asked again. Lower it if a new banner must reach users sooner.
 */
const BANNERS_MAX_AGE_MS = 1000 * 60 * 60 * 6;

type StoredBanners = {
  savedAt: number;
  banners: Banner[];
};

async function readStoredBanners(): Promise<StoredBanners | null> {
  try {
    const raw = await AsyncStorage.getItem(BANNERS_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<StoredBanners> | null;

    if (
      !parsed ||
      typeof parsed.savedAt !== "number" ||
      !Array.isArray(parsed.banners)
    ) {
      return null;
    }

    return { savedAt: parsed.savedAt, banners: parsed.banners };
  } catch (error) {
    console.warn("Unable to read saved banners", error);
    return null;
  }
}

async function storeBanners(banners: Banner[]) {
  try {
    const value: StoredBanners = { savedAt: Date.now(), banners };

    await AsyncStorage.setItem(BANNERS_STORAGE_KEY, JSON.stringify(value));
  } catch (error) {
    console.warn("Unable to save banners", error);
  }
}

// Set by an explicit retry so it always reaches the server.
let forceNetwork = false;

export function useBanners() {
  const queryClient = useQueryClient();

  const {
    data: banners,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: BANNERS_QUERY_KEY,

    /*
     * The saved copy survives app restarts, which the in-memory query cache
     * does not. While it is fresh no request is made at all. Once it is old it
     * is still shown immediately and replaced when the server answers; if the
     * server cannot be reached, the old copy stays.
     */
    queryFn: async () => {
      const mustFetch = forceNetwork;
      forceNetwork = false;

      const stored = await readStoredBanners();

      const age = stored ? Date.now() - stored.savedAt : Infinity;

      // A negative age means the device clock moved back; do not trust it.
      if (stored && !mustFetch && age >= 0 && age < BANNERS_MAX_AGE_MS) {
        return stored.banners;
      }

      if (stored) {
        queryClient.setQueryData(BANNERS_QUERY_KEY, stored.banners);
      }

      try {
        const fresh = await getActiveBanners();

        await storeBanners(fresh);

        return fresh;
      } catch (fetchError) {
        if (stored) {
          return stored.banners;
        }

        throw fetchError;
      }
    },

    /*
     * Reading the saved copy is cheap, so the query may re-run every few
     * minutes; the age check above is what decides whether the network is hit.
     */
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 60 * 24,
    retry: false,
    refetchOnMount: true,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
  });

  const refetchBanners = useCallback(() => {
    forceNetwork = true;

    return refetch();
  }, [refetch]);

  return {
    banners: banners ?? [],
    isLoadingBanners: isLoading,
    isFetchingBanners: isFetching,
    errorBanners: error,
    refetchBanners,
  };
}
