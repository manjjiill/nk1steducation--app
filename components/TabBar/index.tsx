import React, { useEffect } from "react";
import { LayoutAnimation, Platform, UIManager } from "react-native";
import type { TabBarProps } from "./types";
import { TABBAR_CONFIG } from "./config";
import { usePathname } from "expo-router";
import TabBarView from "./TabBarView";

export default function CustomTabBar({
  state,
  descriptors,
  navigation,
}: TabBarProps) {
  const pathname = usePathname();

  useEffect(() => {
    const isNewArchitectureEnabled = Boolean(
      (
        globalThis as typeof globalThis & {
          nativeFabricUIManager?: unknown;
        }
      ).nativeFabricUIManager,
    );

    if (
      Platform.OS === "android" &&
      !isNewArchitectureEnabled &&
      UIManager.setLayoutAnimationEnabledExperimental
    ) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  const isRouteFocused = (routeName: string) => {
    if (routeName === "index") {
      return pathname === "/";
    }

    return (
      pathname === `/${routeName}` || pathname.startsWith(`/${routeName}/`)
    );
  };

  const items = state.routes
    .filter((route) => TABBAR_CONFIG[route.name])
    .map((route) => {
      const title = descriptors[route.key]?.options?.title;

      return {
        name: route.name,
        label: typeof title === "string" ? title : undefined,
      };
    });

  const activeName =
    state.routes.find(
      (route) => TABBAR_CONFIG[route.name] && isRouteFocused(route.name),
    )?.name ?? null;

  const routeKeyFor = (name: string) =>
    state.routes.find((route) => route.name === name)?.key;

  return (
    <TabBarView
      items={items}
      activeName={activeName}
      onTabPress={(name) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

        const event = navigation.emit({
          type: "tabPress",
          target: routeKeyFor(name),
          canPreventDefault: true,
        });

        if (event.defaultPrevented) return;

        if (name !== activeName) {
          navigation.navigate(name);
        }
      }}
      onTabLongPress={(name) => {
        navigation.emit({ type: "tabLongPress", target: routeKeyFor(name) });
      }}
    />
  );
}
