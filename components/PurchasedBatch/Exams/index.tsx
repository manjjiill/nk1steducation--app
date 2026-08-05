import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { FlatList } from "react-native-gesture-handler";
import { PageBanner } from "../../ui/PageBanner";
import FolderCard from "../../Cards/Folder";
import ExamsList from "./ExamsList";
import { ExamGroup } from "../../../lib/api/exam/exam.type";
import { useLocalSearchParams } from "expo-router";
import { usePublicBatch } from "../../../lib/api/batch/batch.hook";
import { usePublicBatchExams } from "../../../lib/api/exam/exam.hook";
import NoResults from "../../ui/NoResults";

type ExamFolder = {
  id: string;
  title: string;
  color: string;
  group: ExamGroup;
};

const folderColors = ["#F472B6", "#60A5FA", "#34D399", "#FBBF24", "#A78BFA"];

const Exams = () => {
  const { slug } = useLocalSearchParams();

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const { batch, isLoadingBatch } = usePublicBatch(batchSlug);

  const { examsGroup, isLoadingExams, errorExams } = usePublicBatchExams(
    batch?._id,
    {
      page: 1,
      limit: 10,
    },
  );

  const [selectedExam, setSelectedExam] = useState<ExamFolder | null>(null);

  const examFolders: ExamFolder[] = useMemo(() => {
    return examsGroup.map((group, index) => {
      const title = group.category?.name ?? "Uncategorized";

      return {
        id: String(group.category?._id || group._id || title || index),
        title,
        color: folderColors[index % folderColors.length],
        group,
      };
    });
  }, [examsGroup]);

  const isLoading = isLoadingBatch || isLoadingExams;

  return (
    <View className="bg-white flex-1">
      <FlatList
        data={examFolders}
        keyExtractor={(item) => item.id}
        numColumns={1}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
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
          ) : errorExams ? (
            <View className="pt-[5rem]">
              <NoResults
                icon={require("../../../assets/icons/3d/exam.webp")}
                title="Could not load exams"
                description="Something went wrong while loading exams."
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
              count={item.group.exams.length}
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
      />
    </View>
  );
};

export default Exams;
