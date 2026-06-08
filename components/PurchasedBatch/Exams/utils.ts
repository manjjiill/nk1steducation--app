import { Exam } from "../../../lib/api/exam/exam.type";

export const formatDateTime = (date?: string | null) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

export const getDuration = (exam: Exam) => {
  if (exam.durationMinutes) {
    return `${exam.durationMinutes} mins`;
  }

  if (exam.startAt && exam.endAt) {
    const start = new Date(exam.startAt).getTime();
    const end = new Date(exam.endAt).getTime();

    if (!Number.isNaN(start) && !Number.isNaN(end) && end > start) {
      const durationMinutes = Math.round((end - start) / 1000 / 60);
      return `${durationMinutes} mins`;
    }
  }

  return "Not available";
};
