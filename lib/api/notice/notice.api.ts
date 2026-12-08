import { apiFetch } from "../client";
import type {
  Notice,
  NoticeListResponse,
  NoticeSingleResponse,
} from "./notice.type";

export async function getBatchNotices(
  batchId: string,
  params?: {
    page?: number;
    limit?: number;
  },
): Promise<{
  notices: Notice[];
  dataCount: number;
}> {
  try {
    if (!batchId) {
      return {
        notices: [],
        dataCount: 0,
      };
    }

    const queryParams = new URLSearchParams();

    if (params?.page) {
      queryParams.append("page", String(params.page));
    }

    if (params?.limit) {
      queryParams.append("limit", String(params.limit));
    }

    const query = queryParams.toString() ? `?${queryParams.toString()}` : "";

    const response = await apiFetch<NoticeListResponse>(
      `/v1/batches/${batchId}/notices${query}`,
      {
        method: "GET",
      },
    );

    if (!response.success) {
      return {
        notices: [],
        dataCount: 0,
      };
    }

    return {
      notices: response.data ?? [],
      dataCount: response.total ?? 0,
    };
  } catch (error) {
    return {
      notices: [],
      dataCount: 0,
    };
  }
}

/**
 * Loads one notice. The endpoint matches the batch by its MongoDB id (not its
 * slug), which is what notification payloads carry.
 */
export async function getBatchNotice(
  batchId: string,
  noticeId: string,
): Promise<Notice> {
  const response = await apiFetch<NoticeSingleResponse>(
    `/v1/batches/${encodeURIComponent(batchId)}/notices/${encodeURIComponent(noticeId)}`,
    {
      method: "GET",
    },
  );

  if (!response.success || !response.data) {
    throw new Error(response.message || "Notice not found");
  }

  return response.data;
}
