import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  AppState,
  InteractionManager,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useQueryClient } from "@tanstack/react-query";

import { ExamAccessState } from "./Tabs";
import QuestionCard from "../../../Cards/Question";
import { useQuestionNavigation } from "../../../../hooks/useQuestionNavigation";
import QuestionNavigator from "./QuestionNavigator";
import type {
  Exam as ExamType,
  ExamQuestion,
} from "../../../../lib/api/exam/exam.type";
import NoResults from "../../../ui/NoResults";
import { StickyNavigatorConfig } from "../../../../app/(detail)/batches/details/[slug]/exams/[examId]";
import {
  useStartExamAttempt,
  useSubmitExamAttempt,
} from "@/lib/api/exam/attempt/attempt.hook";
import { Button } from "@/components/ui/Button";
import ExamStateCard from "./ExamState";
import type { ExamAttempt } from "@/lib/api/exam/attempt/attempt.type";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { formatExamTimer } from "@/utils/examTimer";
import { useExamCountdown } from "@/hooks/useExamCountdown";
import { saveExamAttemptAnswers } from "@/lib/api/exam/attempt/attempt.api";
import { ApiError } from "@/lib/api/client";
import {
  clearExamAnswerDraft,
  loadExamAnswerDraft,
  saveExamAnswerDraft,
} from "@/lib/exam/answerDraft";

type Props = {
  exam: ExamType;
  state: ExamAccessState;
  attempt?: ExamAttempt | null;
  /** The attempt's deadline on this phone's clock, or null when unknown. */
  deadlineMs: number | null;
  scrollRef: React.RefObject<ScrollView | null>;
  scrollYRef: React.MutableRefObject<number>;
  /** True once the page is scrolled past the banner. */
  isPastHeader: boolean;
  onStickyConfigChange: (config: StickyNavigatorConfig | null) => void;
  onStickySelectChange: (handler: ((index: number) => void) | null) => void;
  onSubmitChange?: (handler: (() => void) | null) => void;
};

const INITIAL_QUESTION_RENDER_COUNT = 4;
const QUESTION_RENDER_BATCH_SIZE = 4;
const QUESTION_RENDER_BATCH_DELAY = 60;

/** How long after the last pick the answers are sent to the server. */
const ANSWER_SAVE_DELAY_MS = 1500;
/** How long to wait before trying again after a failed save or submit. */
const RETRY_DELAY_MS = 8000;

/** The answers the server already holds for a running attempt. */
function getServerSavedAnswers(attempt?: ExamAttempt | null) {
  const saved: Record<string, string> = {};

  for (const answer of attempt?.answers ?? []) {
    const question: unknown = answer.question;
    const questionId =
      typeof question === "string"
        ? question
        : ((question as { _id?: string } | null)?._id ?? "");

    if (questionId && answer.selectedOption) {
      saved[questionId] = answer.selectedOption;
    }
  }

  return saved;
}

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

function ExamTimer({ deadlineMs }: { deadlineMs: number }) {
  const remainingSeconds = useExamCountdown(deadlineMs);

  return (
    <View className="items-center -mt-2.5 mb-4">
      <View className="px-4 py-2 rounded-full w-full bg-red-50 border border-red-100">
        <Text className="text-red-600 text-center text-base font-saansSemiBold tracking-tight">
          {remainingSeconds > 0
            ? formatExamTimer(remainingSeconds)
            : "Time is up"}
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
  deadlineMs,
  state,
  scrollRef,
  scrollYRef,
  isPastHeader,
  onStickyConfigChange,
  onStickySelectChange,
  onSubmitChange,
}: Props) {
  const hasStartedAttempt = attempt?.status === "started";
  const startedAttemptId = hasStartedAttempt ? attempt._id : null;

  const queryClient = useQueryClient();

  const [answers, setAnswers] = useState<Record<string, string>>({});
  // False until the answers saved earlier in this attempt have been restored.
  const [areAnswersRestored, setAreAnswersRestored] = useState(false);

  const answersRef = useRef(answers);
  answersRef.current = answers;

  // The attempt as last fetched; read once when the answers are restored.
  const attemptRef = useRef(attempt);
  attemptRef.current = attempt;
  const [isStartModalVisible, setIsStartModalVisible] = useState(false);
  const [isSubmitModalVisible, setIsSubmitModalVisible] = useState(false);
  const [hasSubmittedOnce, setHasSubmittedOnce] = useState(false);

  const [visibleQuestionCount, setVisibleQuestionCount] = useState(
    INITIAL_QUESTION_RENDER_COUNT,
  );

  const renderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startAttemptMutation = useStartExamAttempt(exam._id);
  const submitAttemptMutation = useSubmitExamAttempt(exam._id);
  const submitAttempt = submitAttemptMutation.mutate;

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
    isPastHeader && state === "can_give_exam" && hasStartedAttempt;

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

  const answered = useMemo(
    () => questions.map((question) => Boolean(answers[getQuestionId(question)])),
    [questions, answers],
  );

  const answeredCount = useMemo(
    () => answered.filter(Boolean).length,
    [answered],
  );

  /*
   * Restore the answers of this attempt when the screen opens: the copy on
   * the phone, on top of what the server already has. Answers used to be
   * lost when the student switched tabs, went back, or the app was closed.
   */
  useEffect(() => {
    if (!startedAttemptId) {
      setAreAnswersRestored(false);
      return;
    }

    let cancelled = false;

    setAreAnswersRestored(false);

    void loadExamAnswerDraft(startedAttemptId).then((draft) => {
      if (cancelled) return;

      setAnswers((current) => ({
        ...getServerSavedAnswers(attemptRef.current),
        ...draft,
        // Anything picked while the copy was still loading.
        ...current,
      }));
      setAreAnswersRestored(true);

      // Answers that were only on the phone (picked while offline, or just
      // before the app closed) are sent to the server now.
      if (Object.keys(draft).length > 0) {
        hasUnsavedAnswersRef.current = true;
        void saveAnswersToServerRef.current();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [startedAttemptId]);

  // Once the attempt is graded the copy on the phone is no longer needed.
  const gradedAttemptId =
    attempt && attempt.status !== "started" ? attempt._id : null;

  useEffect(() => {
    if (gradedAttemptId) {
      void clearExamAnswerDraft(gradedAttemptId);
    }
  }, [gradedAttemptId]);

  /*
   * Saving answers on the server while the exam runs, so the automatic
   * submit at the deadline grades them even if this phone is offline or the
   * app is closed by then.
   */
  const hasUnsavedAnswersRef = useRef(false);
  const isSavingRef = useRef(false);
  const stopSavingRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveAnswersToServer = useCallback(async () => {
    if (
      !hasUnsavedAnswersRef.current ||
      isSavingRef.current ||
      stopSavingRef.current
    ) {
      return;
    }

    isSavingRef.current = true;
    hasUnsavedAnswersRef.current = false;

    try {
      await saveExamAttemptAnswers(exam._id, {
        answers: Object.entries(answersRef.current).map(
          ([questionId, selectedOptionId]) => ({
            questionId,
            selectedOptionId,
          }),
        ),
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // The server has closed the attempt; show what it has.
        stopSavingRef.current = true;
        void queryClient.invalidateQueries({
          queryKey: ["my-exam-attempt", exam._id],
        });
      } else if (error instanceof ApiError && error.status === 404) {
        // A server without answer saving: stop asking. Submit still works.
        stopSavingRef.current = true;
      } else {
        // Most likely no connection. Keep the answers marked unsaved and
        // try again shortly; the copy on the phone is unaffected.
        hasUnsavedAnswersRef.current = true;

        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => {
          saveTimerRef.current = null;
          void saveAnswersToServerRef.current();
        }, RETRY_DELAY_MS);
      }
    } finally {
      isSavingRef.current = false;
    }

    // Answers picked while that request was in flight.
    if (hasUnsavedAnswersRef.current && !saveTimerRef.current) {
      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null;
        void saveAnswersToServerRef.current();
      }, ANSWER_SAVE_DELAY_MS);
    }
  }, [exam._id, queryClient]);

  const saveAnswersToServerRef = useRef(saveAnswersToServer);
  saveAnswersToServerRef.current = saveAnswersToServer;

  useEffect(() => {
    stopSavingRef.current = false;
    hasUnsavedAnswersRef.current = false;
  }, [startedAttemptId]);

  // Send what is pending when the app goes to the background or the screen
  // closes, without waiting for the delay.
  useEffect(() => {
    if (!startedAttemptId) return;

    const subscription = AppState.addEventListener("change", (appState) => {
      if (appState !== "active") {
        void saveAnswersToServerRef.current();
      }
    });

    return () => {
      subscription.remove();

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      void saveAnswersToServerRef.current();
    };
  }, [startedAttemptId]);

  const handleSelectAnswer = useCallback(
    (questionId: string, optionId: string) => {
      const current = answersRef.current;

      if (current[questionId] === optionId) return;

      const next = { ...current, [questionId]: optionId };

      // Updated here too, so a save or submit right after this pick sees it.
      answersRef.current = next;
      setAnswers(next);

      if (!startedAttemptId) return;

      void saveExamAnswerDraft(startedAttemptId, next);

      hasUnsavedAnswersRef.current = true;

      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null;
        void saveAnswersToServerRef.current();
      }, ANSWER_SAVE_DELAY_MS);
    },
    [startedAttemptId],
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

  const hasSubmittedOnceRef = useRef(hasSubmittedOnce);
  hasSubmittedOnceRef.current = hasSubmittedOnce;

  const submitAnswers = useCallback(
    (onFailed?: () => void) => {
      // The ref is set at once so a second trigger in the same moment (the
      // timer and the app returning to the foreground) cannot submit twice.
      hasSubmittedOnceRef.current = true;
      setHasSubmittedOnce(true);

      // Nothing more to save separately: the submit carries every answer.
      stopSavingRef.current = true;

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      const currentAnswers = answersRef.current;

      const payload = {
        answers: questions.map((question) => {
          const questionId = getQuestionId(question);

          return {
            questionId,
            selectedOptionId: currentAnswers[questionId] ?? null,
          };
        }),
      };

      submitAttempt(payload, {
        onSuccess: () => {
          setIsSubmitModalVisible(false);
          onStickyConfigChange(null);
          onStickySelectChange(null);
          onSubmitChange?.(null);

          if (startedAttemptId) {
            void clearExamAnswerDraft(startedAttemptId);
          }
        },
        onError: () => {
          stopSavingRef.current = false;
          hasUnsavedAnswersRef.current = true;
          hasSubmittedOnceRef.current = false;
          setHasSubmittedOnce(false);
          setIsSubmitModalVisible(false);
          onFailed?.();
        },
      });
    },
    [
      questions,
      submitAttempt,
      startedAttemptId,
      onStickyConfigChange,
      onStickySelectChange,
      onSubmitChange,
    ],
  );

  const confirmSubmitExam = useCallback(() => {
    submitAnswers();
  }, [submitAnswers]);

  /*
   * When the time runs out the exam is submitted without asking. The check
   * also runs when the app returns to the foreground, because timers do not
   * fire while the phone is locked.
   */
  const submitAnswersRef = useRef(submitAnswers);
  submitAnswersRef.current = submitAnswers;

  useEffect(() => {
    if (!startedAttemptId || deadlineMs === null || !areAnswersRestored) {
      return;
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const submitIfTimeIsUp = () => {
      if (cancelled) return;

      if (timer) {
        clearTimeout(timer);
        timer = null;
      }

      const msLeft = deadlineMs - Date.now();

      if (msLeft > 0) {
        timer = setTimeout(submitIfTimeIsUp, msLeft);
        return;
      }

      if (hasSubmittedOnceRef.current) return;

      submitAnswersRef.current(() => {
        // Failed, most likely no connection: try again shortly. If the
        // server closed the attempt meanwhile, this effect is gone by then.
        if (!cancelled) {
          timer = setTimeout(submitIfTimeIsUp, RETRY_DELAY_MS);
        }
      });
    };

    submitIfTimeIsUp();

    const subscription = AppState.addEventListener("change", (appState) => {
      if (appState === "active") submitIfTimeIsUp();
    });

    return () => {
      cancelled = true;
      subscription.remove();

      if (timer) clearTimeout(timer);
    };
  }, [startedAttemptId, deadlineMs, areAnswersRestored]);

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
      answered,
    });
  }, [
    isSticky,
    questions.length,
    activeQuestionIndex,
    answered,
    onStickyConfigChange,
  ]);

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

  if (!areAnswersRestored) {
    return (
      <View className="mt-10 items-center justify-center">
        <ActivityIndicator />
      </View>
    );
  }

  const unansweredCount = questions.length - answeredCount;

  return (
    <View>
      <View className="gap-y-5 mt-[1.5rem]">
        <QuestionNavigator
          total={questions.length}
          activeIndex={activeQuestionIndex}
          onSelect={handleSelectQuestion}
          answered={answered}
        />

        {deadlineMs !== null && <ExamTimer deadlineMs={deadlineMs} />}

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
          description={
            unansweredCount > 0
              ? `You have answered ${answeredCount} of ${questions.length} questions. ${unansweredCount} ${
                  unansweredCount === 1 ? "is" : "are"
                } unanswered. Submit anyway?`
              : `You have answered all ${questions.length} questions. Submit your exam?`
          }
          confirmText="Submit"
          onConfirm={confirmSubmitExam}
          onClose={() => setIsSubmitModalVisible(false)}
          confirmLoading={submitAttemptMutation.isPending}
        />
      </View>
    </View>
  );
}
