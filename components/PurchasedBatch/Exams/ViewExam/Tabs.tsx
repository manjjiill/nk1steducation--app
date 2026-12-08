import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import TabItems from "../../../ui/TabItems";
import ExamTab from "./Exam";
import Report from "./Report";
import Ranking from "./Ranking";
import { ScrollView } from "react-native";
import type { Exam } from "../../../../lib/api/exam/exam.type";
import { StickyNavigatorConfig } from "../../../../app/(detail)/batches/details/[slug]/exams/[examId]";
import { useMyExamAttempt } from "@/lib/api/exam/attempt/attempt.hook";
import { getAttemptDeadlineMs } from "@/utils/examTimer";

const tabs = [
  { id: "exam", label: "Exam" },
  { id: "report", label: "Report" },
  { id: "ranking", label: "Ranking" },
];

type TabId = "exam" | "report" | "ranking";

export type ExamAccessState =
  "can_give_exam" | "already_gave_exam" | "exam_unavailable";

type Props = {
  exam: Exam;
  scrollRef: React.RefObject<ScrollView | null>;
  scrollYRef: React.MutableRefObject<number>;
  /** True once the page is scrolled past the banner. */
  isPastHeader: boolean;
  onStickyConfigChange: (config: StickyNavigatorConfig | null) => void;
  onStickySelectChange: (handler: ((index: number) => void) | null) => void;
  onSubmitChange?: (handler: (() => void) | null) => void;
};

function isExamEnded(exam: Exam) {
  if (!exam.endAt) return false;

  const endTime = new Date(exam.endAt).getTime();

  if (Number.isNaN(endTime)) return false;

  return Date.now() > endTime;
}

function getExamAccessState(params: {
  exam: Exam;
  attemptStatus?: string | null;
}): ExamAccessState {
  const { exam, attemptStatus } = params;

  if (attemptStatus === "started") {
    return "can_give_exam";
  }

  if (attemptStatus === "submitted" || attemptStatus === "auto_submitted") {
    return "already_gave_exam";
  }

  if (isExamEnded(exam)) {
    return "exam_unavailable";
  }

  if (exam.status === "published" && exam.isActive) {
    return "can_give_exam";
  }

  return "exam_unavailable";
}

export default function ExamTabs({
  exam,
  scrollRef,
  scrollYRef,
  isPastHeader,
  onStickyConfigChange,
  onStickySelectChange,
  onSubmitChange,
}: Props) {
  const [activeTab, setActiveTab] = useState("exam");

  const { data: myAttemptResponse, isLoading: isLoadingMyAttempt } =
    useMyExamAttempt(exam._id);

  const attempt = myAttemptResponse?.data ?? null;

  const examState = useMemo(() => {
    const attemptStatus = myAttemptResponse?.data?.status;

    return getExamAccessState({
      exam,
      attemptStatus,
    });
  }, [exam, myAttemptResponse?.data?.status]);

  const deadlineMs = useMemo(
    () =>
      getAttemptDeadlineMs({
        expiresAt: myAttemptResponse?.data?.expiresAt,
        clockOffsetMs: myAttemptResponse?.clockOffsetMs,
      }),
    [myAttemptResponse?.data?.expiresAt, myAttemptResponse?.clockOffsetMs],
  );

  const handleTabChange = useCallback(
    (tabId: string) => {
      const nextTab = tabId as TabId;

      onStickyConfigChange(null);
      onStickySelectChange(null);
      onSubmitChange?.(null);

      setActiveTab(nextTab);
    },
    [onStickyConfigChange, onStickySelectChange, onSubmitChange],
  );

  if (isLoadingMyAttempt) {
    return (
      <View className="mt-10 flex-1 items-center justify-center">
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View className="mt-6">
      <TabItems items={tabs} activeId={activeTab} onChange={handleTabChange} />

      <View className="mt-[2.5rem]">
        {activeTab === "exam" && (
          <ExamTab
            exam={exam}
            state={examState}
            attempt={myAttemptResponse?.data ?? null}
            deadlineMs={deadlineMs}
            scrollRef={scrollRef}
            scrollYRef={scrollYRef}
            isPastHeader={isPastHeader}
            onStickyConfigChange={onStickyConfigChange}
            onStickySelectChange={onStickySelectChange}
            onSubmitChange={onSubmitChange}
          />
        )}
        {activeTab === "report" && (
          <Report
            exam={exam}
            attempt={attempt}
            state={examState}
            scrollRef={scrollRef}
            scrollYRef={scrollYRef}
            isPastHeader={isPastHeader}
            onStickyConfigChange={onStickyConfigChange}
            onStickySelectChange={onStickySelectChange}
            onSubmitChange={onSubmitChange}
          />
        )}
        {activeTab === "ranking" && (
          <Ranking exam={exam} attempt={attempt} state={examState} />
        )}
      </View>
    </View>
  );
}
