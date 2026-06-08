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
