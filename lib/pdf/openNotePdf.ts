import { getNotePdfUrl } from "@/lib/api/note/note.api";

import { openRemotePdfSource, type PdfByteSource } from "./pdfSource";

/*
 * Opening a note on the server: get its link, then start reading it.
 *
 * It starts the moment "View" is tapped, not when the viewer screen has
 * appeared, so the link and the first downloads are already on their way
 * while the screen slides in. The viewer picks the result up.
 */

export type OpenedNotePdf = {
  /** The note's link, for opening it the classic way if needed. */
  url: string;
  /** Null when the server cannot serve the PDF in parts. */
  source: PdfByteSource | null;
};

/** Gets a note's link (unless one is given) and opens it for reading. */
export async function openNotePdf(
  noteId: string | undefined,
  knownUrl?: string,
): Promise<OpenedNotePdf> {
  const startedAt = Date.now();
  const url = knownUrl || (noteId ? await getNotePdfUrl(noteId) : "");
  if (!url) throw new Error("This note has no link");
  if (__DEV__ && !knownUrl) {
    console.log(`[PDF stream] link in ${Date.now() - startedAt}ms`);
  }

  try {
    const source = await openRemotePdfSource(
      url,
      noteId ? () => getNotePdfUrl(noteId) : undefined,
    );
    return { url, source };
  } catch (error) {
    // The link works but reading in parts did not: open it the classic way.
    console.warn("[PDF Viewer] Could not open stream", error);
    return { url, source: null };
  }
}

// A viewer that never came for its note (navigation did not happen).
const UNCLAIMED_AFTER_MS = 20_000;

const started = new Map<
  string,
  { opening: Promise<OpenedNotePdf>; timer: ReturnType<typeof setTimeout> }
>();

function discard(noteId: string) {
  const entry = started.get(noteId);
  if (!entry) return;
  started.delete(noteId);
  clearTimeout(entry.timer);
  entry.opening.then(({ source }) => source?.close()).catch(() => {});
}

/** Starts opening a note now; call just before going to the viewer. */
export function startOpeningNotePdf(noteId: string) {
  if (!noteId) return;
  discard(noteId);
  const opening = openNotePdf(noteId);
  opening.catch(() => {});
  started.set(noteId, {
    opening,
    timer: setTimeout(() => discard(noteId), UNCLAIMED_AFTER_MS),
  });
}

/** The opening started for this note, if any. The caller then owns it. */
export function takeStartedNotePdf(noteId: string | undefined) {
  const entry = noteId ? started.get(noteId) : undefined;
  if (!entry || !noteId) return null;
  started.delete(noteId);
  clearTimeout(entry.timer);
  return entry.opening;
}
