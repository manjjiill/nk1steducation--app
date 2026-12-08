import { BackButton } from "@/components/ui/StickyBackButton";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  findNodeHandle,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import {
  DiscussionPost,
  DiscussionPostCard,
} from "@/components/Cards/DiscussionPost";
import { P } from "@/components/ui/Typography";
import DiscussionReplyCard, {
  DiscussionReply,
} from "@/components/Cards/DiscussionReply";
import SadImage from "@/assets/images/sad.svg";
import { PullToRefreshFlatList } from "@/components/ui/PullToRefresh";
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
import type {
  DiscussionImageInput,
  DiscussionReply as DiscussionReplyData,
  UpdateDiscussionReplyInput,
} from "@/lib/api/discussion/discussion.type";
import { getApiErrorMessage } from "@/lib/api/client";
import { useReplyImagePicker } from "@/hooks/useReplyImagePicker";
import { REPLY_IMAGE_HINT } from "@/utils/replyImage";
import { ReplyImageThumbnail } from "@/components/Cards/DiscussionReplyImage";
import Toast from "react-native-toast-message";

// The server needs a moment before a reply created with an image shows up in
// the replies list, so the list is refetched once more after that.
const REPLY_CATCH_UP_DELAY_MS = 3000;

const toReplyCard = (reply: DiscussionReplyData): DiscussionReply => ({
  _id: reply._id,
  content: reply.content,
  imageUrl: reply.imageUrl ?? null,
  createdAt: reply.createdAt,
  upvoteCount: reply.upvoteCount ?? 0,
  isUpvoted: reply.isUpvoted ?? false,
  user: {
    name: reply.author?.name ?? "Unknown User",
    avatarUrl: reply.author?.photo ?? null,
  },
  isOwner: reply.isOwner ?? false,
});

export default function DiscussionDetails() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { discussionId, slug, focusReply } = useLocalSearchParams();

  const postId = Array.isArray(discussionId) ? discussionId[0] : discussionId;
  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const {
    data: restrictionStatus,
    isLoading: isRestrictionLoading,
    refetch: refetchRestrictionStatus,
  } = useMyDiscussionRestrictionStatus(batchSlug);

  const isMuted =
    restrictionStatus?.restricted && restrictionStatus.type === "mute";

  const isBlocked =
    restrictionStatus?.restricted && restrictionStatus.type === "block";

  const canParticipate = !isMuted && !isBlocked;

  const replyInputRef = useRef<TextInput>(null);
  const repliesListRef = useRef<FlatList<DiscussionReply>>(null);
  const focusedEditInputRef = useRef<TextInput | null>(null);
  const editScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollToEditInput = useCallback(() => {
    if (editScrollTimerRef.current) clearTimeout(editScrollTimerRef.current);
    editScrollTimerRef.current = setTimeout(() => {
      const input = focusedEditInputRef.current;
      if (!input?.isFocused()) return;
      const handle = findNodeHandle(input);
      if (handle !== null) {
        repliesListRef.current
          ?.getScrollResponder()
          ?.scrollResponderScrollNativeHandleToKeyboard(handle, 120, true);
      }
    }, 100);
  }, []);
  const handleEditInputFocus = useCallback(
    (input: TextInput) => {
      focusedEditInputRef.current = input;
      scrollToEditInput();
    },
    [scrollToEditInput],
  );
  useEffect(() => {
    const keyboard = Keyboard.addListener("keyboardDidShow", scrollToEditInput);
    return () => {
      keyboard.remove();
      if (editScrollTimerRef.current) clearTimeout(editScrollTimerRef.current);
    };
  }, [scrollToEditInput]);
  const initialWindowHeightRef = useRef(Dimensions.get("window").height);

  const [reply, setReply] = useState("");
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const handleReplyEditingChange = useCallback(
    (replyId: string, editing: boolean) => {
      setEditingReplyId((current) =>
        editing ? replyId : current === replyId ? null : current,
      );
    },
    [],
  );
  const [replyImage, setReplyImage] = useState<DiscussionImageInput | null>(
    null,
  );
  // Replies this screen created that the list has not returned yet.
  const [justPostedReplies, setJustPostedReplies] = useState<DiscussionReply[]>(
    [],
  );
  const catchUpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { pickImage, isPicking } = useReplyImagePicker();
  const [androidKeyboardInset, setAndroidKeyboardInset] = useState(0);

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
  const canSendReply =
    Boolean(reply.trim()) && !isSubmittingReply && !isPicking;

  useEffect(() => {
    if (Platform.OS !== "android") {
      return;
    }

    const showSubscription = Keyboard.addListener(
      "keyboardDidShow",
      (event) => {
        const windowHeight = Dimensions.get("window").height;
        const keyboardOverlap = Math.max(0, event.endCoordinates.height);

        // With adjustResize the activity is already shortened to the
        // keyboard top. Only add a manual inset when edge-to-edge mode leaves
        // the window at its original height.
        const windowWasResized =
          windowHeight < initialWindowHeightRef.current - 80;

        setAndroidKeyboardInset(
          windowWasResized ? 0 : Math.max(0, keyboardOverlap - insets.bottom),
        );
      },
    );

    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      setAndroidKeyboardInset(0);
      initialWindowHeightRef.current = Dimensions.get("window").height;
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [insets.bottom]);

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

  const serverReplies = useMemo<DiscussionReply[]>(() => {
    return (
      repliesData?.pages.flatMap((page) =>
        (page.replies ?? []).map(toReplyCard),
      ) ?? []
    );
  }, [repliesData?.pages]);

  /*
   * Replies are newest first, so a just-created reply that the server has not
   * listed yet is shown from the create response at the top. It drops out as
   * soon as the refetched list contains it.
   */
  const replies = useMemo<DiscussionReply[]>(() => {
    if (justPostedReplies.length === 0) {
      return serverReplies;
    }

    const listedIds = new Set(serverReplies.map((item) => item._id));

    const missing = justPostedReplies.filter(
      (item) => !listedIds.has(item._id),
    );

    return missing.length > 0 ? [...missing, ...serverReplies] : serverReplies;
  }, [justPostedReplies, serverReplies]);

  const handleLoadMoreReplies = () => {
    if (!hasNextPage || isFetchingNextPage) return;

    fetchNextPage();
  };

  const scheduleRepliesCatchUp = useCallback(() => {
    if (catchUpTimerRef.current) clearTimeout(catchUpTimerRef.current);

    catchUpTimerRef.current = setTimeout(() => {
      refetchReplies();
    }, REPLY_CATCH_UP_DELAY_MS);
  }, [refetchReplies]);

  useEffect(() => {
    return () => {
      if (catchUpTimerRef.current) clearTimeout(catchUpTimerRef.current);
    };
  }, []);

  const handleRefresh = useCallback(async () => {
    await Promise.all([
      refetchPost(),
      refetchReplies(),
      refetchRestrictionStatus(),
    ]);
  }, [refetchPost, refetchReplies, refetchRestrictionStatus]);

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
        discussionImage: replyImage,
      });

      if (!createdReply) {
        Toast.show({
          type: "error",
          text1: "Failed to post reply.",
        });
        return;
      }

      setReply("");
      setReplyImage(null);

      setJustPostedReplies((current) => [
        toReplyCard(createdReply),
        ...current.filter((item) => item._id !== createdReply._id),
      ]);

      scheduleRepliesCatchUp();

      // The newest reply sits at the top of the list, so show it.
      repliesListRef.current?.scrollToOffset({ offset: 0, animated: true });

      Toast.show({
        type: "success",
        text1: "Reply posted successfully.",
      });
    } catch (error) {
      // An alert rather than a toast, because toasts cut messages to one line.
      Alert.alert(
        "Failed to post reply",
        getApiErrorMessage(error, "Please try again."),
      );
    } finally {
      // Always refresh: an image upload can reach the server and still fail
      // on the way back, and that reply must not stay hidden until a reload.
      refetchReplies();
      refetchPost();
    }
  };

  const handleAttachReplyImage = async () => {
    if (!canParticipate) {
      showRestrictionToast();
      return;
    }

    const image = await pickImage();

    if (image) {
      setReplyImage(image);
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

      setJustPostedReplies((current) =>
        current.filter((item) => item._id !== selectedReply._id),
      );

      Toast.show({
        type: "success",
        text1: "Reply deleted successfully.",
      });

      refetchReplies();
      refetchPost();
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Failed to delete reply.",
        text2: "Please try again.",
      });
    }
  };

  const handleUpdateReply = async (
    selectedReply: DiscussionReply,
    input: UpdateDiscussionReplyInput,
  ) => {
    if (!canParticipate) {
      showRestrictionToast();
      return false;
    }

    if (!batchSlug || !selectedReply?._id) {
      Toast.show({
        type: "error",
        text1: "Unable to update reply.",
      });
      return false;
    }

    try {
      const updated = await updateDiscussionReply.mutateAsync({
        replyId: selectedReply._id,
        input,
      });

      if (!updated) {
        Toast.show({
          type: "error",
          text1: "Failed to update reply.",
        });
        return false;
      }

      // Keep an unlisted reply in step with the edit.
      setJustPostedReplies((current) =>
        current.map((item) =>
          item._id === selectedReply._id ? toReplyCard(updated) : item,
        ),
      );

      Toast.show({
        type: "success",
        text1: "Reply updated successfully.",
      });

      refetchReplies();
      scheduleRepliesCatchUp();
      return true;
    } catch (error) {
      // An alert rather than a toast, because toasts cut messages to one line.
      Alert.alert(
        "Failed to update reply",
        getApiErrorMessage(error, "Please try again."),
      );
      return false;
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="relative h-[5rem] flex-row items-center justify-center border-b border-black/10 px-5">
          <BackButton
            onPress={() => router.back()}
            className="absolute left-5"
          />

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
          <BackButton
            onPress={() => router.back()}
            className="absolute left-5"
          />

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
        <BackButton onPress={() => router.back()} className="absolute left-5" />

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
        style={{
          flex: 1,
          // iOS is handled by KeyboardAvoidingView. Android normally uses
          // adjustResize; this inset is only non-zero on overlay keyboards.
          paddingBottom: Platform.OS === "android" ? androidKeyboardInset : 0,
        }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        <PullToRefreshFlatList
          listRef={repliesListRef}
          onLayout={scrollToEditInput}
          style={{ flex: 1, flexShrink: 1, minHeight: 0 }}
          data={replies}
          keyExtractor={(item) => item._id}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          minimumRefreshDurationMs={900}
          indicatorTopOffset={12}
          onRefresh={handleRefresh}
          contentContainerStyle={{
            padding: 20,
            paddingBottom: editingReplyId === null ? 20 : 160,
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
              onEditingChange={handleReplyEditingChange}
              onEditInputFocus={handleEditInputFocus}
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

        {editingReplyId === null ? (
          <View
            className="border-t border-black/10 bg-white px-5 pt-4"
            style={{
              paddingBottom: Math.max(insets.bottom, 12),
            }}
          >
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
                onPress={handleAttachReplyImage}
                disabled={isSubmittingReply || isPicking}
                accessibilityRole="button"
                accessibilityLabel={
                  replyImage ? "Replace image" : "Attach image"
                }
                className={`h-12 w-12 rounded-full items-center justify-center bg-light-secondary ${
                  isSubmittingReply || isPicking ? "opacity-60" : ""
                }`}
              >
                {isPicking ? (
                  <ActivityIndicator size="small" />
                ) : (
                  <Ionicons name="image-outline" size={22} color="#374151" />
                )}
              </Pressable>

              <Pressable
                onPress={handleSubmitReply}
                disabled={!canSendReply}
                accessibilityRole="button"
                accessibilityLabel="Send reply"
                className={`h-12 w-12 rounded-full items-center justify-center ${
                  canSendReply ? "bg-light-primary" : "bg-gray-300"
                }`}
              >
                {isSubmittingReply ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons name="send" size={20} color="#fff" />
                )}
              </Pressable>
            </View>

            {replyImage ? (
              <View className="mt-3">
                <ReplyImageThumbnail
                  uri={replyImage.uri}
                  onRemove={() => setReplyImage(null)}
                  disabled={isSubmittingReply}
                />
              </View>
            ) : null}

            <P className="mt-2 text-xs !text-gray-500">{REPLY_IMAGE_HINT}</P>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
