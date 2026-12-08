/**
 * Where the page a note was left on is remembered.
 *
 * "v2": pages saved before were unreliable (an earlier version recorded the
 * page below the one being read, so the number crept up at every opening),
 * so they are left behind and every note starts again from page 1.
 */
export function pdfLastPageKey(noteId: string) {
  return `pdf-last-page:v2:${noteId}`;
}
