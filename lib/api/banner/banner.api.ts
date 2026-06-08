import { apiFetch } from "../client";
import type { Banner, BannersResponse } from "./banner.type";

export async function getActiveBanners(): Promise<Banner[]> {
  try {
    const response = await apiFetch<BannersResponse>(
      "/v1/banners?isActive=true",
      {
        method: "GET",
        auth: false,
      },
    );

    if (response.status !== "success") {
      return [];
    }

    return response.data?.banners ?? [];
  } catch (error) {
    return [];
  }
}
