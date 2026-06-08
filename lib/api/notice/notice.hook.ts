import { useQuery } from "@tanstack/react-query";
import { getBatchNotices } from "./notice.api";

export const noticeKeys = {
  all: ["notices"] as const,

  lists: () => [...noticeKeys.all, "list"] as const,

  list: (batchId: string, page?: number, limit?: number) =>
    [...noticeKeys.lists(), batchId, page ?? 1, limit ?? 20] as const,
};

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
