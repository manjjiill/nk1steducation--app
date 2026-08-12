import { apiFetch } from "../client";

import type {
  ComboOffer,
  ComboOfferApiData,
  ComboOfferListResponse,
  ComboOfferSingleResponse,
  ComboOfferListResult,
  GetComboOffersParams,
} from "./comboOffer.type";

/**
 * Convert MongoDB `_id` into frontend `id`.
 */
function normalizeComboOffer(comboOffer: ComboOfferApiData): ComboOffer {
  return {
    ...comboOffer,

    id: comboOffer.id ?? comboOffer._id,

    items: comboOffer.items?.map((item) => ({
      ...item,
      id: item.id ?? item._id ?? "",
    })),
  };
}

/**
 * Build query params for GET /combo-offers.
 */
function buildComboOfferQuery(params: GetComboOffersParams = {}) {
  const searchParams = new URLSearchParams();

  if (params.page !== undefined) {
    searchParams.append("page", String(params.page));
  }

  if (params.limit !== undefined) {
    searchParams.append("limit", String(params.limit));
  }

  if (params.type) {
    searchParams.append("type", params.type);
  }

  if (params.status) {
    searchParams.append("status", params.status);
  }

  if (params.search) {
    searchParams.append("search", params.search);
  }

  if (params.sort) {
    searchParams.append("sort", params.sort);
  }

  if (params.fields) {
    searchParams.append("fields", params.fields);
  }

  const query = searchParams.toString();

  return query ? `?${query}` : "";
}

/**
 * GET /combo-offers
 *
 * Public
 */
export async function getComboOffers(
  params: GetComboOffersParams = {},
): Promise<ComboOfferListResult> {
  try {
    const query = buildComboOfferQuery(params);

    const response = await apiFetch<ComboOfferListResponse>(
      `/v1/combo-offers${query}`,
      {
        method: "GET",
        optionalAuth: true,
      },
    );

    if (response.status !== "success") {
      return {
        comboOffers: [],
        total: 0,
      };
    }

    const comboOffers =
      response.data?.comboOffers?.map(normalizeComboOffer) ?? [];

    return {
      comboOffers,

      // Supports either backend naming
      total: response.dataCount ?? response.results ?? comboOffers.length,
    };
  } catch (error) {
    return {
      comboOffers: [],
      total: 0,
    };
  }
}

/**
 * GET /combo-offers/:comboOfferId
 *
 * Public
 */
export async function getComboOffer(
  comboOfferId: string,
): Promise<ComboOffer | null> {
  try {
    if (!comboOfferId) {
      return null;
    }

    const safeComboOfferId = encodeURIComponent(comboOfferId);

    const response = await apiFetch<ComboOfferSingleResponse>(
      `/v1/combo-offers/${safeComboOfferId}`,
      {
        method: "GET",
        optionalAuth: true,
      },
    );

    if (response.status !== "success") {
      return null;
    }

    const comboOffer = response.data?.comboOffer;

    if (!comboOffer) {
      return null;
    }

    return normalizeComboOffer(comboOffer);
  } catch (error) {
    return null;
  }
}
