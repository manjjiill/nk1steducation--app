// components/ui/FallbackImage.tsx

import React, { useEffect, useState } from "react";
import {
  Image,
  ImageProps,
  ImageSourcePropType,
  ImageStyle,
  StyleProp,
  View,
} from "react-native";

type FallbackImageProps = Omit<ImageProps, "source"> & {
  uri?: string | null;
  fallbackSource?: ImageSourcePropType;
  containerClassName?: string;
  imageClassName?: string;
  containerStyle?: StyleProp<ImageStyle>;
};

const defaultFallback = require("../../assets/images/image-placeholder.png");

export function FallbackImage({
  uri,
  fallbackSource = defaultFallback,
  containerClassName,
  imageClassName,
  containerStyle,
  resizeMode = "cover",
  ...props
}: FallbackImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [uri]);

  const source =
    uri && !hasError
      ? {
          uri,
        }
      : fallbackSource;

  return (
    <View className={containerClassName} style={containerStyle}>
      <Image
        {...props}
        source={source}
        className={imageClassName}
        resizeMode={resizeMode}
        onError={(event) => {
          setHasError(true);
          props.onError?.(event);
        }}
      />
    </View>
  );
}
