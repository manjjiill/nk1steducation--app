import { ApiError, apiFetch, getApiErrorMessage } from "../client";
import type { ZoomLiveClassJoinData } from "./liveClass.type";

type LiveClassJoinResponse = {
  status: "success" | "fail";
  message?: string;
  data: ZoomLiveClassJoinData;
};

const JOIN_FALLBACK_MESSAGE =
  "Could not get the classroom details. Check your connection and try again.";

/**
 * Thrown when the join details could not be loaded. `isClassUnavailable` means
 * the server answered that this class cannot be joined (ended, removed, no
 * access) - the screen is showing out-of-date class data and should reload it.
 */
export class LiveClassJoinError extends Error {
  readonly isClassUnavailable: boolean;

  constructor(message: string, isClassUnavailable: boolean) {
    super(message);
    this.name = "LiveClassJoinError";
    this.isClassUnavailable = isClassUnavailable;
  }
}

export async function getLiveClassJoinData(
  liveClassId: string,
): Promise<ZoomLiveClassJoinData> {
  if (!liveClassId) {
    throw new LiveClassJoinError(
      "The live class information is incomplete.",
      true,
    );
  }

  const safeLiveClassId = encodeURIComponent(liveClassId);

  let response: LiveClassJoinResponse;

  try {
    response = await apiFetch<LiveClassJoinResponse>(
      `/v1/live-classes/${safeLiveClassId}/join`,
      {
        method: "GET",
        auth: true,
      },
    );
  } catch (error) {
    const isClassUnavailable =
      error instanceof ApiError && [400, 403, 404].includes(error.status);

    throw new LiveClassJoinError(
      getApiErrorMessage(error, JOIN_FALLBACK_MESSAGE),
      isClassUnavailable,
    );
  }

  if (response?.status !== "success" || !response.data) {
    throw new LiveClassJoinError(
      response?.message || JOIN_FALLBACK_MESSAGE,
      false,
    );
  }

  return response.data;
}
