import React, { useCallback, useMemo, useState } from "react";
import { Alert, Image, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import TabItems from "@/components/ui/TabItems";
import BottomSelectModal, {
  BottomSelectOption,
} from "@/components/ui/BottomSelectModal";
import {
  DiscussionPost,
  DiscussionPostCard,
} from "@/components/Cards/DiscussionPost";
import { P } from "@/components/ui/Typography";
import SadImage from "@/assets/images/sad.svg";
import { useRouter } from "expo-router";
import Toast from "react-native-toast-message";
import {
  useDeleteDiscussionPost,
  useToggleDiscussionPostUpvote,
} from "@/lib/api/discussion/discussion.hook";

const tabs = [
  { id: "new", label: "New" },
  { id: "my_questions", label: "My Questions" },
  { id: "unanswered", label: "Unanswered Questions" },
];

type TabId = "new" | "my_questions" | "unanswered";
type DiscussionCategory = "all" | "academic" | "non_academic";

type Props = {
  batchSlug?: string;
  posts: DiscussionPost[];
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  category: DiscussionCategory;
  onOpenCategory: () => void;
  isBlocked?: boolean;
  isMuted?: boolean;
};

export default function DiscussionTabs({
  batchSlug,
  posts,
  activeTab,
  onTabChange,
  category,
  onOpenCategory,
  isBlocked,
  isMuted,
}: Props) {
  const router = useRouter();

  const deleteDiscussionPost = useDeleteDiscussionPost(batchSlug);
  const isDeleting = deleteDiscussionPost.isPending;

  const toggleDiscussionPostUpvote = useToggleDiscussionPostUpvote(batchSlug);

  const handleTabChange = useCallback(
    (tabId: string) => {
      onTabChange(tabId as TabId);
    },
    [onTabChange],
  );

  const visiblePosts = posts;

  const handleOpenDiscussion = useCallback(
    (post: DiscussionPost) => {
      router.push({
        pathname: "/discussions/[discussionId]",
        params: {
          discussionId: post._id,
          slug: batchSlug,
        },
      });
    },
    [router, batchSlug],
  );

  const handleReplyPress = useCallback(
    (post: DiscussionPost) => {
      router.push({
        pathname: "/discussions/[discussionId]",
        params: {
          discussionId: post._id,
          slug: batchSlug,
          focusReply: "1",
        },
      });
    },
    [router, batchSlug],
  );

  const handleUpdatePress = useCallback(
    (post: DiscussionPost) => {
      if (!batchSlug) {
        Toast.show({
          type: "error",
          text1: "Batch ID is missing.",
        });
        return;
      }

      router.push({
        pathname: "/discussions/form",
        params: {
          slug: batchSlug,
          discussionId: post._id,
        },
      });
    },
    [router, batchSlug],
  );

  const handleDeletePress = useCallback(
    (post: DiscussionPost) => {
      if (!batchSlug) {
        Toast.show({
          type: "error",
          text1: "Batch ID is missing.",
        });
        return;
      }

      Alert.alert(
        "Delete Discussion",
        "Are you sure you want to delete this discussion? This action cannot be undone.",
        [
          {
            text: "Cancel",
            style: "cancel",
          },
          {
            text: "Delete",
            style: "destructive",
            onPress: async () => {
              try {
                const deleted = await deleteDiscussionPost.mutateAsync(
                  post._id,
                );

                if (!deleted) {
                  Toast.show({
                    type: "error",
                    text1: "Failed to delete discussion.",
                  });
                  return;
                }

                Toast.show({
                  type: "success",
                  text1: "Discussion deleted successfully.",
                });
              } catch (error) {
                console.log("DELETE DISCUSSION ERROR:", error);

                Toast.show({
                  type: "error",
                  text1: "Failed to delete discussion.",
                  text2: "Please try again.",
                });
              }
            },
          },
        ],
      );
    },
    [batchSlug, deleteDiscussionPost],
  );

  const handlePostUpvote = useCallback(
    async (post: DiscussionPost) => {
      if (!batchSlug) {
        Toast.show({
          type: "error",
          text1: "Batch ID is missing.",
        });
        return;
      }

      try {
        const success = await toggleDiscussionPostUpvote.mutateAsync(post._id);

        if (!success) {
          Toast.show({
            type: "error",
            text1: "Failed to update upvote.",
          });
        }
      } catch (error) {
        console.log("TOGGLE DISCUSSION POST UPVOTE ERROR:", error);

        Toast.show({
          type: "error",
          text1: "Failed to update upvote.",
          text2: "Please try again.",
        });
      }
    },
    [batchSlug, toggleDiscussionPostUpvote],
  );

  return (
    <View className="mt-6">
      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={onOpenCategory}
          className="shrink-0 w-[3rem] aspect-square rounded-full bg-gray-200 items-center justify-center"
        >
          <Ionicons name="grid-outline" size={22} color="#111" />
        </Pressable>

        <View className="flex-1">
          <TabItems
            items={tabs}
            activeId={activeTab}
            onChange={handleTabChange}
          />
        </View>
      </View>

      <View className="mt-[1rem]">
        {activeTab === "new" && (
          <NewQuestions batchSlug={batchSlug} category={category} />
        )}

        {activeTab === "my_questions" && (
          <MyQuestions batchSlug={batchSlug} category={category} />
        )}

        {activeTab === "unanswered" && (
          <UnansweredQuestions batchSlug={batchSlug} category={category} />
        )}
      </View>

      <View className="mt-[2.5rem] mb-[2.5rem]">
        {visiblePosts.length > 0 ? (
          visiblePosts.map((post) => (
            <DiscussionPostCard
              key={post._id}
              post={post}
              onOpenPress={handleOpenDiscussion}
              onReplyPress={handleReplyPress}
              onUpdatePress={handleUpdatePress}
              onDeletePress={handleDeletePress}
              onUpvotePress={handlePostUpvote}
              isBlocked={isBlocked}
              isMuted={isMuted}
            />
          ))
        ) : (
          <EmptyDiscussionState activeTab={activeTab} />
        )}
      </View>
    </View>
  );
}

type DiscussionTabProps = {
  batchSlug?: string;
  category: DiscussionCategory;
};

function NewQuestions({ batchSlug, category }: DiscussionTabProps) {
  return <View>{/* Fetch latest posts using batchSlug and category */}</View>;
}

function MyQuestions({ batchSlug, category }: DiscussionTabProps) {
  return <View>{/* Fetch my questions using batchSlug and category */}</View>;
}

function UnansweredQuestions({ batchSlug, category }: DiscussionTabProps) {
  return (
    <View>{/* Fetch unanswered questions using batchSlug and category */}</View>
  );
}

function EmptyDiscussionState({ activeTab }: { activeTab: TabId }) {
  const message =
    activeTab === "my_questions"
      ? "You have not posted any questions yet."
      : activeTab === "unanswered"
        ? "No unanswered questions found."
        : "No discussions found.";

  return (
    <View className="rounded-2xl bg-gray-50 p-5 flex flex-col items-center gap-y-[1.5rem]">
      <SadImage width={192} height={192} />
      <P className="text-center !text-xl !text-dark-primary !font-editorialMedium tracking-tight">
        {message}
      </P>
    </View>
  );
}
