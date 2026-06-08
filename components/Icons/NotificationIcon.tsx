import React from "react";
import NotificationSvg from "../../assets/icons/notification.svg";
import AppIcon from "./AppIcon";
import type { SvgProps } from "react-native-svg";

export default function NotificationIcon(props: SvgProps) {
  return <AppIcon Icon={NotificationSvg} {...props} size={20} />;
}
