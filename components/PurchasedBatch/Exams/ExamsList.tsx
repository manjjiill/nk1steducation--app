import React from "react";
import ExamMetaItem from "./ExamMetaItem";
import BottomSheet from "../../ui/BottomSheet";
import NoResults from "../../ui/NoResults";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../../ui/Button";
import { Exam, ExamGroup } from "../../../lib/api/exam/exam.type";
import { formatDateTime, getDuration } from "./utils";

type ExamFolder = {
  id: string;
  title: string;
  color: string;
  group: ExamGroup;
};

type Props = {
  visible: boolean;
  exam: ExamFolder | null;
  batchSlug: string;
  onClose: () => void;
};

const ExamBottomSheet: React.FC<Props> = ({
  visible,
  exam,
  batchSlug,
  onClose,
}) => {
  const router = useRouter();

  const exams = exam?.group?.exams ?? [];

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

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 32,
          paddingBottom: 40,
          marginTop: 10,
          rowGap: 28,
        }}
        showsVerticalScrollIndicator={false}
      >
        {exams.length > 0 ? (
          exams.map((item) => (
            <Pressable onPress={() => handleStartExam(item)} key={item._id}>
              <View
                key={item._id}
                className="rounded-2xl bg-gray-100 px-5 py-5"
              >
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
          ))
        ) : (
          <View className="pt-[3rem]">
            <NoResults
              icon={require("../../../assets/icons/3d/no-result.webp")}
              title="No exams found"
              description="There are no exams in this category."
            />
          </View>
        )}
      </ScrollView>
    </BottomSheet>
  );
};

export default ExamBottomSheet;
