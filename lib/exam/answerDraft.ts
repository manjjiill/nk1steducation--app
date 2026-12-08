import AsyncStorage from "@react-native-async-storage/async-storage";

/*
 * A copy of the answers picked so far, kept on the phone for one attempt.
 *
 * Answers used to live only in the exam screen's memory, so switching tabs,
 * going back, or the app being closed wiped them. They are written here on
 * every pick and read back when the exam screen opens again. The copy is
 * removed once the attempt is submitted.
 */
export type ExamAnswerDraft = Record<string, string>;

function draftKey(attemptId: string) {
  return `exam-answer-draft:${attemptId}`;
}

export async function loadExamAnswerDraft(
  attemptId: string,
): Promise<ExamAnswerDraft> {
  try {
    const raw = await AsyncStorage.getItem(draftKey(attemptId));

    if (!raw) return {};

    const parsed: unknown = JSON.parse(raw);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const draft: ExamAnswerDraft = {};

    for (const [questionId, optionId] of Object.entries(parsed)) {
      if (typeof optionId === "string" && optionId) {
        draft[questionId] = optionId;
      }
    }

    return draft;
  } catch {
    // A missing or unreadable copy only means there is nothing to restore.
    return {};
  }
}

export async function saveExamAnswerDraft(
  attemptId: string,
  answers: ExamAnswerDraft,
) {
  try {
    await AsyncStorage.setItem(draftKey(attemptId), JSON.stringify(answers));
  } catch {
    // The server copy is still saved separately; nothing useful to do here.
  }
}

export async function clearExamAnswerDraft(attemptId: string) {
  try {
    await AsyncStorage.removeItem(draftKey(attemptId));
  } catch {
    // Left behind at worst; it is keyed by attempt and never read again.
  }
}
