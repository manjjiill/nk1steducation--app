import ExamMetaItem from "@/components/PurchasedBatch/Exams/ExamMetaItem";
import ExamTabs from "../../../../../../components/PurchasedBatch/Exams/ViewExam/Tabs";
import NoResults from "../../../../../../components/ui/NoResults";
import QuestionNavigator from "../../../../../../components/PurchasedBatch/Exams/ViewExam/QuestionNavigator";
import {
  View,
  ScrollView,
  Text,
  ActivityIndicator,
  Pressable,
  Alert,
} from "react-native";
import { PageBanner } from "../../../../../../components/ui/PageBanner";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePublicBatchExam } from "../../../../../../lib/api/exam/exam.hook";
import { Button } from "../../../../../../components/ui/Button";
import { formatDateTime, formatDuration } from "../../../../../../utils";
import { formatExamTimer, getExamRemainingSeconds } from "@/utils/examTimer";
import { SafeAreaView } from "react-native-safe-area-context";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";

export type StickyNavigatorConfig = {
  visible: boolean;
  total: number;
  activeIndex: number;
  showExamActions?: boolean;
};

export default function ViewExam() {
  const { slug, examId } = useLocalSearchParams();
  const batchSlug = Array.isArray(slug) ? slug[0] : slug;
  const selectedExamId = Array.isArray(examId) ? examId[0] : examId;

  const scrollRef = useRef<ScrollView | null>(null);
  const scrollYRef = useRef(0);

  const stickySelectRef = useRef<((index: number) => void) | null>(null);
  const submitExamRef = useRef<(() => void) | null>(null);

  const [scrollY, setScrollY] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const [isSubmitModalVisible, setIsSubmitModalVisible] = useState(false);

  const [stickyConfig, setStickyConfig] =
    useState<StickyNavigatorConfig | null>(null);

  const { exam, isLoadingExam } = usePublicBatchExam(batchSlug, selectedExamId);

  useEffect(() => {
    if (!exam) return;

    setRemainingSeconds(
      getExamRemainingSeconds({
        endAt: exam.endAt,
        durationMinutes: exam.durationMinutes,
      }),
    );

    const interval = setInterval(() => {
      setRemainingSeconds((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [exam]);

  const handleStickyConfigChange = useCallback(
    (config: StickyNavigatorConfig | null) => {
      setStickyConfig((prev) => {
        if (!prev && !config) return prev;

        if (
          prev &&
          config &&
          prev.visible === config.visible &&
          prev.total === config.total &&
          prev.activeIndex === config.activeIndex &&
          prev.showExamActions === config.showExamActions
        ) {
          return prev;
        }

        return config;
      });
    },
    [],
  );

  const handleStickySelectChange = useCallback(
    (handler: ((index: number) => void) | null) => {
      stickySelectRef.current = handler;
    },
    [],
  );

  const handleSubmitChange = useCallback((handler: (() => void) | null) => {
    submitExamRef.current = handler;
  }, []);

  const isParamsReady = Boolean(batchSlug && selectedExamId);

  if (!isParamsReady || isLoadingExam) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator />
        <Text className="mt-3 font-saansMedium text-gray-500">
          Loading exam...
        </Text>
      </View>
    );
  }

  if (!exam) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-6">
        <NoResults
          icon={require("../../../../../../assets/icons/3d/exam.webp")}
          title="Could not load exam"
          description="Something went wrong while loading exam."
        />

        <Button
          title="Go back"
          className="mt-6"
          textClassName="!text-sm"
          onPress={() => router.back()}
        />
      </View>
    );
  }

  return (
    <View className="bg-white flex-1">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-10"
        ref={scrollRef}
        scrollEventThrottle={16}
        onScroll={(event) => {
          const y = event.nativeEvent.contentOffset.y;

          scrollYRef.current = y;
          setScrollY(y);
        }}
      >
        <PageBanner
          type="singleExam"
          backHref={`/batches/details/${batchSlug}/exams`}
        >
          <View className="mt-6">
            <Text className="text-3xl font-editorialRegular text-black/80 tracking-tight">
              {exam.title}
            </Text>

            <View className="mt-8 flex-row flex-wrap gap-y-6">
              <ExamMetaItem
                icon="event"
                label="Start date"
                value={formatDateTime(exam.startAt)}
              />
              <ExamMetaItem
                icon="schedule"
                label="Duration"
                value={formatDuration(exam.durationMinutes)}
              />
              <ExamMetaItem
                icon="emoji-events"
                label="Marks"
                value={`${exam.totalMarks}`}
              />
              <ExamMetaItem
                icon="event-available"
                label="End date"
                value={formatDateTime(exam.endAt)}
              />
            </View>
          </View>
        </PageBanner>

        <View className="px-5 pb-[7.5rem]">
          <ExamTabs
            exam={exam}
            scrollRef={scrollRef}
            scrollYRef={scrollYRef}
            scrollY={scrollY}
            onStickyConfigChange={handleStickyConfigChange}
            onStickySelectChange={handleStickySelectChange}
            onSubmitChange={handleSubmitChange}
          />
        </View>
      </ScrollView>

      {stickyConfig?.visible ? (
        <SafeAreaView
          edges={["top"]}
          className="absolute left-0 right-0 top-0 bg-white border-b border-black/10"
          style={{
            zIndex: 9999,
            elevation: 9999,
          }}
        >
          <View className="px-5">
            <View className="mb-3">
              <QuestionNavigator
                total={stickyConfig.total}
                activeIndex={stickyConfig.activeIndex}
                onSelect={(index) => {
                  stickySelectRef.current?.(index);
                }}
              />
            </View>

            {stickyConfig.showExamActions ? (
              <View className="flex-row items-center justify-between pt-4 pb-4 border-t border-black/10">
                <View className="rounded-full bg-red-50 px-4 py-2">
                  <Text className="font-saansSemiBold text-sm text-red-600">
                    {formatExamTimer(remainingSeconds)}
                  </Text>
                </View>

                <Pressable
                  onPress={() => setIsSubmitModalVisible(true)}
                  className="rounded-full bg-light-primary px-5 py-2"
                >
                  <Text className="font-saansSemiBold text-sm uppercase tracking-tight text-white">
                    Submit
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </SafeAreaView>
      ) : null}

      <ConfirmationModal
        visible={isSubmitModalVisible}
        title="Submit exam?"
        description="Are you sure you want to submit your exam?"
        confirmText="Submit"
        onConfirm={() => {
          setIsSubmitModalVisible(false);
          submitExamRef.current?.();
        }}
        onClose={() => setIsSubmitModalVisible(false)}
      />
    </View>
  );
}
