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
} from "react-native";
import { PageBanner } from "../../../../../../components/ui/PageBanner";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { usePublicBatchExam } from "../../../../../../lib/api/exam/exam.hook";
import { Button } from "../../../../../../components/ui/Button";
import { formatDateTime, formatDuration } from "../../../../../../utils";
import { formatExamTimer, getAttemptDeadlineMs } from "@/utils/examTimer";
import { useExamCountdown } from "@/hooks/useExamCountdown";
import { useMyExamAttempt } from "@/lib/api/exam/attempt/attempt.hook";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  BACK_BUTTON_LEFT,
  BACK_BUTTON_SIZE_CLASSNAME,
  BACK_BUTTON_TOP_GAP,
} from "@/components/ui/StickyBackButton";

/** Scroll offset after which the question navigator is pinned to the top. */
const STICKY_HEADER_SCROLL_Y = 520;

export type StickyNavigatorConfig = {
  visible: boolean;
  total: number;
  activeIndex: number;
  showExamActions?: boolean;
  /** Per question, whether it has an answer. */
  answered?: boolean[];
};

/** Its own component so only this text re-renders each second. */
function StickyExamTimer({ deadlineMs }: { deadlineMs: number }) {
  const remainingSeconds = useExamCountdown(deadlineMs);

  return (
    <View className="rounded-full bg-red-50 px-4 py-2">
      <Text className="font-saansSemiBold text-sm text-red-600">
        {formatExamTimer(remainingSeconds)}
      </Text>
    </View>
  );
}

export default function ViewExam() {
  const { slug, examId } = useLocalSearchParams();
  const batchSlug = Array.isArray(slug) ? slug[0] : slug;
  const selectedExamId = Array.isArray(examId) ? examId[0] : examId;

  const scrollRef = useRef<ScrollView | null>(null);
  const scrollYRef = useRef(0);

  const stickySelectRef = useRef<((index: number) => void) | null>(null);
  const submitExamRef = useRef<(() => void) | null>(null);

  /*
   * Only whether the page is scrolled past the banner is kept in state. The
   * exact position used to be state too, which re-rendered the whole exam on
   * every scroll frame; it now lives in `scrollYRef` alone.
   */
  const [isPastHeader, setIsPastHeader] = useState(false);
  const isPastHeaderRef = useRef(false);

  const [stickyConfig, setStickyConfig] =
    useState<StickyNavigatorConfig | null>(null);

  const { exam, isLoadingExam } = usePublicBatchExam(batchSlug, selectedExamId);

  /*
   * The same attempt the exam tab reads (one cached request), so the timer
   * in the pinned header runs to the same deadline as the one on the page.
   */
  const { data: myAttemptResponse } = useMyExamAttempt(exam?._id);

  const deadlineMs =
    myAttemptResponse?.data?.status === "started"
      ? getAttemptDeadlineMs({
          expiresAt: myAttemptResponse.data.expiresAt,
          clockOffsetMs: myAttemptResponse.clockOffsetMs,
        })
      : null;

  const hasDeadline = deadlineMs !== null;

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
          prev.answered === config.answered &&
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

          const nextIsPastHeader = y > STICKY_HEADER_SCROLL_Y;

          if (nextIsPastHeader !== isPastHeaderRef.current) {
            isPastHeaderRef.current = nextIsPastHeader;
            setIsPastHeader(nextIsPastHeader);
          }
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
            isPastHeader={isPastHeader}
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
          {/*
           * The app-wide back button is drawn above this header (16px from
           * the left, 8px below the safe area), so this row keeps its space
           * free and puts the label beside it instead of underneath it.
           */}
          <View
            className="flex-row items-center"
            style={{
              paddingLeft: BACK_BUTTON_LEFT,
              paddingTop: BACK_BUTTON_TOP_GAP,
            }}
          >
            <View
              pointerEvents="none"
              className={BACK_BUTTON_SIZE_CLASSNAME}
            />
            <Text className="ml-3 text-sm font-saansSemiBold uppercase tracking-tight text-gray-500">
              Jump to question
            </Text>
          </View>

          <View className="px-5 mt-3">
            <View className="mb-3">
              <QuestionNavigator
                showLabel={false}
                answered={stickyConfig.answered}
                total={stickyConfig.total}
                activeIndex={stickyConfig.activeIndex}
                onSelect={(index) => {
                  stickySelectRef.current?.(index);
                }}
              />
            </View>

            {stickyConfig.showExamActions ? (
              <View className="flex-row items-center justify-between pt-4 pb-4 border-t border-black/10">
                {hasDeadline && <StickyExamTimer deadlineMs={deadlineMs} />}

                <Pressable
                  onPress={() => {
                    submitExamRef.current?.();
                  }}
                  className={`rounded-full bg-light-primary px-5 py-2 ${hasDeadline ? "" : "w-full"}`}
                >
                  <Text
                    className={`font-saansSemiBold text-sm uppercase tracking-tight text-white ${hasDeadline ? "" : "text-center"}`}
                  >
                    Submit Exam
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </SafeAreaView>
      ) : null}
    </View>
  );
}
