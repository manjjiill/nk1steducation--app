export function getExamRemainingSeconds(params: {
  endAt?: string | null;
  durationMinutes?: number | null;
}) {
  const now = Date.now();

  if (params.endAt) {
    const endTime = new Date(params.endAt).getTime();

    if (!Number.isNaN(endTime)) {
      return Math.max(Math.floor((endTime - now) / 1000), 0);
    }
  }

  if (params.durationMinutes) {
    return params.durationMinutes * 60;
  }

  return 0;
}

export function formatExamTimer(totalSeconds: number) {
  const safeSeconds = Math.max(totalSeconds, 0);

  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${mm}:${ss}`;
  }

  return `${mm}:${ss}`;
}

/*
 * The app's timer ends this much before the server's deadline, so the submit
 * it sends at zero has time to travel and still arrive before the deadline.
 */
const EXAM_DEADLINE_MARGIN_MS = 2000;

/**
 * An attempt's deadline as a time on this phone's clock, or null if unknown.
 *
 * `expiresAt` is server time. `clockOffsetMs` (server time minus phone time,
 * measured when the attempt was fetched) moves it onto the phone's clock, so
 * a countdown against `Date.now()` ends when the server's deadline does.
 */
export function getAttemptDeadlineMs(params: {
  expiresAt?: string | null;
  clockOffsetMs?: number | null;
}) {
  if (!params.expiresAt) return null;

  const expiresAt = new Date(params.expiresAt).getTime();

  if (Number.isNaN(expiresAt)) return null;

  return expiresAt - (params.clockOffsetMs ?? 0) - EXAM_DEADLINE_MARGIN_MS;
}
