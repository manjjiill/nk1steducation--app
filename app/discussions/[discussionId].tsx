import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  DiscussionPost,
  DiscussionPostCard,
} from "@/components/Cards/DiscussionPost";
import { P } from "@/components/ui/Typography";
import DiscussionReplyCard, {
  DiscussionReply,
} from "@/components/Cards/DiscussionReply";
import SadImage from "@/assets/images/sad.svg";
import {
  useCreateDiscussionReply,
  useDeleteDiscussionReply,
  useDiscussionPostDetails,
  useDiscussionReplies,
  useInfiniteDiscussionReplies,
  useMyDiscussionRestrictionStatus,
  useToggleDiscussionPostUpvote,
  useToggleDiscussionReplyUpvote,
  useUpdateDiscussionReply,
} from "@/lib/api/discussion/discussion.hook";
import Toast from "react-native-toast-message";
import { FlatList } from "react-native-gesture-handler";

export default function DiscussionDetails() {
  const router = useRouter();
  const { discussionId, slug, focusReply } = useLocalSearchParams();

  const postId = Array.isArray(discussionId) ? discussionId[0] : discussionId;
  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const { data: restrictionStatus, isLoading: isRestrictionLoading } =
    useMyDiscussionRestrictionStatus(batchSlug);

  const isMuted =
    restrictionStatus?.restricted && restrictionStatus.type === "mute";

  const isBlocked =
    restrictionStatus?.restricted && restrictionStatus.type === "block";

  const canParticipate = !isMuted && !isBlocked;

  const replyInputRef = useRef<TextInput>(null);

  const [reply, setReply] = useState("");

  const {
    data: discussionPost,
    isLoading,
    isFetching,
    refetch: refetchPost,
  } = useDiscussionPostDetails(batchSlug, postId);

  const {
    data: repliesData,
    isLoading: isRepliesLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch: refetchReplies,
  } = useInfiniteDiscussionReplies(batchSlug, postId, {
    limit: 2,
    parentReply: null,
  });

  const createDiscussionReply = useCreateDiscussionReply(batchSlug, postId);
  const togglePostUpvote = useToggleDiscussionPostUpvote(batchSlug);
  const deleteDiscussionReply = useDeleteDiscussionReply(batchSlug, postId);
  const toggleDiscussionReplyUpvote = useToggleDiscussionReplyUpvote(
    batchSlug,
    postId,
  );
  const updateDiscussionReply = useUpdateDiscussionReply(batchSlug, postId);

  const isSubmittingReply = createDiscussionReply.isPending;

  useEffect(() => {
    if (focusReply === "1") {
      setTimeout(() => {
        replyInputRef.current?.focus();
      }, 400);
    }
  }, [focusReply]);

  const post = useMemo<DiscussionPost | null>(() => {
    if (!discussionPost) return null;

    return {
      _id: discussionPost._id,
      type: discussionPost.type,
      content: discussionPost.content,
      imageUrl: discussionPost.imageUrl ?? null,
      createdAt: discussionPost.createdAt,
      user: {
        name: discussionPost.author?.name ?? "Unknown User",
        photo: discussionPost.author?.photo ?? "",
      },
      upvoteCount: discussionPost.upvoteCount ?? 0,
      replyCount: discussionPost.replyCount ?? 0,
      isMine: discussionPost.isOwner ?? false,
      isUpvoted: discussionPost.isUpvoted ?? false,
    };
  }, [discussionPost]);

  const replies = useMemo<DiscussionReply[]>(() => {
    return (
      repliesData?.pages.flatMap((page) =>
        (page.replies ?? []).map((item) => ({
          _id: item._id,
          content: item.content,
          createdAt: item.createdAt,
          upvoteCount: item.upvoteCount ?? 0,
          isUpvoted: item.isUpvoted ?? false,
          user: {
            name: item.author?.name ?? "Unknown User",
            photo: item.author?.photo ?? null,
          },
          isOwner: item.isOwner ?? false,
        })),
      ) ?? []
    );
  }, [repliesData?.pages]);

  const handleLoadMoreReplies = () => {
    if (!hasNextPage || isFetchingNextPage) return;

    fetchNextPage();
  };

  const showRestrictionToast = () => {
    Toast.show({
      type: "error",
      text1: isBlocked
        ? "You are blocked from this discussion."
        : "You are muted in this discussion.",
      text2: restrictionStatus?.reason,
    });
  };

  const handlePostUpvote = async (selectedPost: DiscussionPost) => {
    if (!batchSlug || !selectedPost?._id) {
      Toast.show({
        type: "error",
        text1: "Unable to upvote discussion.",
      });
      return;
    }

    try {
      const success = await togglePostUpvote.mutateAsync(selectedPost._id);

      if (!success) {
        Toast.show({
          type: "error",
          text1: "Failed to update upvote.",
        });
        return;
      }

      refetchPost();
    } catch (error) {
      console.log("TOGGLE POST UPVOTE ERROR:", error);

      Toast.show({
        type: "error",
        text1: "Failed to update upvote.",
        text2: "Please try again.",
      });
    }
  };

  const handleSubmitReply = async () => {
    if (!canParticipate) {
      showRestrictionToast();
      return;
    }

    const trimmedReply = reply.trim();

    if (!trimmedReply) return;

    if (!batchSlug || !postId) {
      Toast.show({
        type: "error",
        text1: "Unable to create reply.",
      });
      return;
    }

    try {
      const createdReply = await createDiscussionReply.mutateAsync({
        content: trimmedReply,
        parentReply: null,
      });

      if (!createdReply) {
        Toast.show({
          type: "error",
          text1: "Failed to post reply.",
        });
        return;
      }

      setReply("");

      Toast.show({
        type: "success",
        text1: "Reply posted successfully.",
      });

      refetchReplies();
      refetchPost();
    } catch (error) {
      console.log("CREATE DISCUSSION REPLY ERROR:", error);

      Toast.show({
        type: "error",
        text1: "Failed to post reply.",
        text2: "Please try again.",
      });
    }
  };

  const handleReplyUpvote = async (selectedReply: DiscussionReply) => {
    if (!batchSlug || !selectedReply?._id) {
      Toast.show({
        type: "error",
        text1: "Unable to upvote reply.",
      });
      return;
    }

    try {
      const success = await toggleDiscussionReplyUpvote.mutateAsync(
        selectedReply._id,
      );

      if (!success) {
        Toast.show({
          type: "error",
          text1: "Failed to update reply upvote.",
        });
        return;
      }

      refetchReplies();
    } catch (error) {
      console.log("TOGGLE REPLY UPVOTE ERROR:", error);

      Toast.show({
        type: "error",
        text1: "Failed to update reply upvote.",
        text2: "Please try again.",
      });
    }
  };

  const handleDeleteReply = async (selectedReply: DiscussionReply) => {
    if (!canParticipate) {
      showRestrictionToast();
      return;
    }

    if (!batchSlug || !selectedReply?._id) {
      Toast.show({
        type: "error",
        text1: "Unable to delete reply.",
      });
      return;
    }

    try {
      const deleted = await deleteDiscussionReply.mutateAsync(
        selectedReply._id,
      );

      if (!deleted) {
        Toast.show({
          type: "error",
          text1: "Failed to delete reply.",
        });
        return;
      }

      Toast.show({
        type: "success",
        text1: "Reply deleted successfully.",
      });

      refetchReplies();
      refetchPost();
    } catch (error) {
      console.log("DELETE REPLY ERROR:", error);

      Toast.show({
        type: "error",
        text1: "Failed to delete reply.",
        text2: "Please try again.",
      });
    }
  };

  const handleUpdateReply = async (
    selectedReply: DiscussionReply,
    content: string,
  ) => {
    if (!canParticipate) {
      showRestrictionToast();
      return;
    }

    if (!batchSlug || !selectedReply?._id) {
      Toast.show({
        type: "error",
        text1: "Unable to update reply.",
      });
      return;
    }

    try {
      const updated = await updateDiscussionReply.mutateAsync({
        replyId: selectedReply._id,
        input: {
          content,
        },
      });

      if (!updated) {
        Toast.show({
          type: "error",
          text1: "Failed to update reply.",
        });
        return;
      }

      Toast.show({
        type: "success",
        text1: "Reply updated successfully.",
      });

      refetchReplies();
    } catch (error) {
      console.log("UPDATE REPLY ERROR:", error);

      Toast.show({
        type: "error",
        text1: "Failed to update reply.",
        text2: "Please try again.",
      });
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="relative h-[5rem] flex-row items-center justify-center border-b border-black/10 px-5">
          <Pressable
            onPress={() => router.back()}
            className="absolute left-5 h-10 w-10 rounded-full bg-gray-100 items-center justify-center"
          >
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>

          <Text className="text-xl font-editorialMedium capitalize tracking-tight text-dark-primary text-center">
            Discussion
          </Text>
        </View>

        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" />
          <P className="mt-3 text-sm text-gray-500">Loading discussion...</P>
        </View>
      </SafeAreaView>
    );
  }

  if (!post) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="relative h-[5rem] flex-row items-center justify-center border-b border-black/10 px-5">
          <Pressable
            onPress={() => router.back()}
            className="absolute left-5 h-10 w-10 rounded-full bg-gray-100 items-center justify-center"
          >
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>

          <Text className="text-xl font-editorialMedium capitalize tracking-tight text-dark-primary text-center">
            Discussion
          </Text>
        </View>

        <View className="flex-1 items-center justify-center px-5">
          <SadImage width={180} height={180} />
          <P className="mt-4 text-center !text-lg !text-dark-primary !font-editorialMedium">
            Discussion not found.
          </P>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="relative h-[5rem] flex-row items-center justify-center border-b border-black/10 px-5">
        <Pressable
          onPress={() => router.back()}
          className="absolute left-5 h-10 w-10 rounded-full bg-gray-100 items-center justify-center"
        >
          <Ionicons name="arrow-back" size={22} color="#111" />
        </Pressable>

        <Text className="text-xl font-editorialMedium capitalize tracking-tight text-dark-primary text-center">
          Discussion
        </Text>

        {isFetching && !isLoading ? (
          <View className="absolute right-5">
            <ActivityIndicator size="small" />
          </View>
        ) : null}
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <FlatList
          className="flex-1"
          data={replies}
          keyExtractor={(item) => item._id}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: 20,
            paddingBottom: 130,
          }}
          onEndReached={handleLoadMoreReplies}
          onEndReachedThreshold={0.4}
          ListHeaderComponent={
            <>
              <DiscussionPostCard
                post={post}
                onUpvotePress={handlePostUpvote}
              />

              <View className="mt-2 mb-2">
                <P className="!text-lg !font-editorialMedium tracking-tight !text-dark-primary">
                  Replies
                </P>
              </View>
            </>
          }
          renderItem={({ item }) => (
            <DiscussionReplyCard
              reply={item}
              onUpvotePress={handleReplyUpvote}
              onDeletePress={handleDeleteReply}
              onUpdatePress={handleUpdateReply}
              isDeleting={deleteDiscussionReply.isPending}
              isUpdating={updateDiscussionReply.isPending}
              isUpvoting={toggleDiscussionReplyUpvote.isPending}
              isBlocked={isBlocked}
              isMuted={isMuted}
            />
          )}
          ListEmptyComponent={
            isRepliesLoading ? (
              <View className="py-10 items-center justify-center">
                <ActivityIndicator />
                <P className="mt-3 text-sm text-gray-500">Loading replies...</P>
              </View>
            ) : (
              <View className="rounded-2xl bg-gray-50 p-5 flex flex-col items-center gap-y-[1.5rem]">
                <SadImage width={192} height={192} />

                <P className="text-center !text-md !text-dark-primary !font-editorialMedium tracking-tight">
                  No replies yet. Be the first to reply.
                </P>
              </View>
            )
          }
          ListFooterComponent={
            isFetchingNextPage ? (
              <View className="py-5 items-center justify-center">
                <ActivityIndicator />
              </View>
            ) : null
          }
        />

        <View className="absolute bottom-0 left-0 right-0 border-t border-black/10 bg-white px-5 py-4">
          <View className="flex-row items-end gap-3">
            <TextInput
              ref={replyInputRef}
              value={reply}
              onChangeText={setReply}
              placeholder="Write a reply..."
              placeholderTextColor="rgba(0,0,0,0.45)"
              multiline
              editable={!isSubmittingReply}
              className="max-h-[7rem] flex-1 rounded-2xl bg-light-secondary px-4 py-3 text-base text-light-text font-saansRegular"
            />

            <Pressable
              onPress={handleSubmitReply}
              disabled={!reply.trim() || isSubmittingReply}
              className={`h-12 w-12 rounded-full items-center justify-center ${
                reply.trim() && !isSubmittingReply
                  ? "bg-light-primary"
                  : "bg-gray-300"
              }`}
            >
              {isSubmittingReply ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="send" size={20} color="#fff" />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
