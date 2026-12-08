import { RefObject, useCallback, useRef, useState } from "react";
import { ScrollView, UIManager, findNodeHandle, View } from "react-native";

type Params<T> = {
  questions: T[];
  getQuestionId: (question: T) => string;
  scrollRef: RefObject<ScrollView | null>;
  scrollYRef: React.MutableRefObject<number>;
  offsetTop?: number;
};

export function useQuestionNavigation<T>({
  questions,
  getQuestionId,
  scrollRef,
  scrollYRef,
  offsetTop = 120,
}: Params<T>) {
  const questionRefs = useRef<Record<string, View | null>>({});
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);

  // Stable, so memoized question rows are not re-rendered because of it.
  const setQuestionRef = useCallback(
    (questionId: string, ref: View | null) => {
      questionRefs.current[questionId] = ref;
    },
    [],
  );

  const handleJumpToQuestion = (index: number) => {
    const question = questions[index];
    if (!question) return;

    setActiveQuestionIndex(index);

    const questionId = getQuestionId(question);
    const questionRef = questionRefs.current[questionId];
    const scrollNode = findNodeHandle(scrollRef.current);

    if (!questionRef || !scrollNode) return;

    questionRef.measureInWindow((_x, questionY) => {
      UIManager.measureInWindow(scrollNode, (_sx, scrollViewY) => {
        const targetY =
          scrollYRef.current + questionY - scrollViewY - offsetTop;

        scrollRef.current?.scrollTo({
          y: Math.max(targetY, 0),
          animated: true,
        });
      });
    });
  };

  const resetQuestionNavigation = () => {
    setActiveQuestionIndex(0);
  };

  return {
    activeQuestionIndex,
    handleJumpToQuestion,
    setQuestionRef,
    resetQuestionNavigation,
  };
}
