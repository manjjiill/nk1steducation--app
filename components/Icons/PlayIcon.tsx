import React from "react";
import type { SvgProps } from "react-native-svg";
import Icon from "../../assets/icons/play.svg";
import AppIcon from "./AppIcon";

export default function PlayIcon(props: SvgProps & { size?: number }) {
  return <AppIcon Icon={Icon} {...props} />;
}
