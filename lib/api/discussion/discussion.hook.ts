import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  blockDiscussionUser,
  createDiscussionPost,
  createDiscussionReply,
  deleteDiscussionPost,
  deleteDiscussionReply,
  getDiscussionPostDetails,
  getDiscussionPosts,
  getDiscussionReplies,
  getDiscussionRestrictions,
  getMyDiscussionRestrictionStatus,
  muteDiscussionUser,
  removeDiscussionRestriction,
  toggleDiscussionPostUpvote,
  toggleDiscussionReplyUpvote,
  updateDiscussionPost,
  updateDiscussionReply,
} from "./discussion.api";
import type {
  CreateDiscussionPostInput,
  CreateDiscussionReplyInput,
  DiscussionPostsParams,
  DiscussionRepliesParams,
  RestrictDiscussionUserInput,
  UpdateDiscussionPostInput,
  UpdateDiscussionReplyInput,
} from "./discussion.type";

export const discussionKeys = {
  all: ["discussions"] as const,

  batch: (batchId: string) =>
    [...discussionKeys.all, "batch", batchId] as const,

  posts: (batchId: string) =>
    [...discussionKeys.batch(batchId), "posts"] as const,

  postsList: (
    batchId: string,
    page?: number,
    limit?: number,
    type?: string,
    filter?: string,
  ) =>
    [
      ...discussionKeys.posts(batchId),
      "list",
      page ?? 1,
      limit ?? 20,
      type ?? "all",
      filter ?? "new",
    ] as const,

  postDetails: (batchId: string, postId: string) =>
    [...discussionKeys.posts(batchId), "details", postId] as const,

  replies: (batchId: string, postId: string) =>
    [...discussionKeys.postDetails(batchId, postId), "replies"] as const,

  repliesList: (
    batchId: string,
    postId: string,
    page?: number,
    limit?: number,
    parentReply?: string | null,
  ) =>
    [
      ...discussionKeys.replies(batchId, postId),
      "list",
      page ?? 1,
      limit ?? 20,
      parentReply ?? "root",
    ] as const,

  restrictions: (batchId: string) =>
    [...discussionKeys.batch(batchId), "restrictions"] as const,

  restrictionsList: (batchId: string) =>
    [...discussionKeys.restrictions(batchId), "list"] as const,

  myRestrictionStatus: (batchId: string) =>
    [...discussionKeys.restrictions(batchId), "me"] as const,
};

export function useDiscussionPosts(
  batchId?: string,
  params?: DiscussionPostsParams,
) {
  return useQuery({
    queryKey: discussionKeys.postsList(
      batchId || "",
      params?.page,
      params?.limit,
      params?.type,
      params?.filter,
    ),
    queryFn: () => getDiscussionPosts(batchId as string, params),
    enabled: !!batchId,
  });
}

export function useInfiniteDiscussionPosts(
  batchId?: string,
  params?: {
    limit?: number;
    type?: "academic" | "non_academic";
    filter?: "new" | "my_questions" | "unanswered";
  },
) {
  const limit = params?.limit ?? 10;

  return useInfiniteQuery({
    queryKey: [
      ...discussionKeys.posts(batchId || ""),
      "infinite",
      params?.type ?? "all",
      params?.filter ?? "new",
      limit,
    ],

    queryFn: ({ pageParam = 1 }) =>
      getDiscussionPosts(batchId as string, {
        page: pageParam,
        limit,
        type: params?.type,
        filter: params?.filter,
      }),

    initialPageParam: 1,

    getNextPageParam: (lastPage, allPages) => {
      const loadedCount = allPages.reduce(
        (total, page) => total + page.posts.length,
        0,
      );

      if (loadedCount >= lastPage.dataCount) {
        return undefined;
      }

      return allPages.length + 1;
    },

    enabled: !!batchId,
  });
}

export function useDiscussionPostDetails(batchId?: string, postId?: string) {
  return useQuery({
    queryKey: discussionKeys.postDetails(batchId || "", postId || ""),
    queryFn: () =>
      getDiscussionPostDetails(batchId as string, postId as string),
    enabled: !!batchId && !!postId,
  });
}

export function useDiscussionReplies(
  batchId?: string,
  postId?: string,
  params?: DiscussionRepliesParams,
) {
  return useQuery({
    queryKey: discussionKeys.repliesList(
      batchId || "",
      postId || "",
      params?.page,
      params?.limit,
      params?.parentReply,
    ),
    queryFn: () =>
      getDiscussionReplies(batchId as string, postId as string, params),
    enabled: !!batchId && !!postId,
  });
}

export function useInfiniteDiscussionReplies(
  batchId?: string,
  postId?: string,
  params?: {
    limit?: number;
    parentReply?: string | null;
  },
) {
  const limit = params?.limit ?? 10;

  return useInfiniteQuery({
    queryKey: [
      ...discussionKeys.replies(batchId || "", postId || ""),
      "infinite",
      limit,
      params?.parentReply ?? "root",
    ],

    queryFn: ({ pageParam = 1 }) =>
      getDiscussionReplies(batchId as string, postId as string, {
        page: pageParam,
        limit,
        parentReply: params?.parentReply ?? null,
      }),

    initialPageParam: 1,

    getNextPageParam: (lastPage, allPages) => {
      const loadedCount = allPages.reduce(
        (total, page) => total + (page.replies?.length ?? 0),
        0,
      );

      if (loadedCount >= lastPage.dataCount) {
        return undefined;
      }

      return allPages.length + 1;
    },

    enabled: !!batchId && !!postId,
  });
}

export function useMyDiscussionRestrictionStatus(batchId?: string) {
  return useQuery({
    queryKey: discussionKeys.myRestrictionStatus(batchId || ""),
    queryFn: () => getMyDiscussionRestrictionStatus(batchId as string),
    enabled: !!batchId,
  });
}

export function useDiscussionRestrictions(batchId?: string) {
  return useQuery({
    queryKey: discussionKeys.restrictionsList(batchId || ""),
    queryFn: () => getDiscussionRestrictions(batchId as string),
    enabled: !!batchId,
  });
}

export function useCreateDiscussionPost(batchId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateDiscussionPostInput) =>
      createDiscussionPost(batchId as string, input),

    onSuccess: () => {
      if (!batchId) return;

      queryClient.invalidateQueries({
        queryKey: discussionKeys.posts(batchId),
      });
    },
  });
}

export function useUpdateDiscussionPost(batchId?: string, postId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateDiscussionPostInput) =>
      updateDiscussionPost(batchId as string, postId as string, input),

    onSuccess: () => {
      if (!batchId || !postId) return;

      queryClient.invalidateQueries({
        queryKey: discussionKeys.posts(batchId),
      });

      queryClient.invalidateQueries({
        queryKey: discussionKeys.postDetails(batchId, postId),
      });
    },
  });
}

export function useDeleteDiscussionPost(batchId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (postId: string) =>
      deleteDiscussionPost(batchId as string, postId),

    onSuccess: () => {
      if (!batchId) return;

      queryClient.invalidateQueries({
        queryKey: discussionKeys.posts(batchId),
      });
    },
  });
}

export function useCreateDiscussionReply(batchId?: string, postId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateDiscussionReplyInput) =>
      createDiscussionReply(batchId as string, postId as string, input),

    /*
     * onSettled, not onSuccess: an image upload can be created on the server
     * and still fail on the way back (timeout, aborted response). Refreshing
     * either way keeps the list from hiding a reply that already exists.
     */
    onSettled: () => {
      if (!batchId || !postId) return;

      queryClient.invalidateQueries({
        queryKey: discussionKeys.replies(batchId, postId),
      });

      queryClient.invalidateQueries({
        queryKey: discussionKeys.postDetails(batchId, postId),
      });

      queryClient.invalidateQueries({
        queryKey: discussionKeys.posts(batchId),
      });
    },
  });
}

export function useDeleteDiscussionReply(batchId?: string, postId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (replyId: string) =>
      deleteDiscussionReply(batchId as string, replyId),

    onSuccess: () => {
      if (!batchId) return;

      if (postId) {
        queryClient.invalidateQueries({
          queryKey: discussionKeys.replies(batchId, postId),
        });

        queryClient.invalidateQueries({
          queryKey: discussionKeys.postDetails(batchId, postId),
        });
      }

      queryClient.invalidateQueries({
        queryKey: discussionKeys.posts(batchId),
      });
    },
  });
}

export function useToggleDiscussionPostUpvote(batchId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (postId: string) =>
      toggleDiscussionPostUpvote(batchId as string, postId),

    onSuccess: (_data, postId) => {
      if (!batchId) return;

      queryClient.invalidateQueries({
        queryKey: discussionKeys.posts(batchId),
      });

      queryClient.invalidateQueries({
        queryKey: discussionKeys.postDetails(batchId, postId),
      });
    },
  });
}

export function useToggleDiscussionReplyUpvote(
  batchId?: string,
  postId?: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (replyId: string) =>
      toggleDiscussionReplyUpvote(batchId as string, replyId),

    onSuccess: () => {
      if (!batchId || !postId) return;

      queryClient.invalidateQueries({
        queryKey: discussionKeys.replies(batchId, postId),
      });
    },
  });
}

export function useMuteDiscussionUser(batchId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      input,
    }: {
      userId: string;
      input?: RestrictDiscussionUserInput;
    }) => muteDiscussionUser(batchId as string, userId, input),

    onSuccess: () => {
      if (!batchId) return;

      queryClient.invalidateQueries({
        queryKey: discussionKeys.restrictions(batchId),
      });

      queryClient.invalidateQueries({
        queryKey: discussionKeys.posts(batchId),
      });
    },
  });
}

export function useBlockDiscussionUser(batchId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      input,
    }: {
      userId: string;
      input?: RestrictDiscussionUserInput;
    }) => blockDiscussionUser(batchId as string, userId, input),

    onSuccess: () => {
      if (!batchId) return;

      queryClient.invalidateQueries({
        queryKey: discussionKeys.restrictions(batchId),
      });

      queryClient.invalidateQueries({
        queryKey: discussionKeys.posts(batchId),
      });
    },
  });
}

export function useRemoveDiscussionRestriction(batchId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) =>
      removeDiscussionRestriction(batchId as string, userId),

    onSuccess: () => {
      if (!batchId) return;

      queryClient.invalidateQueries({
        queryKey: discussionKeys.restrictions(batchId),
      });

      queryClient.invalidateQueries({
        queryKey: discussionKeys.posts(batchId),
      });
    },
  });
}

export function useUpdateDiscussionReply(batchId?: string, postId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      replyId,
      input,
    }: {
      replyId: string;
      input: UpdateDiscussionReplyInput;
    }) => updateDiscussionReply(batchId as string, replyId, input),

    // See useCreateDiscussionReply: image uploads can succeed server side even
    // when the client sees a failure.
    onSettled: () => {
      if (!batchId || !postId) return;

      queryClient.invalidateQueries({
        queryKey: discussionKeys.replies(batchId, postId),
      });

      queryClient.invalidateQueries({
        queryKey: discussionKeys.postDetails(batchId, postId),
      });

      queryClient.invalidateQueries({
        queryKey: discussionKeys.posts(batchId),
      });
    },
  });
}
