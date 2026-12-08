import { useQuery } from "@tanstack/react-query";
import { getBatchNotice, getBatchNotices } from "./notice.api";

export const noticeKeys = {
  all: ["notices"] as const,

  lists: () => [...noticeKeys.all, "list"] as const,

  list: (batchId: string, page?: number, limit?: number) =>
    [...noticeKeys.lists(), batchId, page ?? 1, limit ?? 20] as const,

  detail: (batchId: string, noticeId: string) =>
    [...noticeKeys.all, "detail", batchId, noticeId] as const,
};

export function useBatchNotice(batchId?: string, noticeId?: string) {
  return useQuery({
    queryKey: noticeKeys.detail(batchId || "", noticeId || ""),
    queryFn: () => getBatchNotice(batchId as string, noticeId as string),
    enabled: Boolean(batchId && noticeId),
  });
}

export function useBatchNotices(
  batchId?: string,
  params?: {
    page?: number;
    limit?: number;
  },
) {
  return useQuery({
    queryKey: noticeKeys.list(batchId || "", params?.page, params?.limit),
    queryFn: () => getBatchNotices(batchId as string, params),
    enabled: !!batchId,
  });
}
