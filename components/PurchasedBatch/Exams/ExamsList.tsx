import React, { useMemo } from "react";
import ExamMetaItem from "./ExamMetaItem";
import BottomSheet from "../../ui/BottomSheet";
import NoResults from "../../ui/NoResults";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Exam } from "../../../lib/api/exam/exam.type";
import { useInfinitePublicBatchExams } from "../../../lib/api/exam/exam.hook";
import { formatDateTime, getDuration } from "./utils";

type ExamFolder = {
  id: string;
  title: string;
  color: string;
  publishedExamCount: number;
};

type Props = {
  visible: boolean;
  exam: ExamFolder | null;
  batchId: string;
  batchSlug: string;
  onClose: () => void;
};

const ExamBottomSheet: React.FC<Props> = ({
  visible,
  exam,
  batchId,
  batchSlug,
  onClose,
}) => {
  const router = useRouter();

  const {
    examsGroup,
    isLoadingExams,
    errorExams,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetchExams,
  } = useInfinitePublicBatchExams(
    batchId,
    {
      limit: 10,
      category: exam?.id,
    },
    exam?.publishedExamCount,
    visible && Boolean(exam),
  );

  const exams = useMemo(() => {
    const uniqueExams = new Map<string, Exam>();

    for (const group of examsGroup) {
      for (const item of group.exams ?? []) {
        if (item._id) {
          uniqueExams.set(item._id, item);
        }
      }
    }

    return Array.from(uniqueExams.values());
  }, [examsGroup]);

  const handleLoadMore = () => {
    if (!hasNextPage || isFetchingNextPage) {
      return;
    }

    void fetchNextPage();
  };

  const handleStartExam = (selectedExam: Exam) => {
    if (!selectedExam._id || !batchSlug) {
      return;
    }

    router.push(
      `/batches/details/${batchSlug}/exams/${selectedExam._id}` as any,
    );

    requestAnimationFrame(() => {
      onClose();
    });
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} heightPercent={92}>
      <View className="px-6 pt-[2.25rem] mb-[1.5rem]">
        <Text className="text-4xl font-editorialRegular text-black capitalize tracking-tight">
          {exam?.title ?? "Exams"}
        </Text>

        <Text className="mt-2 text-base font-saansRegular text-gray-500">
          Select an exam to begin your test.
        </Text>
      </View>

      <FlatList
        className="flex-1"
        data={exams}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 32,
          paddingBottom: 40,
          marginTop: 10,
        }}
        showsVerticalScrollIndicator={false}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        ItemSeparatorComponent={() => <View className="h-7" />}
        renderItem={({ item }) => (
          <Pressable onPress={() => handleStartExam(item)}>
            <View className="rounded-2xl bg-gray-100 px-5 py-5">
              <Text className="text-xl font-editorialMedium tracking-tight text-light-primary">
                {item.title}
              </Text>

              <View className="mt-5 flex-row flex-wrap gap-y-5">
                <ExamMetaItem
                  icon="event"
                  label="Start date"
                  value={formatDateTime(item.startAt)}
                />

                <ExamMetaItem
                  icon="schedule"
                  label="Duration"
                  value={getDuration(item)}
                />

                <ExamMetaItem
                  icon="emoji-events"
                  label="Marks"
                  value={`${item.totalMarks ?? 0} marks`}
                />

                <ExamMetaItem
                  icon="quiz"
                  label="Questions"
                  value={`${item.totalQuestions ?? 0} questions`}
                />

                {item.endAt ? (
                  <ExamMetaItem
                    icon="event-available"
                    label="End date"
                    value={formatDateTime(item.endAt)}
                  />
                ) : null}
              </View>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          isLoadingExams ? (
            <View className="items-center justify-center py-20">
              <ActivityIndicator />
            </View>
          ) : errorExams ? (
            <View className="pt-[3rem]">
              <NoResults
                icon={require("../../../assets/icons/3d/no-result.webp")}
                title="Could not load exams"
                description="Check your internet connection and try again."
                actionLabel="Try again"
                onAction={() => void refetchExams()}
              />
            </View>
          ) : (
            <View className="pt-[3rem]">
              <NoResults
                icon={require("../../../assets/icons/3d/no-result.webp")}
                title="No exams found"
                description="There are no exams in this category."
              />
            </View>
          )
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View className="items-center justify-center py-7">
              <ActivityIndicator />
            </View>
          ) : !hasNextPage && exams.length > 0 ? (
            <Text className="py-7 text-center font-saansMedium text-sm text-gray-500">
              You have reached the end.
            </Text>
          ) : null
        }
      />
    </BottomSheet>
  );
};

export default ExamBottomSheet;
