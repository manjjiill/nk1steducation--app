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
