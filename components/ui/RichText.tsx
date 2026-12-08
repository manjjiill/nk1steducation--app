import React, { useMemo } from "react";
import { useWindowDimensions } from "react-native";
import RenderHtml from "react-native-render-html";
import { fontFamily } from "../../constants/fonts";
import { prepareNoticeHtml } from "../../lib/richText/noticeHtml";

type RichTextProps = {
  html?: string | null;
  contentWidth?: number;
  /**
   * "compact" (default) squeezes the text into as little height as possible,
   * for descriptions and discussion posts.
   *
   * "notice" keeps the structure the admin wrote in the dashboard editor:
   * separate paragraphs, headings, quotes and tappable links.
   */
  variant?: "compact" | "notice";
};

/*
 * Extra styles for the "notice" variant, layered over the compact ones.
 * Defined once so RenderHtml does not see a new object on every render.
 */
const NOTICE_TAG_STYLES = {
  p: {
    marginTop: 0,
    marginBottom: 10,
    paddingTop: 0,
    paddingBottom: 0,
    fontFamily: fontFamily.saansMedium,
    fontSize: 14,
    lineHeight: 21,
    color: "#464646",
  },
  li: {
    marginBottom: 2,
    padding: 0,
    fontFamily: fontFamily.saansMedium,
    fontSize: 14,
    lineHeight: 21,
    color: "#464646",
  },
  ul: {
    marginTop: 0,
    marginBottom: 8,
    paddingLeft: 18,
  },
  ol: {
    marginTop: 0,
    marginBottom: 8,
    paddingLeft: 18,
  },
  h2: {
    marginTop: 8,
    marginBottom: 6,
    fontFamily: fontFamily.saansBold,
    fontWeight: "700",
    fontSize: 18,
    lineHeight: 24,
    color: "#111827",
  },
  h3: {
    marginTop: 6,
    marginBottom: 6,
    fontFamily: fontFamily.saansSemiBold,
    fontWeight: "600",
    fontSize: 16,
    lineHeight: 22,
    color: "#111827",
  },
  blockquote: {
    marginTop: 4,
    marginBottom: 10,
    marginLeft: 0,
    marginRight: 0,
    paddingLeft: 12,
    borderLeftWidth: 3,
    borderLeftColor: "#c7d2fe",
  },
} as const;

export function RichText({
  html,
  contentWidth,
  variant = "compact",
}: RichTextProps) {
  const { width } = useWindowDimensions();

  const isNotice = variant === "notice";

  const cleanedHtml = useMemo(
    () => (isNotice ? prepareNoticeHtml(html) : cleanHtml(html)),
    [html, isNotice],
  );

  return (
    <RenderHtml
      contentWidth={contentWidth ?? width - 64}
      source={{
        html: cleanedHtml,
      }}
      enableExperimentalMarginCollapsing
      enableExperimentalBRCollapsing
      defaultTextProps={{
        allowFontScaling: false,
        style: {
          includeFontPadding: false,
        },
      }}
      systemFonts={[
        fontFamily.saansRegular,
        fontFamily.saansMedium,
        fontFamily.saansSemiBold,
        fontFamily.saansBold,
        fontFamily.saansItalic,
      ]}
      baseStyle={{
        fontFamily: fontFamily.saansMedium,
        fontSize: 14,
        lineHeight: isNotice ? 21 : 18,
        color: "#393939",
        margin: 0,
        padding: 0,
      }}
      tagsStyles={{
        body: {
          margin: 0,
          padding: 0,
        },
        div: {
          margin: 0,
          padding: 0,
        },
        p: {
          marginTop: 0,
          marginBottom: 0,
          paddingTop: 0,
          paddingBottom: 0,
          fontFamily: fontFamily.saansMedium,
          fontSize: 14,
          lineHeight: 18,
          color: "#464646",
        },
        span: {
          margin: 0,
          padding: 0,
          fontFamily: fontFamily.saansMedium,
          fontSize: 14,
          lineHeight: 18,
          color: "#464646",
        },
        br: {
          margin: 0,
          padding: 0,
        },
        ul: {
          marginTop: 2,
          marginBottom: 2,
          paddingLeft: 18,
        },
        ol: {
          marginTop: 2,
          marginBottom: 2,
          paddingLeft: 18,
        },
        li: {
          marginBottom: 0,
          padding: 0,
          fontFamily: fontFamily.saansMedium,
          fontSize: 14,
          lineHeight: 18,
          color: "#464646",
        },
        strong: {
          fontFamily: fontFamily.saansBold,
          fontWeight: "700",
          color: "#111827",
        },
        b: {
          fontFamily: fontFamily.saansBold,
          fontWeight: "700",
          color: "#111827",
        },
        em: {
          fontFamily: fontFamily.saansItalic,
          fontStyle: "italic",
        },
        a: {
          fontFamily: fontFamily.saansSemiBold,
          color: "#2563eb",
          textDecorationLine: "underline",
        },
        ...(isNotice ? NOTICE_TAG_STYLES : null),
      }}
    />
  );
}

function cleanHtml(html?: string | null) {
  if (!html) return "<span></span>";

  const cleaned = html
    .replace(/<p[^>]*>\s*<\/p>/gi, "")
    .replace(/<p[^>]*>\s*<br\s*\/?>\s*<\/p>/gi, "")

    // smallest gap: paragraph break becomes normal space
    .replace(/<\/p>\s*<p[^>]*>/gi, " ")

    .replace(/^<p[^>]*>/i, "")
    .replace(/<\/p>$/i, "")
    .replace(/(<br\s*\/?>\s*){2,}/gi, "<br />")
    .replace(/>\s+</g, "><")
    .trim();

  return cleaned || "<span></span>";
}
