import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";
import type { Tabs } from "expo-router";

type ExpoTabsProps = ComponentProps<typeof Tabs>;

export type TabBarProps = Parameters<
  NonNullable<ExpoTabsProps["tabBar"]>
>[0];

export type IconName = ComponentProps<typeof Ionicons>["name"];

export type TabConfigItem = {
  label: string;
  activeIcon: IconName;
  inactiveIcon: IconName;
};
