import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import { ExamAccessState } from "./Tabs";
import QuestionCard from "../../../Cards/Question";
import { useQuestionNavigation } from "../../../../hooks/useQuestionNavigation";
import QuestionNavigator from "./QuestionNavigator";
import type {
  Exam as ExamType,
  ExamQuestion,
} from "../../../../lib/api/exam/exam.type";
import NoResults from "../../../ui/NoResults";
import { StickyNavigatorConfig } from "../../../../app/(tabs)/batches/details/[slug]/exams/[examId]";
import {
  useStartExamAttempt,
  useSubmitExamAttempt,
} from "@/lib/api/exam/attempt/attempt.hook";
import { Button } from "@/components/ui/Button";
import ExamStateCard from "./ExamState";
import type { ExamAttempt } from "@/lib/api/exam/attempt/attempt.type";

// Adjust this import path to match where your ConfirmationModal is located
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";

type Props = {
  exam: ExamType;
  state: ExamAccessState;
  attempt?: ExamAttempt | null;
  scrollRef: React.RefObject<ScrollView | null>;
  scrollYRef: React.MutableRefObject<number>;
  scrollY: number;
  onStickyConfigChange: (config: StickyNavigatorConfig | null) => void;
  onStickySelectChange: (handler: ((index: number) => void) | null) => void;
  onSubmitChange?: (handler: (() => void) | null) => void;
};

function getQuestionId(question: ExamQuestion) {
  return question._id || question.id || "";
}

function normalizeOptions(question: ExamQuestion) {
  return question.options.map((option, index) => ({
    id: option._id || option.id || String(index),
    text: option.text,
  }));
}

function getCorrectOptionId(question: ExamQuestion) {
  const correctOption = question.options.find((option) => option.isCorrect);

  return (
    question.correctOptionId ||
    correctOption?._id ||
    correctOption?.id ||
    undefined
  );
}

export default function Exam({
  exam,
  attempt,
  state,
  scrollRef,
  scrollYRef,
  scrollY,
  onStickyConfigChange,
  onStickySelectChange,
  onSubmitChange,
}: Props) {
  const hasStartedAttempt = attempt?.status === "started";

  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Modal states
  const [isStartModalVisible, setIsStartModalVisible] = useState(false);
  const [isSubmitModalVisible, setIsSubmitModalVisible] = useState(false);

  const startAttemptMutation = useStartExamAttempt(exam._id);
  const submitAttemptMutation = useSubmitExamAttempt(exam._id);

  const questions = useMemo(() => {
    return [...(exam.questions ?? [])].sort((a, b) => {
      return (a.order ?? 0) - (b.order ?? 0);
    });
  }, [exam.questions]);

  const { activeQuestionIndex, handleJumpToQuestion, setQuestionRef } =
    useQuestionNavigation({
      questions,
      getQuestionId,
      scrollRef,
      scrollYRef,
      offsetTop: 170,
    });

  const isSticky =
    scrollY > 520 && state === "can_give_exam" && hasStartedAttempt;

  const handleStartExam = useCallback(() => {
    if (hasStartedAttempt || startAttemptMutation.isPending) return;
    setIsStartModalVisible(true);
  }, [hasStartedAttempt, startAttemptMutation]);

  const handleSubmitExam = useCallback(() => {
    if (!hasStartedAttempt || submitAttemptMutation.isPending) return;
    setIsSubmitModalVisible(true);
  }, [hasStartedAttempt, submitAttemptMutation]);

  const confirmStartExam = useCallback(() => {
    startAttemptMutation.mutate(undefined, {
      onSuccess: () => {
        setIsStartModalVisible(false);
      },
      onError: () => {
        setIsStartModalVisible(false);
      },
    });
  }, [startAttemptMutation]);

  const confirmSubmitExam = useCallback(() => {
    const payload = {
      answers: questions.map((question) => {
        const questionId = getQuestionId(question);
        return {
          questionId,
          selectedOptionId: answers[questionId] ?? null,
        };
      }),
    };

    submitAttemptMutation.mutate(payload, {
      onSuccess: () => {
        setIsSubmitModalVisible(false);
        onStickyConfigChange(null);
        onStickySelectChange(null);
        onSubmitChange?.(null);
      },
      onError: () => {
        setIsSubmitModalVisible(false);
      },
    });
  }, [
    answers,
    questions,
    submitAttemptMutation,
    onStickyConfigChange,
    onStickySelectChange,
    onSubmitChange,
  ]);

  useEffect(() => {
    if (state !== "can_give_exam" || !hasStartedAttempt) {
      onStickySelectChange(null);
      return;
    }

    onStickySelectChange(handleJumpToQuestion);

    return () => {
      onStickySelectChange(null);
    };
  }, [state, hasStartedAttempt, handleJumpToQuestion, onStickySelectChange]);

  useEffect(() => {
    if (!questions.length || !isSticky) {
      onStickyConfigChange(null);
      return;
    }

    onStickyConfigChange({
      visible: true,
      total: questions.length,
      activeIndex: activeQuestionIndex,
      showExamActions: true,
    });
  }, [isSticky, questions.length, activeQuestionIndex, onStickyConfigChange]);

  useEffect(() => {
    if (state !== "can_give_exam" || !hasStartedAttempt) {
      onSubmitChange?.(null);
      return;
    }

    onSubmitChange?.(handleSubmitExam);

    return () => {
      onSubmitChange?.(null);
    };
  }, [state, hasStartedAttempt, handleSubmitExam, onSubmitChange]);

  useEffect(() => {
    return () => {
      onStickyConfigChange(null);
      onStickySelectChange(null);
      onSubmitChange?.(null);
    };
  }, [onStickyConfigChange, onStickySelectChange, onSubmitChange]);

  if (!questions.length) {
    return (
      <View className="mt-[1.5rem]">
        <NoResults
          icon={require("../../../../assets/icons/3d/no-result.webp")}
          title="No questions found"
          description="This exam does not have any questions yet."
        />
      </View>
    );
  }

  if (state === "exam_unavailable" || state === "already_gave_exam") {
    return (
      <View>
        <ExamStateCard state={state} />
      </View>
    );
  }

  if (state === "can_give_exam" && !hasStartedAttempt) {
    return (
      <View>
        <ExamStateCard state="can_give_exam" />

        <Button
          className="!py-3 mt-5"
          textClassName="uppercase !text-sm !font-saansSemiBold"
          variant="primary"
          title={startAttemptMutation.isPending ? "Starting..." : "Start Exam"}
          disabled={startAttemptMutation.isPending}
          onPress={handleStartExam}
        />

        <ConfirmationModal
          visible={isStartModalVisible}
          title="Start exam?"
          description="Your exam timer will start now."
          confirmText="Start"
          onConfirm={confirmStartExam}
          onClose={() => setIsStartModalVisible(false)}
          confirmLoading={startAttemptMutation.isPending}
        />
      </View>
    );
  }

  return (
    <View>
      <View className="gap-y-5 mt-[1.5rem]">
        <QuestionNavigator
          total={questions.length}
          activeIndex={activeQuestionIndex}
          onSelect={handleJumpToQuestion}
        />

        {questions.map((item, index) => {
          const questionId = getQuestionId(item);

          return (
            <View
              key={questionId}
              ref={(ref) => {
                setQuestionRef(questionId, ref);
              }}
            >
              <QuestionCard
                index={index + 1}
                question={item.question}
                marks={item.marks}
                hint={item.hint ?? item.explanation ?? undefined}
                options={normalizeOptions(item)}
                mode="play"
                selectedOptionId={answers[questionId] ?? null}
                correctOptionId={getCorrectOptionId(item)}
                onSelectOption={(optionId) => {
                  setAnswers((prev) => ({
                    ...prev,
                    [questionId]: optionId,
                  }));
                }}
              />
            </View>
          );
        })}

        <Button
          title={
            submitAttemptMutation.isPending ? "Submitting..." : "Submit Exam"
          }
          disabled={submitAttemptMutation.isPending}
          className="mt-4 !py-4"
          textClassName="uppercase !text-sm !font-saansSemiBold"
          onPress={handleSubmitExam}
        />

        <ConfirmationModal
          visible={isSubmitModalVisible}
          title="Submit exam?"
          description="Are you sure you want to submit your exam?"
          confirmText="Submit"
          onConfirm={confirmSubmitExam}
          onClose={() => setIsSubmitModalVisible(false)}
          confirmLoading={submitAttemptMutation.isPending}
        />
      </View>
    </View>
  );
}
