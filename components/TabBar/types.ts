import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";

export type TabBarProps = BottomTabBarProps;

export type IconName = ComponentProps<typeof Ionicons>["name"];

export type TabConfigItem = {
  label: string;
  activeIcon: IconName;
  inactiveIcon: IconName;
};
