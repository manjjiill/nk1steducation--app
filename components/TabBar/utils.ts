import { TABBAR_CONFIG } from "./config";

export function getTabLabel(routeName: string, title?: string) {
  if (title) return title;
  return TABBAR_CONFIG[routeName]?.label ?? routeName;
}

export function getTabIcon(routeName: string, focused: boolean) {
  const config = TABBAR_CONFIG[routeName];

  if (!config) {
    return focused ? "ellipse" : "ellipse-outline";
  }

  return focused ? config.activeIcon : config.inactiveIcon;
}
 
export function richTextToPlainText(value?: string) {
  if (!value) {
    return "";
  }

  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<\/(p|div|li|h1|h2|h3|h4|h5|h6)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code: string) => {
      const codePoint = Number(code);

      return Number.isFinite(codePoint) ? String.fromCodePoint(codePoint) : "";
    })
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
