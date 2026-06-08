import { apiFetch } from "../client";
import type {
  CreateDiscussionPostInput,
  CreateDiscussionReplyInput,
  DiscussionListResponse,
  DiscussionMutationResponse,
  DiscussionPost,
  DiscussionPostsParams,
  DiscussionRepliesParams,
  DiscussionReply,
  DiscussionRestriction,
  DiscussionRestrictionStatus,
  DiscussionSingleResponse,
  RestrictDiscussionUserInput,
  UpdateDiscussionPostInput,
  UpdateDiscussionReplyInput,
} from "./discussion.type";

function buildQuery(
  params?: Record<string, string | number | boolean | null | undefined>,
) {
  const queryParams = new URLSearchParams();

  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.append(key, String(value));
    }
  });

  const query = queryParams.toString();

  return query ? `?${query}` : "";
}

/**
 * Get discussion posts for a batch.
 */
export async function getDiscussionPosts(
  batchId: string,
  params?: DiscussionPostsParams,
): Promise<{
  posts: DiscussionPost[];
  dataCount: number;
}> {
  try {
    if (!batchId) {
      return {
        posts: [],
        dataCount: 0,
      };
    }

    const query = buildQuery({
      page: params?.page,
      limit: params?.limit,
      type: params?.type,
      filter: params?.filter,
    });

    const response = await apiFetch<DiscussionListResponse<DiscussionPost>>(
      `/v1/batches/${batchId}/discussions${query}`,
      {
        method: "GET",
      },
    );

    if (response.status !== "success") {
      return {
        posts: [],
        dataCount: 0,
      };
    }

    return {
      posts: response.data ?? [],
      dataCount: response.total ?? 0,
    };
  } catch (error) {
    console.log("GET DISCUSSION POSTS ERROR:", error);

    return {
      posts: [],
      dataCount: 0,
    };
  }
}

/**
 * Get one discussion post details.
 */
export async function getDiscussionPostDetails(
  batchId: string,
  postId: string,
): Promise<DiscussionPost | null> {
  try {
    if (!batchId || !postId) {
      return null;
    }

    const response = await apiFetch<DiscussionSingleResponse<DiscussionPost>>(
      `/v1/batches/${batchId}/discussions/${postId}`,
      {
        method: "GET",
      },
    );

    if (response.status !== "success") {
      return null;
    }

    return response.data ?? null;
  } catch (error) {
    console.log("GET DISCUSSION POST DETAILS ERROR:", error);

    return null;
  }
}

function createDiscussionFormData(input: {
  type?: string;
  content?: string;
  discussionImage?: {
    uri: string;
    fileName?: string | null;
    mimeType?: string;
  } | null;
}) {
  const formData = new FormData();

  if (input.type) {
    formData.append("type", input.type);
  }

  if (input.content !== undefined) {
    formData.append("content", input.content);
  }

  if (input.discussionImage?.uri) {
    formData.append("discussionImage", {
      uri: input.discussionImage.uri,
      name: input.discussionImage.fileName ?? "discussion-image.jpg",
      type: input.discussionImage.mimeType ?? "image/jpeg",
    } as unknown as Blob);
  }

  return formData;
}

/**
 * Create a discussion post.
 */
export async function createDiscussionPost(
  batchId: string,
  input: CreateDiscussionPostInput,
): Promise<DiscussionPost | null> {
  try {
    if (!batchId) {
      return null;
    }

    const formData = createDiscussionFormData(input);

    const response = await apiFetch<DiscussionSingleResponse<DiscussionPost>>(
      `/v1/batches/${batchId}/discussions`,
      {
        method: "POST",
        body: formData,
      },
    );

    if (response.status !== "success") {
      return null;
    }

    return response.data ?? null;
  } catch (error) {
    console.log("CREATE DISCUSSION POST ERROR:", error);

    return null;
  }
}

/**
 * Update a discussion post.
 */
export async function updateDiscussionPost(
  batchId: string,
  postId: string,
  input: UpdateDiscussionPostInput,
): Promise<DiscussionPost | null> {
  try {
    if (!batchId || !postId) {
      return null;
    }

    const formData = createDiscussionFormData(input);

    const response = await apiFetch<DiscussionSingleResponse<DiscussionPost>>(
      `/v1/batches/${batchId}/discussions/${postId}`,
      {
        method: "PATCH",
        body: formData,
      },
    );

    if (response.status !== "success") {
      return null;
    }

    return response.data ?? null;
  } catch (error) {
    console.log("UPDATE DISCUSSION POST ERROR:", error);

    return null;
  }
}

/**
 * Delete a discussion post.
 * Admin only.
 */
export async function deleteDiscussionPost(
  batchId: string,
  postId: string,
): Promise<boolean> {
  try {
    if (!batchId || !postId) {
      return false;
    }

    const response = await apiFetch<DiscussionMutationResponse>(
      `/v1/batches/${batchId}/discussions/${postId}`,
      {
        method: "DELETE",
      },
    );

    return response.status === "success";
  } catch (error) {
    console.log("DELETE DISCUSSION POST ERROR:", error);

    return false;
  }
}

/**
 * Toggle post upvote.
 */
export async function toggleDiscussionPostUpvote(
  batchId: string,
  postId: string,
): Promise<boolean> {
  try {
    if (!batchId || !postId) {
      return false;
    }

    const response = await apiFetch<DiscussionMutationResponse>(
      `/v1/batches/${batchId}/discussions/${postId}/toggle-upvote`,
      {
        method: "POST",
      },
    );

    return response.status === "success";
  } catch (error) {
    console.log("TOGGLE DISCUSSION POST UPVOTE ERROR:", error);

    return false;
  }
}

/**
 * Get replies under a post.
 */
export async function getDiscussionReplies(
  batchId: string,
  postId: string,
  params?: DiscussionRepliesParams,
): Promise<{
  replies: DiscussionReply[];
  dataCount: number;
}> {
  try {
    if (!batchId || !postId) {
      return {
        replies: [],
        dataCount: 0,
      };
    }

    const query = buildQuery({
      page: params?.page,
      limit: params?.limit,
      parentReply: params?.parentReply,
    });

    const response = await apiFetch<DiscussionListResponse<DiscussionReply>>(
      `/v1/batches/${batchId}/discussions/${postId}/replies${query}`,
      {
        method: "GET",
      },
    );

    if (response.status !== "success") {
      return {
        replies: [],
        dataCount: 0,
      };
    }

    return {
      replies: response.data ?? [],
      dataCount: response.total ?? 0,
    };
  } catch (error) {
    console.log("GET DISCUSSION REPLIES ERROR:", error);

    return {
      replies: [],
      dataCount: 0,
    };
  }
}

/**
 * Create reply under a post.
 */
export async function createDiscussionReply(
  batchId: string,
  postId: string,
  input: CreateDiscussionReplyInput,
): Promise<DiscussionReply | null> {
  try {
    if (!batchId || !postId) {
      return null;
    }

    const response = await apiFetch<DiscussionSingleResponse<DiscussionReply>>(
      `/v1/batches/${batchId}/discussions/${postId}/replies`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );

    if (response.status !== "success") {
      return null;
    }

    return response.data ?? null;
  } catch (error) {
    console.log("CREATE DISCUSSION REPLY ERROR:", error);

    return null;
  }
}

/**
 * Update reply.
 */
export async function updateDiscussionReply(
  batchId: string,
  replyId: string,
  input: UpdateDiscussionReplyInput,
): Promise<DiscussionReply | null> {
  try {
    if (!batchId || !replyId) {
      return null;
    }

    const response = await apiFetch<DiscussionSingleResponse<DiscussionReply>>(
      `/v1/batches/${batchId}/discussions/replies/${replyId}`,
      {
        method: "PATCH",
        body: JSON.stringify(input),
      },
    );

    if (response.status !== "success") {
      return null;
    }

    return response.data ?? null;
  } catch (error) {
    console.log("UPDATE DISCUSSION REPLY ERROR:", error);

    return null;
  }
}

/**
 * Delete reply.
 * Admin only.
 */
export async function deleteDiscussionReply(
  batchId: string,
  replyId: string,
): Promise<boolean> {
  try {
    if (!batchId || !replyId) {
      return false;
    }

    const response = await apiFetch<DiscussionMutationResponse>(
      `/v1/batches/${batchId}/discussions/replies/${replyId}`,
      {
        method: "DELETE",
      },
    );

    return response.status === "success";
  } catch (error) {
    console.log("DELETE DISCUSSION REPLY ERROR:", error);

    return false;
  }
}

/**
 * Toggle reply upvote.
 */
export async function toggleDiscussionReplyUpvote(
  batchId: string,
  replyId: string,
): Promise<boolean> {
  try {
    if (!batchId || !replyId) {
      return false;
    }

    const response = await apiFetch<DiscussionMutationResponse>(
      `/v1/batches/${batchId}/discussions/replies/${replyId}/toggle-upvote`,
      {
        method: "POST",
      },
    );

    return response.status === "success";
  } catch (error) {
    console.log("TOGGLE DISCUSSION REPLY UPVOTE ERROR:", error);

    return false;
  }
}

/**
 * Get my restriction status inside batch discussion.
 */
export async function getMyDiscussionRestrictionStatus(
  batchId: string,
): Promise<DiscussionRestrictionStatus | null> {
  try {
    if (!batchId) {
      return null;
    }

    const response = await apiFetch<
      DiscussionSingleResponse<DiscussionRestrictionStatus>
    >(`/v1/batches/${batchId}/discussions/restrictions/me`, {
      method: "GET",
    });

    if (response.status !== "success") {
      return null;
    }

    return response.data ?? null;
  } catch (error) {
    console.log("GET MY DISCUSSION RESTRICTION STATUS ERROR:", error);

    return null;
  }
}

/**
 * Admin: get all restrictions in batch.
 */
export async function getDiscussionRestrictions(
  batchId: string,
): Promise<DiscussionRestriction[]> {
  try {
    if (!batchId) {
      return [];
    }

    const response = await apiFetch<
      DiscussionListResponse<DiscussionRestriction>
    >(`/v1/batches/${batchId}/discussions/restrictions`, {
      method: "GET",
    });

    if (response.status !== "success") {
      return [];
    }

    return response.data ?? [];
  } catch (error) {
    console.log("GET DISCUSSION RESTRICTIONS ERROR:", error);

    return [];
  }
}

/**
 * Admin: mute user.
 */
export async function muteDiscussionUser(
  batchId: string,
  userId: string,
  input?: RestrictDiscussionUserInput,
): Promise<DiscussionRestriction | null> {
  try {
    if (!batchId || !userId) {
      return null;
    }

    const response = await apiFetch<
      DiscussionSingleResponse<DiscussionRestriction>
    >(`/v1/batches/${batchId}/discussions/restrictions/${userId}/mute`, {
      method: "POST",
      body: JSON.stringify(input ?? {}),
    });

    if (response.status !== "success") {
      return null;
    }

    return response.data ?? null;
  } catch (error) {
    console.log("MUTE DISCUSSION USER ERROR:", error);

    return null;
  }
}

/**
 * Admin: block user.
 */
export async function blockDiscussionUser(
  batchId: string,
  userId: string,
  input?: RestrictDiscussionUserInput,
): Promise<DiscussionRestriction | null> {
  try {
    if (!batchId || !userId) {
      return null;
    }

    const response = await apiFetch<
      DiscussionSingleResponse<DiscussionRestriction>
    >(`/v1/batches/${batchId}/discussions/restrictions/${userId}/block`, {
      method: "POST",
      body: JSON.stringify(input ?? {}),
    });

    if (response.status !== "success") {
      return null;
    }

    return response.data ?? null;
  } catch (error) {
    console.log("BLOCK DISCUSSION USER ERROR:", error);

    return null;
  }
}

/**
 * Admin: remove user restriction.
 */
export async function removeDiscussionRestriction(
  batchId: string,
  userId: string,
): Promise<boolean> {
  try {
    if (!batchId || !userId) {
      return false;
    }

    const response = await apiFetch<DiscussionMutationResponse>(
      `/v1/batches/${batchId}/discussions/restrictions/${userId}`,
      {
        method: "DELETE",
      },
    );

    return response.status === "success";
  } catch (error) {
    console.log("REMOVE DISCUSSION RESTRICTION ERROR:", error);

    return false;
  }
}
