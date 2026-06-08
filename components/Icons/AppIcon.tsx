import React from "react";
import type { SvgProps } from "react-native-svg";

type IconComponent = React.FC<SvgProps>;

type Props = SvgProps & {
  Icon: IconComponent;
  size?: number;
};

export default function AppIcon({
  Icon,
  size = 24,
  width,
  height,
  ...rest
}: Props) {
  return <Icon width={width ?? size} height={height ?? size} {...rest} />;
}
