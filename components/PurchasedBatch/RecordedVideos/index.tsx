import React, { useCallback, useMemo, useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { MaterialIcons } from "@expo/vector-icons";

import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { PageBanner } from "../../ui/PageBanner";
import NoResults from "../../ui/NoResults";

import CategoryExplorer from "../../Category/CategoryExplorer";

import RecordedVideosAllView from "./RecordedVideosAllView";

import { useBatchContent } from "../../../lib/api/batch/batch.hook";

import type { RecordedClass } from "../../../lib/api/batch/batch.type";

import type { Category } from "../../../lib/api/category/category.type";

import type { RecordedVideoSubjectSection } from "./RecordedVideoAccordion";

import { getYoutubeVideoId } from "../../../utils";

const RecordedVideos = () => {
  const router = useRouter();

  const { slug } = useLocalSearchParams();

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const { batchContent, isLoadingBatchContent, errorBatchContent } =
    useBatchContent(batchSlug, "recordedClasses");

  /**
   * Used for "View all videos"
   * bottom sheet.
   */
  const [selectedSubject, setSelectedSubject] =
    useState<RecordedVideoSubjectSection | null>(null);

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
   * CategoryExplorer will group these
   * by video.subject.
   */
  const recordedVideos = useMemo<RecordedClass[]>(() => {
    return (
      batchContent?.recordedClasses?.flatMap((subject) =>
        Array.isArray(subject.recordedClasses)
          ? subject.recordedClasses.filter((video): video is RecordedClass =>
              Boolean(video?._id),
            )
          : [],
      ) ?? []
    );
  }, [batchContent?.recordedClasses]);

  const hasVideos = recordedVideos.length > 0;

  /**
   * Support either:
   *
   * subject: "subjectId"
   *
   * or a populated subject:
   *
   * subject: {
   *   _id: "subjectId"
   * }
   */
  const getVideoCategoryId = (video: RecordedClass) => {
    if (!video.subject) {
      return null;
    }

    if (typeof video.subject === "string") {
      return video.subject;
    }

    return video.subject._id;
  };

  /**
   * Open a recorded class.
   */
  const openVideo = (video: RecordedClass) => {
    const videoId = getYoutubeVideoId(video.videoUrl);

    if (!videoId) {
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

  console.log(
    "RAW BATCH RECORDED CONTENT:",
    JSON.stringify(batchContent?.recordedClasses, null, 2),
  );

  return (
    <View className="flex-1 bg-white">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 120,
        }}
      >
        <PageBanner
          title="Recorded Videos"
          subtitle="Watch recorded lectures anytime at your own pace"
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
        ) : errorBatchContent ? (
          <View className="pt-[5rem]">
            <NoResults
              icon={require("../../../assets/icons/3d/recorded-videos.webp")}
              title="Could not load recorded videos"
              description="Something went wrong while loading recorded videos."
            />
          </View>
        ) : hasVideos ? (
          <View className="px-5 pt-8">
            <CategoryExplorer<RecordedClass>
              categories={videoCategories}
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
      </ScrollView>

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
