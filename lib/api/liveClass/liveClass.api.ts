import { apiFetch } from "../client";
import type { ZoomLiveClassJoinData } from "./liveClass.type";

type LiveClassJoinResponse = {
  status: "success" | "fail";
  data: ZoomLiveClassJoinData;
};

export async function getLiveClassJoinData(
  liveClassId: string,
): Promise<ZoomLiveClassJoinData | null> {
  try {
    if (!liveClassId) return null;

    const safeLiveClassId = encodeURIComponent(liveClassId);

    const response = await apiFetch<LiveClassJoinResponse>(
      `/v1/live-classes/${safeLiveClassId}/join`,
      {
        method: "GET",
        auth: true,
      },
    );

    if (response.status !== "success") {
      return null;
    }

    return response.data ?? null;
  } catch (error) {
    console.log("GET LIVE CLASS JOIN DATA ERROR:", error);
    return null;
  }
}
