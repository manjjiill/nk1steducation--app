export type DiscussionType = "academic" | "non_academic";

export type DiscussionPostFilter = "new" | "my_questions" | "unanswered";

export type DiscussionRestrictionType = "mute" | "block";

export type DiscussionVoteTargetType = "post" | "reply";

export type DiscussionUser = {
  _id: string;
  name: string;
  photo?: string | null;
};

export type DiscussionPost = {
  _id: string;
  batch: string;
  author: DiscussionUser;
  type: DiscussionType;
  content: string;
  imageUrl?: string | null;
  upvoteCount: number;
  replyCount: number;
  createdAt: string;
  updatedAt: string;
  isUpvoted?: boolean;
  isOwner?: boolean;
};

export type DiscussionReply = {
  _id: string;
  batch: string;
  post: string;
  author: DiscussionUser;
  parentReply?: string | null;
  content: string;
  imageUrl: string | null;
  upvoteCount: number;
  childReplyCount: number;
  replies?: DiscussionReply[];
  createdAt: string;
  updatedAt: string;
  isUpvoted?: boolean;
  isOwner?: boolean;
};

export type DiscussionRestriction = {
  _id: string;
  batch: string;
  user: DiscussionUser;
  type: DiscussionRestrictionType;
  reason?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type DiscussionRestrictionStatus = {
  restricted: boolean;
  type?: DiscussionRestrictionType;
  reason?: string;
  expiresAt?: string;
};

export type DiscussionListResponse<T> = {
  status: "success" | "fail";
  message: string;
  data: T[];
  total?: number;
};

export type DiscussionSingleResponse<T> = {
  status: "success" | "fail";
  message: string;
  data: T;
};

export type DiscussionMutationResponse<T = unknown> = {
  status: "success" | "fail";
  message: string;
  data?: T;
};

export type DiscussionPostsParams = {
  page?: number;
  limit?: number;
  type?: DiscussionType;
  filter?: DiscussionPostFilter;
};

export type DiscussionRepliesParams = {
  page?: number;
  limit?: number;
  parentReply?: string | null;
};

export type DiscussionImageInput = {
  uri: string;
  fileName?: string | null;
  mimeType?: string;
};

export type CreateDiscussionPostInput = {
  type: DiscussionType;
  content: string;
  discussionImage?: DiscussionImageInput | null;
};

export type UpdateDiscussionPostInput = {
  type?: DiscussionType;
  content?: string;
  discussionImage?: DiscussionImageInput | null;
  imageUrl?: string | null;
};

export type CreateDiscussionReplyInput = {
  content: string;
  parentReply?: string | null;
  discussionImage?: DiscussionImageInput | null;
};

export type RestrictDiscussionUserInput = {
  reason?: string;
  expiresAt?: string;
};

/**
 * A new `discussionImage` replaces the current image. `removeImage` only
 * applies when no new image is sent.
 */
export type UpdateDiscussionReplyInput = {
  content: string;
  discussionImage?: DiscussionImageInput | null;
  removeImage?: boolean;
};
