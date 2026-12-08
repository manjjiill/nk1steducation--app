import * as FileSystem from "expo-file-system/legacy";
import ReactNativeBlobUtil from "react-native-blob-util";

import { createRangeReader } from "./rangeReader";

/**
 * Where the streaming PDF viewer reads bytes from: a note on the server or a
 * saved (encrypted) note on the phone. Only the parts being read are loaded.
 */
export type PdfByteSource = {
  /** Size of the PDF in bytes. */
  length: number;
  /** The viewer asks for ranges starting at multiples of this. */
  chunkSize: number;
  /** Bytes `begin` (inclusive) to `end` (exclusive) as base64. */
  readRange: (begin: number, end: number) => Promise<string>;
  close: () => void;
  /**
   * Loading progress, 0 to 1, for a source that downloads. Calls `listener`
   * as bytes arrive; returns a function that stops it.
   */
  subscribeProgress?: (listener: (fraction: number) => void) => () => void;
};

/*
 * 192 KB pieces: what the viewer asks for at a time. Small enough that a
 * page does not pull in much it does not need; the waiting is avoided by
 * fetching ahead (see rangeReader). A multiple of 3, for joining base64.
 */
const REMOTE_CHUNK_SIZE = 3 * 64 * 1024;
// Fetched from the start along with the first piece (pieces 1 and 2).
const START_CHUNKS = 2;
/*
 * Fetched from the end before the size is even known ("the last N bytes").
 * A PDF's index is there, and usually its page list: what PDF.js reads
 * before it can show anything.
 */
const TAIL_BYTES = 13 * REMOTE_CHUNK_SIZE;

type Headers = Record<string, string>;

function contentRange(headers: Headers) {
  const value = headers["Content-Range"] ?? headers["content-range"] ?? "";
  const match = /(\d+)-(\d+)\/(\d+)\s*$/.exec(value);
  if (!match) return null;
  return {
    begin: Number(match[1]),
    end: Number(match[2]) + 1,
    length: Number(match[3]),
  };
}

type OnBytes = (received: number) => void;

/** Reports a request's bytes as they arrive, and the rest when it ends. */
function countBytes(
  request: ReturnType<typeof ReactNativeBlobUtil.fetch>,
  onBytes: OnBytes | undefined,
) {
  let counted = 0;
  if (onBytes) {
    request.progress({ interval: 100 }, (received) => {
      const value = Number(received);
      if (value > counted) {
        onBytes(value - counted);
        counted = value;
      }
    });
  }
  return (size: number) => {
    if (onBytes && size > counted) onBytes(size - counted);
  };
}

async function fetchRange(
  url: string,
  begin: number,
  end: number,
  onBytes?: OnBytes,
) {
  const request = ReactNativeBlobUtil.fetch("GET", url, {
    Range: `bytes=${begin}-${end - 1}`,
  });
  const finish = countBytes(request, onBytes);
  const startedAt = Date.now();
  const response = await request;
  const status = response.info().status;
  if (__DEV__) {
    console.log(
      `[PDF stream] ${(begin / 1e6).toFixed(2)}MB +${Math.round((end - begin) / 1024)}KB → ${status} in ${Date.now() - startedAt}ms`,
    );
  }
  if (status === 206) finish(end - begin);
  return { status, response };
}

/** The last `bytes` of the file, kept in a temporary file. */
async function fetchTailToFile(url: string, bytes: number, onBytes?: OnBytes) {
  const request = ReactNativeBlobUtil.config({ fileCache: true }).fetch(
    "GET",
    url,
    { Range: `bytes=-${bytes}` },
  );
  const finish = countBytes(request, onBytes);
  const startedAt = Date.now();
  const response = await request;
  const status = response.info().status;
  const range = contentRange(response.info().headers as Headers);
  if (__DEV__) {
    console.log(
      `[PDF stream] last ${Math.round(bytes / 1024)}KB → ${status} in ${Date.now() - startedAt}ms`,
    );
  }
  if (status === 206 && range) finish(range.end - range.begin);
  return { status, response, range };
}

/**
 * Opens a PDF on the server for range reading. Returns null when the server
 * does not serve partial content, so the caller can download it whole.
 *
 * Every request to the storage server takes over half a second before any
 * byte arrives, so what counts is how few rounds of requests are needed.
 * The start of the file and its end are asked for together, in one round,
 * before the size is known; the size comes back with them.
 *
 * Note links are signed and expire; `refreshUrl` gets a new one when a read
 * is refused part-way through a long reading session.
 */
export async function openRemotePdfSource(
  initialUrl: string,
  refreshUrl?: () => Promise<string>,
): Promise<PdfByteSource | null> {
  let url = initialUrl;
  const chunkSize = REMOTE_CHUNK_SIZE;
  const base64PerChunk = (chunkSize / 3) * 4;

  // Loading progress: bytes received against those needed up front.
  let received = 0;
  let upFrontBytes = 0;
  const listeners = new Set<(fraction: number) => void>();
  // The up-front part fills 80% of the bar. Pages often need a little more
  // after it, so the rest keeps creeping on with every byte instead of
  // stopping, without ever reaching the end before the page shows.
  const progress = () => {
    if (upFrontBytes <= 0) return 0;
    const share = received / upFrontBytes;
    const fraction =
      share <= 1 ? 0.8 * share : 0.8 + 0.17 * (1 - Math.exp(-2 * (share - 1)));
    return Math.min(0.97, fraction);
  };
  const onBytes = (bytes: number) => {
    received += bytes;
    if (listeners.size === 0) return;
    const fraction = progress();
    listeners.forEach((listener) => listener(fraction));
  };

  // One round: the first piece, the two after it, and the end of the file.
  const firstRequest = fetchRange(url, 0, chunkSize, onBytes);
  const startRequest = fetchRange(
    url,
    chunkSize,
    (1 + START_CHUNKS) * chunkSize,
    onBytes,
  );
  const tailRequest = fetchTailToFile(url, TAIL_BYTES, onBytes);
  startRequest.catch(() => {});
  tailRequest.catch(() => {});

  const removeTailFile = () => {
    tailRequest.then(({ response }) => response.flush()).catch(() => {});
  };

  let length: number;
  let firstChunk: string;
  try {
    const first = await firstRequest;
    const range = contentRange(first.response.info().headers as Headers);
    if (first.status !== 206 || !range || range.length <= 0) {
      removeTailFile();
      return null;
    }
    length = range.length;
    firstChunk = first.response.base64() as string;
  } catch (error) {
    removeTailFile();
    throw error;
  }

  const chunkCount = Math.ceil(length / chunkSize);
  const provided = new Map<number, Promise<string>>();
  provided.set(0, Promise.resolve(firstChunk));

  const start = startRequest.then(({ status, response }) => {
    if (status !== 206) throw new Error(`Start of the PDF: ${status}`);
    return response.base64() as string;
  });
  for (let chunk = 1; chunk <= START_CHUNKS && chunk < chunkCount; chunk++) {
    const offset = (chunk - 1) * base64PerChunk;
    provided.set(
      chunk,
      start.then((base64) => base64.slice(offset, offset + base64PerChunk)),
    );
  }

  // The tail does not start on a piece boundary, so pieces are cut from
  // its file by position.
  const tailBegin = Math.max(0, length - TAIL_BYTES);
  const tailUri = tailRequest.then(({ status, response, range }) => {
    if (status !== 206 || !range || range.begin !== tailBegin) {
      throw new Error(`End of the PDF: ${status}`);
    }
    return `file://${response.path()}`;
  });
  for (
    let chunk = Math.max(1 + START_CHUNKS, Math.ceil(tailBegin / chunkSize));
    chunk < chunkCount;
    chunk++
  ) {
    const position = chunk * chunkSize - tailBegin;
    const size = Math.min(chunkSize, length - chunk * chunkSize);
    provided.set(
      chunk,
      tailUri.then((uri) =>
        FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
          position,
          length: size,
        }),
      ),
    );
  }

  // One refresh shared by every request refused at the same time.
  let refreshing: Promise<string> | null = null;
  const refresh = (refusedUrl: string) => {
    if (url !== refusedUrl) return Promise.resolve(url);
    if (!refreshing && refreshUrl) {
      refreshing = refreshUrl()
        .then((fresh) => (url = fresh))
        .finally(() => {
          refreshing = null;
        });
    }
    return refreshing ?? Promise.resolve(url);
  };

  const fetchBytes = async (begin: number, end: number) => {
    const usedUrl = url;
    let result = await fetchRange(usedUrl, begin, end, onBytes);
    if ((result.status === 401 || result.status === 403) && refreshUrl) {
      result = await fetchRange(await refresh(usedUrl), begin, end, onBytes);
    }
    if (result.status !== 206 && result.status !== 200) {
      throw new Error(`Could not load part of the PDF (${result.status})`);
    }
    return result.response.base64() as string;
  };

  const reader = createRangeReader({
    length,
    chunkSize,
    fetchBytes,
    provided,
  });

  upFrontBytes = reader.upFrontBytes;
  if (__DEV__) {
    console.log(
      `[PDF stream] opened ${(length / 1e6).toFixed(1)}MB, fetching ${(upFrontBytes / 1e6).toFixed(1)}MB up front`,
    );
  }

  return {
    length,
    chunkSize,
    readRange: reader.readRange,
    close: () => {
      listeners.clear();
      reader.close();
      removeTailFile();
    },
    subscribeProgress: (listener) => {
      listeners.add(listener);
      listener(progress());
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
