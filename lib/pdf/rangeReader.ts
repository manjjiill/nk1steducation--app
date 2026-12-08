/*
 * Reading a PDF on the server piece by piece, without waiting on round trips.
 *
 * PDF.js finds its way through a file step by step: the index at the end,
 * then the page list, then each page's parts. Every step it has to wait for
 * costs a full round trip (about half a second on a phone), and a note can
 * need twenty of them before page 1 shows. So the parts it will need are
 * fetched up front, in parallel:
 *  - the end, where PDF tools put the index and usually the page list;
 *  - the start, where the first page usually is;
 *  - then, for a small note, everything else.
 * While reading, the next piece is fetched ahead.
 *
 * No React Native code in here, so it can be tried out in Node.
 */

export type FetchBytes = (begin: number, end: number) => Promise<string>;

export type RangeReader = {
  readRange: (begin: number, end: number) => Promise<string>;
  close: () => void;
  /**
   * Bytes fetched before the first page can usually show: the start, the
   * end and the index. What a loading percentage is measured against.
   */
  upFrontBytes: number;
};

// Fetched whole (after the parts needed first) up to this size.
const WHOLE_FILE_LIMIT = 12 * 1024 * 1024;
// This share of the file is fetched from its end…
const TAIL_SHARE = 0.15;
// …at least this much, and at most this much.
const TAIL_MIN = 2 * 1024 * 1024;
const TAIL_MAX = 4 * 1024 * 1024;
// Up-front downloads run as at most this many requests side by side.
const PARALLEL_REQUESTS = 4;
// Pieces fetched from the start, after the first: about 400 KB.
const START_CHUNKS = 2;
// A piece the viewer asks for that is not here yet is fetched together with
// this many after it; doubled while the viewer keeps reading straight on.
const READ_AHEAD_MIN = 4;
const READ_AHEAD_MAX = 16;

export function createRangeReader({
  length,
  chunkSize,
  fetchBytes,
  provided,
}: {
  length: number;
  /** A multiple of 3, so pieces can be split and joined as base64. */
  chunkSize: number;
  fetchBytes: FetchBytes;
  /** Pieces already fetched or on their way, by chunk number, as base64. */
  provided?: Map<number, Promise<string>>;
}): RangeReader {
  const chunkCount = Math.ceil(length / chunkSize);
  const base64PerChunk = (chunkSize / 3) * 4;
  let closed = false;

  // Pieces fetched before the viewer asked. PDF.js keeps what it is given,
  // so each piece is handed over once and dropped.
  const ahead = new Map<number, Promise<string>>();
  // Pieces the viewer already has: not fetched again.
  const handedOver = new Set<number>();

  const fetchChunks = (fromChunk: number, toChunk: number) => {
    if (closed) return Promise.reject(new Error("The PDF was closed"));
    return fetchBytes(
      fromChunk * chunkSize,
      Math.min((toChunk + 1) * chunkSize, length),
    );
  };

  /** Fetches chunks `from`..`to` in one request, kept per chunk. */
  const fetchAhead = (from: number, to: number): Promise<unknown> => {
    const first = Math.max(0, from);
    const last = Math.min(chunkCount - 1, to);
    // Only the part not already fetched or on its way.
    let start = first;
    while (start <= last && (ahead.has(start) || handedOver.has(start)))
      start++;
    let end = last;
    while (end >= start && (ahead.has(end) || handedOver.has(end))) end--;
    if (start > end || closed) return Promise.resolve();

    const all = fetchChunks(start, end);
    for (let chunk = start; chunk <= end; chunk++) {
      if (ahead.has(chunk) || handedOver.has(chunk)) continue;
      const offset = (chunk - start) * base64PerChunk;
      const piece = all.then((base64) =>
        base64.slice(offset, offset + base64PerChunk),
      );
      // A failed piece is fetched again when the viewer asks for it.
      piece.catch(() => {
        if (ahead.get(chunk) === piece) ahead.delete(chunk);
      });
      ahead.set(chunk, piece);
    }
    return all.catch(() => {});
  };

  /** Fetches chunks `from`..`to` as a few requests side by side. */
  const fetchAheadInParallel = (
    from: number,
    to: number,
    requests: number,
  ): Promise<unknown> => {
    const count = to - from + 1;
    if (count <= 0) return Promise.resolve();
    const perRequest = Math.ceil(count / requests);
    const all: Promise<unknown>[] = [];
    for (let start = from; start <= to; start += perRequest) {
      all.push(fetchAhead(start, Math.min(to, start + perRequest - 1)));
    }
    return Promise.all(all);
  };

  provided?.forEach((piece, chunk) => {
    if (chunk < 0 || chunk >= chunkCount) return;
    // A failed piece is fetched again when the viewer asks for it.
    piece.catch(() => {
      if (ahead.get(chunk) === piece) ahead.delete(chunk);
    });
    ahead.set(chunk, piece);
  });

  const lastChunk = chunkCount - 1;
  // 1. The index is in the last piece and PDF.js reads it before anything
  //    else, so it gets a request of its own, not slowed by the rest.
  fetchAhead(lastChunk, lastChunk);

  // 2. The first page's content is usually near the start, and the page
  //    list near the end.
  fetchAhead(1, START_CHUNKS);
  const tail = Math.min(
    TAIL_MAX,
    Math.max(TAIL_MIN, Math.round(length * TAIL_SHARE)),
  );
  const tailFirstChunk = Math.max(
    START_CHUNKS + 1,
    Math.floor((length - tail) / chunkSize),
  );
  const tailDone = fetchAheadInParallel(
    tailFirstChunk,
    lastChunk - 1,
    PARALLEL_REQUESTS - 1,
  );

  const upFrontChunks = new Set<number>([0, lastChunk]);
  for (let chunk = 1; chunk <= START_CHUNKS; chunk++) upFrontChunks.add(chunk);
  for (let chunk = tailFirstChunk; chunk < lastChunk; chunk++)
    upFrontChunks.add(chunk);
  let upFrontBytes = 0;
  for (const chunk of upFrontChunks) {
    if (chunk >= 0 && chunk < chunkCount)
      upFrontBytes += Math.min(chunkSize, length - chunk * chunkSize);
  }

  // 3. A small note is then fetched whole, so every page opens at once.
  //    Started after the rest, so it does not slow the first page down.
  if (length <= WHOLE_FILE_LIMIT) {
    void tailDone.then(() =>
      fetchAheadInParallel(START_CHUNKS + 1, tailFirstChunk - 1, 2),
    );
  }

  /*
   * PDF.js asks for one piece at a time and waits for each, so a page whose
   * image spans five pieces costs five round trips. Fetching ahead in one
   * request turns those into one, and when the viewer keeps going straight
   * on (as it does through a page list or a large image), more each time.
   */
  let readAhead = READ_AHEAD_MIN;
  let lastAsked = -Infinity;

  const readRange = async (begin: number, end: number) => {
    if (closed) throw new Error("The PDF was closed");
    const fromChunk = Math.floor(begin / chunkSize);
    const toChunk = Math.floor((Math.min(end, length) - 1) / chunkSize);

    const straightOn = fromChunk > lastAsked && fromChunk - lastAsked <= 2;
    readAhead = straightOn
      ? Math.min(READ_AHEAD_MAX, readAhead * 2)
      : READ_AHEAD_MIN;
    lastAsked = toChunk;

    // Fetch what is missing; the last missing run takes the read-ahead along.
    let runStart = -1;
    for (let chunk = fromChunk; chunk <= toChunk + 1; chunk++) {
      const missing =
        chunk <= toChunk && !ahead.has(chunk) && !handedOver.has(chunk);
      if (missing && runStart < 0) runStart = chunk;
      if (!missing && runStart >= 0) {
        const runEnd = chunk - 1;
        fetchAhead(runStart, runEnd === toChunk ? toChunk + readAhead : runEnd);
        runStart = -1;
      }
    }
    // Reading straight on through pieces already here: fetch what comes
    // next before it is needed.
    if (straightOn) fetchAhead(toChunk + 1, toChunk + readAhead);

    const pieces: Promise<string>[] = [];
    for (let chunk = fromChunk; chunk <= toChunk; chunk++) {
      const piece = ahead.get(chunk);
      ahead.delete(chunk);
      handedOver.add(chunk);
      const index = chunk;
      pieces.push(
        piece
          ? piece.catch(() => fetchChunks(index, index))
          : fetchChunks(index, index),
      );
    }

    const parts = await Promise.all(pieces);
    return parts.length === 1 ? parts[0] : parts.join("");
  };

  return {
    readRange,
    upFrontBytes,
    close: () => {
      closed = true;
      ahead.clear();
    },
  };
}
