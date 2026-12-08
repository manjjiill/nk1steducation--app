import React, { useEffect, useMemo, useState } from "react";
import QuestionCard from "@/components/Cards/Question";
import ExamStateCard from "./ExamState";
import ReportSummary from "./ReportSummary";
import QuestionNavigator from "./QuestionNavigator";
import { InteractionManager, ScrollView, Text, View } from "react-native";
import NoResults from "@/components/ui/NoResults";
import { ExamAccessState } from "./Tabs";
import { useQuestionNavigation } from "@/hooks/useQuestionNavigation";
import { Exam, ExamQuestion } from "@/lib/api/exam/exam.type";
import { ExamAttempt } from "@/lib/api/exam/attempt/attempt.type";
import { StickyNavigatorConfig } from "@/app/(detail)/batches/details/[slug]/exams/[examId]";

type Props = {
  exam: Exam;
  attempt?: ExamAttempt | null;
  state: ExamAccessState;
  scrollRef: React.RefObject<ScrollView | null>;
  scrollYRef: React.MutableRefObject<number>;
  /** True once the page is scrolled past the banner. */
  isPastHeader: boolean;
  onStickyConfigChange: (config: StickyNavigatorConfig | null) => void;
  onStickySelectChange: (handler: ((index: number) => void) | null) => void;
  onSubmitChange?: (handler: (() => void) | null) => void;
};

type ReportFilter = "total" | "correct" | "wrong" | "unattempted";

function getQuestionId(question: ExamQuestion) {
  return question._id || question.id || "";
}

function getAttemptQuestionId(answer: ExamAttempt["answers"][number]) {
  const question = answer.question as any;

  if (typeof question === "string") {
    return question;
  }

  return question?._id || question?.id || "";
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

export default function Report({
  exam,
  attempt,
  state,
  scrollRef,
  scrollYRef,
  isPastHeader,
  onStickyConfigChange,
  onStickySelectChange,
  onSubmitChange,
}: Props) {
  const [activeFilter, setActiveFilter] = useState<ReportFilter>("total");
  const [canRenderFullReport, setCanRenderFullReport] = useState(false);

  const questions = useMemo(() => {
    return [...(exam.questions ?? [])].sort((a, b) => {
      return (a.order ?? 0) - (b.order ?? 0);
    });
  }, [exam.questions]);

  const selectedAnswers = useMemo(() => {
    const map: Record<string, string | null> = {};

    for (const answer of attempt?.answers ?? []) {
      const questionId = getAttemptQuestionId(answer);

      if (!questionId) continue;

      map[questionId] = answer.selectedOption ?? null;
    }

    return map;
  }, [attempt?.answers]);

  /*
   * The correct option of each question, taken from the graded attempt. The
   * exam itself only carries correct options once the attempt is graded, and
   * the copy held by this screen may have been fetched before that.
   */
  const correctOptionIds = useMemo(() => {
    const map: Record<string, string> = {};

    for (const answer of attempt?.answers ?? []) {
      const question = answer.question as unknown as {
        _id?: string;
        options?: Array<{ _id?: string; isCorrect?: boolean }>;
      } | null;

      if (!question || typeof question !== "object" || !question._id) continue;

      const correctOptionId = question.options?.find(
        (option) => option.isCorrect,
      )?._id;

      if (correctOptionId) {
        map[question._id] = correctOptionId;
      }
    }

    return map;
  }, [attempt?.answers]);

  const answerResults = useMemo(() => {
    const map: Record<
      string,
      {
        isCorrect: boolean;
        marksAwarded: number;
      }
    > = {};

    for (const answer of attempt?.answers ?? []) {
      const questionId = getAttemptQuestionId(answer);

      if (!questionId) continue;

      map[questionId] = {
        isCorrect: Boolean(answer.isCorrect),
        marksAwarded: answer.marksAwarded ?? 0,
      };
    }

    return map;
  }, [attempt?.answers]);

  const filteredQuestions = useMemo(() => {
    if (activeFilter === "total") {
      return questions;
    }

    if (activeFilter === "correct") {
      return questions.filter((question) => {
        const questionId = getQuestionId(question);

        return answerResults[questionId]?.isCorrect === true;
      });
    }

    if (activeFilter === "wrong") {
      return questions.filter((question) => {
        const questionId = getQuestionId(question);
        const selectedOptionId = selectedAnswers[questionId];

        return (
          selectedOptionId !== null &&
          selectedOptionId !== undefined &&
          answerResults[questionId]?.isCorrect === false
        );
      });
    }

    return questions.filter((question) => {
      const questionId = getQuestionId(question);
      const selectedOptionId = selectedAnswers[questionId];

      return selectedOptionId === null || selectedOptionId === undefined;
    });
  }, [activeFilter, questions, selectedAnswers, answerResults]);

  const visibleQuestions = canRenderFullReport
    ? filteredQuestions
    : filteredQuestions.slice(0, 3);

  const {
    activeQuestionIndex,
    handleJumpToQuestion,
    setQuestionRef,
    resetQuestionNavigation,
  } = useQuestionNavigation({
    questions: filteredQuestions,
    getQuestionId,
    scrollRef,
    scrollYRef,
    offsetTop: 170,
  });

  const summary = useMemo(() => {
    const total = attempt?.totalQuestions ?? questions.length;
    const correct = attempt?.correctAnswers ?? 0;
    const wrong = attempt?.wrongAnswers ?? 0;
    const answered = attempt?.answeredQuestions ?? correct + wrong;
    const unattempted = Math.max(total - answered, 0);

    return {
      total,
      correct,
      wrong,
      unattempted,
    };
  }, [
    attempt?.totalQuestions,
    attempt?.correctAnswers,
    attempt?.wrongAnswers,
    attempt?.answeredQuestions,
    questions.length,
  ]);

  useEffect(() => {
    setCanRenderFullReport(false);

    const task = InteractionManager.runAfterInteractions(() => {
      setCanRenderFullReport(true);
    });

    return () => {
      task.cancel();
    };
  }, [activeFilter]);

  const isSticky =
    canRenderFullReport &&
    isPastHeader &&
    state === "already_gave_exam" &&
    filteredQuestions.length > 0;

  useEffect(() => {
    if (state !== "already_gave_exam") {
      onStickySelectChange(null);
      onSubmitChange?.(null);
      return;
    }

    if (!canRenderFullReport) {
      onStickySelectChange(null);
      onSubmitChange?.(null);
      return;
    }

    onStickySelectChange(handleJumpToQuestion);
    onSubmitChange?.(null);

    return () => {
      onStickySelectChange(null);
      onSubmitChange?.(null);
    };
  }, [
    state,
    canRenderFullReport,
    handleJumpToQuestion,
    onStickySelectChange,
    onSubmitChange,
  ]);

  useEffect(() => {
    if (!isSticky) {
      onStickyConfigChange(null);
      return;
    }

    onStickyConfigChange({
      visible: true,
      total: filteredQuestions.length,
      activeIndex: activeQuestionIndex,
      showExamActions: false,
    });
  }, [
    isSticky,
    filteredQuestions.length,
    activeQuestionIndex,
    onStickyConfigChange,
  ]);

  useEffect(() => {
    return () => {
      onStickyConfigChange(null);
      onStickySelectChange(null);
      onSubmitChange?.(null);
    };
  }, [onStickyConfigChange, onStickySelectChange, onSubmitChange]);

  if (state !== "already_gave_exam") {
    return <ExamStateCard state={state} />;
  }

  if (!attempt) {
    return (
      <NoResults
        icon={require("@/assets/icons/3d/no-result.webp")}
        title="No report found"
        description="Your exam report is not available yet."
      />
    );
  }

  if (!questions.length) {
    return (
      <NoResults
        icon={require("@/assets/icons/3d/no-result.webp")}
        title="No questions found"
        description="This exam does not have any questions."
      />
    );
  }

  return (
    <View className="flex flex-col gap-y-[2.5rem]">
      <View className="flex flex-col gap-y-[1.5rem]">
        <View className="rounded-2xl bg-black/[0.04] px-5 py-6">
          <Text className="text-2xl font-editorialMedium tracking-tight text-light-primary">
            Your Report
          </Text>

          <Text className="mt-2 font-saansMedium tracking-tight text-gray-500">
            Marks: {attempt.score ?? 0} / {exam.totalMarks ?? 0}
          </Text>
        </View>

        <ReportSummary
          {...summary}
          activeFilter={activeFilter}
          onSelectFilter={(filter) => {
            setActiveFilter(filter);
            resetQuestionNavigation();
            onStickyConfigChange(null);
            onStickySelectChange(null);
            onSubmitChange?.(null);
          }}
        />
      </View>

      <View className="mt-[1.5rem] gap-y-5">
        {canRenderFullReport && (
          <QuestionNavigator
            total={filteredQuestions.length}
            activeIndex={activeQuestionIndex}
            onSelect={handleJumpToQuestion}
          />
        )}

        {filteredQuestions.length > 0 ? (
          visibleQuestions.map((item, index) => {
            const questionId = getQuestionId(item);

            return (
              <View
                ref={(ref) => {
                  setQuestionRef(questionId, ref);
                }}
                key={questionId || index}
              >
                <QuestionCard
                  index={index + 1}
                  question={item.question}
                  marks={item.marks}
                  hint={item.hint ?? item.explanation ?? undefined}
                  options={normalizeOptions(item)}
                  mode="report"
                  selectedOptionId={selectedAnswers[questionId] ?? null}
                  correctOptionId={
                    correctOptionIds[questionId] ?? getCorrectOptionId(item)
                  }
                />
              </View>
            );
          })
        ) : (
          <NoResults
            icon={require("@/assets/icons/3d/no-result.webp")}
            title="No questions found"
            description="No questions match this filter."
          />
        )}
      </View>
    </View>
  );
}
