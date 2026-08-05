import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { InteractionManager, ScrollView, Text, View } from "react-native";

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
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { formatExamTimer } from "@/utils/examTimer";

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

const INITIAL_QUESTION_RENDER_COUNT = 4;
const QUESTION_RENDER_BATCH_SIZE = 4;
const QUESTION_RENDER_BATCH_DELAY = 60;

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

function ExamTimer({ durationMinutes }: { durationMinutes: number }) {
  const [remainingSeconds, setRemainingSeconds] = useState(
    durationMinutes * 60,
  );

  useEffect(() => {
    setRemainingSeconds(durationMinutes * 60);

    const interval = setInterval(() => {
      setRemainingSeconds((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [durationMinutes]);

  return (
    <View className="items-center -mt-2.5 mb-4">
      <View className="px-4 py-2 rounded-full w-full bg-red-50 border border-red-100">
        <Text className="text-red-600 text-center text-base font-saansSemiBold tracking-tight">
          {formatExamTimer(remainingSeconds)}
        </Text>
      </View>
    </View>
  );
}

type QuestionRowProps = {
  item: ExamQuestion;
  index: number;
  selectedOptionId: string | null;
  setQuestionRef: (questionId: string, ref: View | null) => void;
  onSelectOption: (questionId: string, optionId: string) => void;
};

const QuestionRow = memo(function QuestionRow({
  item,
  index,
  selectedOptionId,
  setQuestionRef,
  onSelectOption,
}: QuestionRowProps) {
  const questionId = getQuestionId(item);

  const options = useMemo(() => normalizeOptions(item), [item]);

  const correctOptionId = useMemo(() => getCorrectOptionId(item), [item]);

  const handleSelectOption = useCallback(
    (optionId: string) => {
      onSelectOption(questionId, optionId);
    },
    [questionId, onSelectOption],
  );

  return (
    <View
      ref={(ref) => {
        setQuestionRef(questionId, ref);
      }}
    >
      <QuestionCard
        index={index + 1}
        question={item.question}
        marks={item.marks}
        hint={item.hint ?? item.explanation ?? undefined}
        options={options}
        mode="play"
        selectedOptionId={selectedOptionId}
        correctOptionId={correctOptionId}
        onSelectOption={handleSelectOption}
      />
    </View>
  );
});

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
  const [isStartModalVisible, setIsStartModalVisible] = useState(false);
  const [isSubmitModalVisible, setIsSubmitModalVisible] = useState(false);
  const [hasSubmittedOnce, setHasSubmittedOnce] = useState(false);

  const [visibleQuestionCount, setVisibleQuestionCount] = useState(
    INITIAL_QUESTION_RENDER_COUNT,
  );

  const renderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startAttemptMutation = useStartExamAttempt(exam._id);
  const submitAttemptMutation = useSubmitExamAttempt(exam._id);

  const questions = useMemo(() => {
    return [...(exam.questions ?? [])].sort((a, b) => {
      return (a.order ?? 0) - (b.order ?? 0);
    });
  }, [exam.questions]);

  const visibleQuestions = useMemo(() => {
    return questions.slice(0, visibleQuestionCount);
  }, [questions, visibleQuestionCount]);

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

  useEffect(() => {
    if (!hasStartedAttempt) {
      setVisibleQuestionCount(INITIAL_QUESTION_RENDER_COUNT);
      return;
    }

    setVisibleQuestionCount(
      Math.min(INITIAL_QUESTION_RENDER_COUNT, questions.length),
    );

    let cancelled = false;

    const task = InteractionManager.runAfterInteractions(() => {
      const renderNextBatch = () => {
        if (cancelled) return;

        setVisibleQuestionCount((prev) => {
          if (prev >= questions.length) return prev;

          return Math.min(prev + QUESTION_RENDER_BATCH_SIZE, questions.length);
        });

        renderTimerRef.current = setTimeout(
          renderNextBatch,
          QUESTION_RENDER_BATCH_DELAY,
        );
      };

      renderTimerRef.current = setTimeout(
        renderNextBatch,
        QUESTION_RENDER_BATCH_DELAY,
      );
    });

    return () => {
      cancelled = true;
      task.cancel();

      if (renderTimerRef.current) {
        clearTimeout(renderTimerRef.current);
      }
    };
  }, [hasStartedAttempt, questions.length]);

  const handleSelectAnswer = useCallback(
    (questionId: string, optionId: string) => {
      setAnswers((prev) => {
        if (prev[questionId] === optionId) return prev;

        return {
          ...prev,
          [questionId]: optionId,
        };
      });
    },
    [],
  );

  const handleStartExam = useCallback(() => {
    if (
      hasStartedAttempt ||
      startAttemptMutation.isPending ||
      isStartModalVisible
    ) {
      return;
    }

    setIsStartModalVisible(true);
  }, [hasStartedAttempt, startAttemptMutation.isPending, isStartModalVisible]);

  const handleSubmitExam = useCallback(() => {
    if (
      !hasStartedAttempt ||
      submitAttemptMutation.isPending ||
      isSubmitModalVisible ||
      hasSubmittedOnce
    ) {
      return;
    }

    setIsSubmitModalVisible(true);
  }, [
    hasStartedAttempt,
    submitAttemptMutation.isPending,
    isSubmitModalVisible,
    hasSubmittedOnce,
  ]);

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
    setHasSubmittedOnce(true);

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
        setHasSubmittedOnce(false);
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

  const handleSelectQuestion = useCallback(
    (index: number) => {
      if (index >= visibleQuestionCount) {
        setVisibleQuestionCount(index + 1);

        requestAnimationFrame(() => {
          handleJumpToQuestion(index);
        });

        return;
      }

      handleJumpToQuestion(index);
    },
    [visibleQuestionCount, handleJumpToQuestion],
  );

  useEffect(() => {
    if (state !== "can_give_exam" || !hasStartedAttempt) {
      onStickySelectChange(null);
      return;
    }

    onStickySelectChange(handleSelectQuestion);

    return () => {
      onStickySelectChange(null);
    };
  }, [state, hasStartedAttempt, handleSelectQuestion, onStickySelectChange]);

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
          onSelect={handleSelectQuestion}
        />

        {!!exam.durationMinutes && (
          <ExamTimer durationMinutes={exam.durationMinutes} />
        )}

        {visibleQuestions.map((item, index) => {
          const questionId = getQuestionId(item);

          return (
            <QuestionRow
              key={questionId}
              item={item}
              index={index}
              selectedOptionId={answers[questionId] ?? null}
              setQuestionRef={setQuestionRef}
              onSelectOption={handleSelectAnswer}
            />
          );
        })}

        {visibleQuestionCount < questions.length && (
          <View className="py-4 items-center">
            <Text className="text-gray-500 text-sm">
              Loading more questions...
            </Text>
          </View>
        )}

        <Button
          title={
            submitAttemptMutation.isPending || hasSubmittedOnce
              ? "Submitting..."
              : "Submit Exam"
          }
          disabled={submitAttemptMutation.isPending || hasSubmittedOnce}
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
