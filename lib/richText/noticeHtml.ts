/*
 * Prepares a notice's stored HTML for display in the app.
 *
 * Kept free of React Native imports so it can be unit tested with plain Node.
 * It mirrors `prepareRichTextHtml` in the web frontend, so a notice reads the
 * same in both places.
 */

const BARE_URL =
  /\b((?:https?:\/\/|www\.)[^\s<>"']+[^\s<>"'.,;:!?)\]}])|\b([\w.+-]+@[\w-]+\.[\w.-]*[a-z]{2,})\b/gi;

const ATTRIBUTE_VALUE = `(?:"[^"]*"|'[^']*'|[^\\s>]+)`;

/**
 * - Paragraphs are kept as paragraphs. The dashboard editor writes every line
 *   as its own <p>, so merging them would turn a notice into one long line.
 * - A blank line the admin typed stays a blank line.
 * - Pasted inline colours and fonts are dropped; white-on-white text from a
 *   Canva or Word paste would otherwise be invisible.
 * - Plain URLs and email addresses become tappable links. Notices written
 *   with the previous editor left them as plain text.
 */
export function prepareNoticeHtml(html?: string | null): string {
  if (!html) return "<span></span>";

  const cleaned = html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(
      new RegExp(`\\s(?:style|class|on\\w+)\\s*=\\s*${ATTRIBUTE_VALUE}`, "gi"),
      "",
    )
    .replace(
      /\s(href|src)\s*=\s*(["']?)\s*(?:javascript|vbscript|data):[^"'\s>]*\2/gi,
      "",
    )
    .replace(/<p>\s*(?:<br\s*\/?>)?\s*<\/p>/gi, "<p>&nbsp;</p>")
    .trim();

  let insideLink = 0;

  const linked = cleaned
    .split(/(<[^>]+>)/g)
    .map((part) => {
      if (part.startsWith("<")) {
        if (/^<a[\s>]/i.test(part)) insideLink++;
        if (/^<\/a>/i.test(part)) insideLink = Math.max(0, insideLink - 1);

        return part;
      }

      if (insideLink || !part.trim()) return part;

      return part.replace(BARE_URL, (match, url?: string, email?: string) => {
        if (email) return `<a href="mailto:${email}">${email}</a>`;

        const href = /^www\./i.test(url ?? "") ? `https://${url}` : url;

        return `<a href="${href}">${match}</a>`;
      });
    })
    .join("");

  return linked || "<span></span>";
}
