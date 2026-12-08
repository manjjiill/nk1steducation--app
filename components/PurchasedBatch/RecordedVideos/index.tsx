import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { MaterialIcons } from "@expo/vector-icons";

import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@/lib/api/auth/auth.hook";
import ResumeLastPage from "@/components/Batch/ResumeLastPage";

import { PageBanner } from "../../ui/PageBanner";
import NoResults from "../../ui/NoResults";

import CategoryExplorer from "../../Category/CategoryExplorer";

import RecordedVideosAllView from "./RecordedVideosAllView";

import { useBatchContent } from "../../../lib/api/batch/batch.hook";

import type { RecordedClass } from "../../../lib/api/batch/batch.type";

import type { Category } from "../../../lib/api/category/category.type";

import type { RecordedVideoSubjectSection } from "./RecordedVideoAccordion";

import { getYoutubeVideoId } from "../../../utils";
import { PullToRefreshFlatList } from "../../ui/PullToRefresh";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

type CategorizedRecordedClass = RecordedClass & {
  categoryId: string;
};

const RecordedVideos = () => {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { slug, recordedClassId } = useLocalSearchParams();

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;
  const userId = useAuth().user?._id;

  /** Set when the screen was opened from a "new recorded class" notification. */
  const targetRecordedClassId =
    (Array.isArray(recordedClassId) ? recordedClassId[0] : recordedClassId) ||
    null;

  const {
    batchContent,
    isLoadingBatchContent,
    isFetchingBatchContent,
    isRefetchingBatchContent,
    errorBatchContent,
    refetchBatchContent,
  } = useBatchContent(batchSlug, "recordedClasses");

  /**
   * Used for "View all videos"
   * bottom sheet.
   */
  const [selectedSubject, setSelectedSubject] =
    useState<RecordedVideoSubjectSection | null>(null);

  const [isViewingCategory, setIsViewingCategory] = useState(false);

  useFocusEffect(
    useCallback(() => {
      return () => {
        setSelectedSubject(null);
      };
    }, []),
  );

  /**
   * ============================================
   * CATEGORY / FOLDER DATA
   * ============================================
   *
   * Important:
   *
   * Keep:
   * - parent
   * - depth
   * - sortOrder
   *
   * Do NOT turn the API response into only:
   *
   * {
   *   id,
   *   title,
   *   videos
   * }
   *
   * because doing so destroys the hierarchy.
   */
  const videoCategories = useMemo<Category[]>(() => {
    return (
      batchContent?.recordedClasses?.map((subject) => ({
        _id: String(subject._id),

        name: subject.name,

        normalizedName: subject.normalizedName,

        parent: subject.parent ? String(subject.parent) : null,

        depth: subject.depth ?? 0,

        sortOrder: subject.sortOrder ?? 0,

        course: subject.course ? String(subject.course) : null,

        batch: subject.batch ? String(subject.batch) : null,

        createdAt: subject.createdAt,

        updatedAt: subject.updatedAt,
      })) ?? []
    );
  }, [batchContent?.recordedClasses]);

  /**
   * ============================================
   * ALL RECORDED VIDEOS
   * ============================================
   *
   * The endpoint already groups every video under its category. Preserve that
   * category ID because older records do not always include video.subject.
   */
  const recordedVideos = useMemo<CategorizedRecordedClass[]>(() => {
    return (
      batchContent?.recordedClasses?.flatMap((subject) => {
        if (!Array.isArray(subject.recordedClasses)) {
          return [];
        }

        const categoryId = String(subject._id);

        return subject.recordedClasses
          .filter((video): video is RecordedClass => Boolean(video?._id))
          .map((video) => ({
            ...video,
            categoryId,
          }));
      }) ?? []
    );
  }, [batchContent?.recordedClasses]);

  const hasVideos = recordedVideos.length > 0;

  const getVideoCategoryId = (video: CategorizedRecordedClass) =>
    video.categoryId;

  /**
   * Open a recorded class.
   */
  const openVideo = (video: RecordedClass) => {
    const videoId = getYoutubeVideoId(video.videoUrl);

    if (!videoId) {
      // The tap used to do nothing at all when the link could not be read.
      Toast.show({
        type: "error",
        text1: "This video cannot be played",
        text2: "Its link is not valid. Please tell your teacher.",
      });
      return;
    }

    router.push({
      pathname: "/video-player",

      params: {
        title: video.title,
        videoId,
      },
    });
  };

  /*
   * Opened from a notification: play the named video as soon as it is known.
   * Batch content is served from cache, and a video that was only just
   * published is usually missing from it, so one refetch is allowed before
   * giving up and leaving the user on the list.
   */
  const refetchedForTargetRef = useRef<string | null>(null);

  useEffect(() => {
    if (
      !targetRecordedClassId ||
      isLoadingBatchContent ||
      isFetchingBatchContent
    ) {
      return;
    }

    const video = recordedVideos.find(
      (item) => String(item._id) === targetRecordedClassId,
    );

    if (!video && refetchedForTargetRef.current !== targetRecordedClassId) {
      refetchedForTargetRef.current = targetRecordedClassId;
      void refetchBatchContent();
      return;
    }

    refetchedForTargetRef.current = null;

    // Consumed, so returning to this screen does not reopen the player.
    router.setParams({ recordedClassId: undefined });

    if (!video) {
      Toast.show({
        type: "info",
        text1: "Video not available",
        text2: "It may have been moved or removed. Browse the list below.",
      });

      return;
    }

    openVideo(video);
    // `openVideo` only reads the router, which is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    targetRecordedClassId,
    isLoadingBatchContent,
    isFetchingBatchContent,
    recordedVideos,
    refetchBatchContent,
    router,
  ]);

  return (
    <View className="flex-1 bg-white">
      <PullToRefreshFlatList
        data={["recorded-videos"]}
        keyExtractor={(item) => item}
        minimumRefreshDurationMs={1100}
        indicatorTopOffset={insets.top + 10}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 120,
          flexGrow: 1,
        }}
        onRefresh={async () => {
          await refetchBatchContent();
        }}
        renderItem={() => (
          <>
            <PageBanner
              title="Recorded Videos"
              subtitle="Watch recorded lectures anytime at your own pace"
              showBack={!isViewingCategory}
              backHref={{
                pathname: "/batches/details/[slug]",

                params: {
                  slug: batchSlug,
                },
              }}
            />

            {isLoadingBatchContent ? (
              <View className="items-center justify-center py-20">
                <ActivityIndicator />
              </View>
            ) : errorBatchContent && !batchContent ? (
              <View className="pt-[5rem]">
                <NoResults
                  icon={require("../../../assets/icons/3d/recorded-videos.webp")}
                  title="Could not load recorded videos"
                  description="Check your connection and try loading the videos again."
                  actionLabel="Try Again"
                  isActionLoading={isRefetchingBatchContent}
                  onAction={() => void refetchBatchContent()}
                />
              </View>
            ) : hasVideos ? (
              <View className="px-5 pt-8">
                {/* Hidden inside a category, where it would sit above a list. */}
                {userId && batchSlug && !isViewingCategory ? (
                  <ResumeLastPage
                    userId={userId}
                    slug={batchSlug}
                    scope="videos"
                    className="mb-6"
                  />
                ) : null}

                <CategoryExplorer<CategorizedRecordedClass>
                  resetOnLeave
                  categories={videoCategories}
                  onFocusedViewChange={setIsViewingCategory}
                  content={{
                    items: recordedVideos,

                    singularLabel: "Recorded Video",

                    pluralLabel: "Recorded Videos",

                    previewLimit: 3,

                    viewAllLabel: "View all videos",

                    getItemKey: (video) => video._id,

                    getCategoryId: getVideoCategoryId,

                    /**
                     * Actual video card.
                     */
                    renderItem: (video) => (
                      <Pressable
                        onPress={() => openVideo(video)}
                        className="flex-row items-center gap-x-4 rounded-xl border border-black/[.05] bg-white px-4 py-4 active:opacity-75"
                      >
                        <View className="h-11 w-11 items-center justify-center rounded-full bg-light-primary/10">
                          <MaterialIcons
                            name="play-arrow"
                            size={26}
                            color="#111827"
                          />
                        </View>

                        <View className="flex-1">
                          <Text
                            numberOfLines={2}
                            className="text-base font-saansMedium tracking-tight text-light-primary"
                          >
                            {video.title}
                          </Text>

                          <Text className="mt-1 text-[.675rem] font-saansMedium uppercase tracking-tight text-gray-600">
                            Recorded Class
                          </Text>
                        </View>

                        <MaterialIcons
                          name="chevron-right"
                          size={24}
                          color="#9CA3AF"
                        />
                      </Pressable>
                    ),

                    /**
                     * Existing View All
                     * bottom sheet.
                     */
                    onViewAll: (category, categoryVideos) => {
                      setSelectedSubject({
                        id: category._id,

                        title: category.name,

                        videos: categoryVideos,
                      });
                    },
                  }}
                />
              </View>
            ) : (
              <View className="pt-[5rem]">
                <NoResults
                  icon={require("../../../assets/icons/3d/recorded-videos.webp")}
                  title="No results found"
                  description="This batch doesn't have any recorded videos."
                  backButton
                  backHref={{
                    pathname: "/batches/details/[slug]",

                    params: {
                      slug: batchSlug,
                    },
                  }}
                />
              </View>
            )}
          </>
        )}
      />

      <RecordedVideosAllView
        visible={!!selectedSubject}
        onClose={() => setSelectedSubject(null)}
        title={selectedSubject?.title ?? ""}
        items={selectedSubject?.videos ?? []}
      />
    </View>
  );
};

export default RecordedVideos;
