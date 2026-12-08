import React, { useCallback, useMemo, useState } from "react";
import DiscussionTabs from "./DiscussionTabs";
import { ActivityIndicator, Pressable, View } from "react-native";
import { PageBanner } from "../../ui/PageBanner";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import { P } from "@/components/ui/Typography";
import BottomSelectModal from "@/components/ui/BottomSelectModal";
import { DiscussionPost } from "@/components/Cards/DiscussionPost";
import { useInfiniteDiscussionPosts } from "@/lib/api/discussion/discussion.hook";
import { DiscussionRestrictionStatus } from "@/lib/api/discussion/discussion.type";
import Toast from "react-native-toast-message";
import { PullToRefreshFlatList } from "@/components/ui/PullToRefresh";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type DiscussionCategory = "all" | "academic" | "non_academic";
type DiscussionTabId = "new" | "my_questions" | "unanswered";

const categoryOptions: {
  label: string;
  value: DiscussionCategory;
}[] = [
  {
    label: "All",
    value: "all",
  },
  {
    label: "Academic",
    value: "academic",
  },
  {
    label: "Non Academic",
    value: "non_academic",
  },
];

type DiscussionCategoryValue = DiscussionCategory | "all";

type Props = {
  restrictionStatus?: DiscussionRestrictionStatus | null;
  onRefreshRestrictionStatus?: () => Promise<unknown>;
};

const Discussion = ({
  restrictionStatus,
  onRefreshRestrictionStatus,
}: Props) => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { slug } = useLocalSearchParams();

  const [categoryOpen, setCategoryOpen] = useState(false);
  const [category, setCategory] = useState<DiscussionCategoryValue>("all");
  const [activeTab, setActiveTab] = useState<DiscussionTabId>("new");

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteDiscussionPosts(batchSlug, {
    limit: 2,
    type: category === "all" ? undefined : category,
    filter: activeTab,
  });

  const handleAddDiscussion = () => {
    if (isBlocked) {
      Toast.show({
        type: "error",
        text1: "You are blocked from this discussion.",
        text2: restrictionStatus?.reason,
      });
      return;
    }

    if (isMuted) {
      Toast.show({
        type: "error",
        text1: "You are muted in this discussion.",
        text2: restrictionStatus?.reason,
      });
      return;
    }

    router.push({
      pathname: "/discussions/form",
      params: {
        slug: batchSlug,
      },
    });
  };

  const posts = useMemo<DiscussionPost[]>(() => {
    const allPosts = data?.pages.flatMap((page) => page.posts) ?? [];

    return allPosts.map((post) => ({
      _id: post._id,
      type: post.type,
      content: post.content,
      imageUrl: post.imageUrl ?? null,
      createdAt: post.createdAt,
      user: {
        name: post.author?.name ?? "Unknown User",
        photo: post.author?.photo ?? "",
      },
      upvoteCount: post.upvoteCount ?? 0,
      replyCount: post.replyCount ?? 0,
      isMine: post.isOwner ?? false,
      isUpvoted: post.isUpvoted ?? false,
    }));
  }, [data?.pages]);

  const isMuted =
    restrictionStatus?.restricted && restrictionStatus.type === "mute";

  const isBlocked =
    restrictionStatus?.restricted && restrictionStatus.type === "block";

  const canParticipate = !isMuted && !isBlocked;
  const canViewDiscussion = !isBlocked;

  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  const handleRefresh = useCallback(async () => {
    await Promise.all([refetch(), onRefreshRestrictionStatus?.()]);
  }, [onRefreshRestrictionStatus, refetch]);

  return (
    <View className="bg-white flex-1">
      <PullToRefreshFlatList
        data={[{ id: "discussion-content" }]}
        keyExtractor={(item) => item.id}
        minimumRefreshDurationMs={1100}
        indicatorTopOffset={insets.top + 10}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 150 }}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.4}
        onRefresh={handleRefresh}
        renderItem={() => (
          <>
            <PageBanner
              title="Discussion"
              subtitle="Ask questions, share thoughts, and discuss with your batch"
              backHref={{
                pathname: "/batches/details/[slug]",
                params: {
                  slug: batchSlug,
                },
              }}
            />

            {restrictionStatus?.restricted ? (
              <View className="mb-4 bg-red-50 border-y border-red-100 px-4 py-3">
                <P className="text-sm tracking-tight !font-saansSemiBold text-red-600">
                  {restrictionStatus.type === "block"
                    ? "You are blocked from this discussion."
                    : "You are muted in this discussion."}
                </P>

                {restrictionStatus.reason ? (
                  <P className="mt-1 tracking-tight text-xs text-red-500">
                    Reason: {restrictionStatus.reason}
                  </P>
                ) : null}

                {restrictionStatus.expiresAt ? (
                  <P className="mt-1 tracking-tight text-xs text-red-500">
                    Expires at:{" "}
                    {new Date(restrictionStatus.expiresAt).toLocaleString()}
                  </P>
                ) : null}
              </View>
            ) : null}

            <View className="px-5">
              {isLoading ? (
                <View className="py-16 items-center justify-center">
                  <ActivityIndicator size="large" />
                  <P className="mt-3 text-sm text-gray-500">
                    Loading discussions...
                  </P>
                </View>
              ) : (
                <DiscussionTabs
                  batchSlug={batchSlug}
                  posts={posts}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  category={category}
                  onOpenCategory={() => setCategoryOpen(true)}
                  isBlocked={isBlocked}
                  isMuted={isMuted}
                />
              )}

              {isFetchingNextPage ? (
                <View className="py-5 items-center justify-center">
                  <ActivityIndicator />
                  <P className="mt-2 text-sm text-gray-500">
                    Loading more discussions...
                  </P>
                </View>
              ) : null}
            </View>
          </>
        )}
      />

      {canParticipate ? (
        <Pressable
          onPress={handleAddDiscussion}
          className="absolute bottom-[9rem] right-6 h-[3.75rem] w-[3.75rem] rounded-full bg-light-primary items-center justify-center shadow-lg"
        >
          <Ionicons name="add" size={30} color="#fff" />
        </Pressable>
      ) : null}

      <BottomSelectModal
        visible={categoryOpen}
        title="Select Discussion Category"
        value={category}
        options={categoryOptions}
        onChange={setCategory}
        onClose={() => setCategoryOpen(false)}
      />
    </View>
  );
};

export default Discussion;
