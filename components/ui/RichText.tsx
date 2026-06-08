import React, { useMemo } from "react";
import { useWindowDimensions } from "react-native";
import RenderHtml from "react-native-render-html";
import { fontFamily } from "../../constants/fonts";

type RichTextProps = {
  html?: string | null;
  contentWidth?: number;
};

export function RichText({ html, contentWidth }: RichTextProps) {
  const { width } = useWindowDimensions();

  const cleanedHtml = useMemo(() => cleanHtml(html), [html]);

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
        lineHeight: 18,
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
