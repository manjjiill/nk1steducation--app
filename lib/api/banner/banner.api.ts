import { apiFetch } from "../client";
import type { Banner, BannersResponse } from "./banner.type";

export async function getActiveBanners(): Promise<Banner[]> {
  const response = await apiFetch<BannersResponse>(
    "/v1/banners?isActive=true",
    {
      method: "GET",
      auth: false,
    },
  );

  if (response.status !== "success") {
    throw new Error("Unable to load banners");
  }

  return response.data?.banners ?? [];
}
