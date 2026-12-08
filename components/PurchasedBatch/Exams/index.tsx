import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { PageBanner } from "../../ui/PageBanner";
import FolderCard from "../../Cards/Folder";
import ExamsList from "./ExamsList";
import { useLocalSearchParams } from "expo-router";
import { usePublicBatch } from "../../../lib/api/batch/batch.hook";
import { usePublicBatchExamCategories } from "../../../lib/api/exam/exam.hook";
import NoResults from "../../ui/NoResults";
import { PullToRefreshFlatList } from "../../ui/PullToRefresh";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ExamFolder = {
  id: string;
  title: string;
  color: string;
  publishedExamCount: number;
};

const folderColors = ["#F472B6", "#60A5FA", "#34D399", "#FBBF24", "#A78BFA"];

const Exams = () => {
  const insets = useSafeAreaInsets();
  const { slug } = useLocalSearchParams();

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const { batch, isLoadingBatch, refetchBatch } = usePublicBatch(batchSlug);

  /*
   * This screen is opened with the batch id in the route. Use it right away
   * so the exam folders load alongside the batch, not after it.
   */
  const batchId =
    batchSlug && /^[a-f\d]{24}$/i.test(batchSlug) ? batchSlug : batch?._id;

  const {
    examCategories,
    isLoadingExamCategories,
    errorExamCategories,
    refetchExamCategories,
  } = usePublicBatchExamCategories(batchId);

  const [selectedExam, setSelectedExam] = useState<ExamFolder | null>(null);

  const examFolders: ExamFolder[] = useMemo(() => {
    return examCategories
      .filter((category) => category.publishedExamCount > 0)
      .map((category, index) => ({
        id: category._id,
        title: category.name || "Uncategorized",
        color: folderColors[index % folderColors.length],
        publishedExamCount: category.publishedExamCount,
      }));
  }, [examCategories]);

  const isLoading = isLoadingBatch || isLoadingExamCategories;

  const handleRefresh = useCallback(async () => {
    const refreshes: Promise<unknown>[] = [refetchBatch()];

    if (batch?._id) {
      refreshes.push(refetchExamCategories());
    }

    await Promise.all(refreshes);
  }, [batch?._id, refetchBatch, refetchExamCategories]);

  return (
    <View className="bg-white flex-1">
      <PullToRefreshFlatList
        data={examFolders}
        keyExtractor={(item) => item.id}
        minimumRefreshDurationMs={1100}
        indicatorTopOffset={insets.top + 10}
        numColumns={1}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 32,
          flexGrow: examFolders.length ? undefined : 1,
        }}
        onRefresh={handleRefresh}
        ListHeaderComponent={
          <PageBanner
            title="Exams"
            subtitle="Attempt tests, track your performance, and review results"
            backHref={{
              pathname: "/batches/details/[slug]",
              params: {
                slug: batchSlug,
              },
            }}
          />
        }
        ListEmptyComponent={
          isLoading ? (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator />
            </View>
          ) : errorExamCategories ? (
            <View className="pt-[5rem]">
              <NoResults
                icon={require("../../../assets/icons/3d/exam.webp")}
                title="Could not load exams"
                description="Check your internet connection and try again."
                actionLabel="Try again"
                onAction={() => void refetchExamCategories()}
                backButton
                backHref={{
                  pathname: "/batches/details/[slug]",
                  params: {
                    slug: batchSlug,
                  },
                }}
              />
            </View>
          ) : (
            <View className="pt-[5rem]">
              <NoResults
                icon={require("../../../assets/icons/3d/exam.webp")}
                title="No exams found"
                description="This batch doesn't have any exams yet."
                backButton
                backHref={{
                  pathname: "/batches/details/[slug]",
                  params: {
                    slug: batchSlug,
                  },
                }}
              />
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => setSelectedExam(item)}
            className="px-[10px]"
          >
            <FolderCard
              title={item.title}
              color={item.color}
              count={item.publishedExamCount}
              label="exams"
            />
          </Pressable>
        )}
      />

      <ExamsList
        visible={!!selectedExam}
        exam={selectedExam}
        onClose={() => setSelectedExam(null)}
        batchSlug={batchSlug ?? ""}
        batchId={batch?._id ?? ""}
      />
    </View>
  );
};

export default Exams;
