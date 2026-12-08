import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  deleteNotification,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "./notification.api";
import type { GetNotificationsParams } from "./notification.type";

export const notificationKeys = {
  all: ["notifications"] as const,

  lists: () => [...notificationKeys.all, "list"] as const,

  list: (page?: number, limit?: number, unreadOnly?: boolean) =>
    [
      ...notificationKeys.lists(),
      page ?? 1,
      limit ?? 20,
      unreadOnly ?? false,
    ] as const,

  unreadCount: () => [...notificationKeys.all, "unread-count"] as const,
};

type UseNotificationsOptions = GetNotificationsParams & {
  enabled?: boolean;
};

export function useNotifications(options?: UseNotificationsOptions) {
  const { enabled = true, ...params } = options ?? {};

  return useQuery({
    queryKey: notificationKeys.list(
      params.page,
      params.limit,
      params.unreadOnly,
    ),
    queryFn: () => getNotifications(params),
    enabled,
  });
}

export function useUnreadNotificationCount(options?: { enabled?: boolean }) {
  const { data, refetch, isFetching } = useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: () => getUnreadNotificationCount(),
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 30,

    /*
     * `focusManager` is wired to AppState in the root layout, so this refetches
     * whenever the app returns to the foreground.
     */
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });

  return {
    unreadCount: data ?? 0,
    isFetchingUnreadCount: isFetching,
    refetchUnreadCount: refetch,
  };
}

export function useNotificationActions() {
  const queryClient = useQueryClient();

  const invalidateUnreadCount = () =>
    queryClient.invalidateQueries({
      queryKey: notificationKeys.unreadCount(),
    });

  const markAsReadMutation = useMutation<void, Error, string>({
    mutationFn: markNotificationAsRead,
    onSuccess: () => {
      void invalidateUnreadCount();
    },
  });

  const markAllAsReadMutation = useMutation<void, Error, void>({
    mutationFn: markAllNotificationsAsRead,
    onSuccess: () => {
      void invalidateUnreadCount();

      void queryClient.invalidateQueries({
        queryKey: notificationKeys.lists(),
      });
    },
  });

  /*
   * Used when the inbox is opened. The badge clears immediately, but the list
   * is deliberately not refetched: the items the user is looking at keep their
   * "new" highlight for this visit instead of flipping to read under them.
   */
  const markAllAsReadSilentlyMutation = useMutation<void, Error, void>({
    mutationFn: markAllNotificationsAsRead,
    onMutate: () => {
      queryClient.setQueryData(notificationKeys.unreadCount(), 0);
    },
    onSettled: () => {
      void invalidateUnreadCount();
    },
  });

  const deleteMutation = useMutation<void, Error, string>({
    mutationFn: deleteNotification,
    onSuccess: () => {
      void invalidateUnreadCount();

      void queryClient.invalidateQueries({
        queryKey: notificationKeys.lists(),
      });
    },
  });

  return {
    markAllAsReadSilently: markAllAsReadSilentlyMutation.mutateAsync,

    deleteNotification: deleteMutation.mutateAsync,
    isDeletingNotification: deleteMutation.isPending,

    markAsRead: markAsReadMutation.mutateAsync,
    isMarkingAsRead: markAsReadMutation.isPending,

    markAllAsRead: markAllAsReadMutation.mutateAsync,
    isMarkingAllAsRead: markAllAsReadMutation.isPending,
    errorMarkAllAsRead: markAllAsReadMutation.error,
  };
}
