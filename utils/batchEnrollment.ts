export type BatchEnrollmentInput = {
  enrolledStudents?: number | null;
  createdAt?: string | Date | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function getDisplayedEnrollmentCount(
  batch: BatchEnrollmentInput,
  now: Date = new Date(),
): number | null {
  const count = batch.enrolledStudents;
  if (typeof count === "number" && Number.isFinite(count) && count >= 0) {
    return Math.floor(count);
  }

  const createdAt = batch.createdAt;
  if (!(typeof createdAt === "string" || createdAt instanceof Date)) {
    return null;
  }
  const createdTime = new Date(createdAt).getTime();
  const nowTime = now.getTime();
  if (!Number.isFinite(createdTime) || !Number.isFinite(nowTime)) return null;

  const days = Math.max(0, Math.floor((nowTime - createdTime) / DAY_MS));
  if (days < 1) return 0;
  if (days < 2) return 10;
  if (days < 4) return 15;
  if (days < 15) return 50;
  return 500;
}
