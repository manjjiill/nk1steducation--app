// components/ui/FallbackImage.tsx

import React, { useEffect, useState } from "react";
import {
  Image as NativeImage,
  View,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
} from "react-native";
import type { ImageContentFit } from "expo-image";
import { ExpoImage } from "@/lib/image/expoImage";

type FallbackImageProps = {
  uri?: string | null;
  fallbackSource?: ImageSourcePropType;
  containerClassName?: string;
  imageClassName?: string;
  containerStyle?: StyleProp<ImageStyle>;
  resizeMode?: "cover" | "contain";
  accessibilityLabel?: string;
};

const defaultFallback = require("../../assets/images/image-placeholder.png");

/**
 * Network thumbnail (batch and combo cards) with a placeholder picture that
 * shows while it loads and stays if the image cannot be loaded.
 * Cached on disk by expo-image.
 */
export function FallbackImage({
  uri,
  fallbackSource = defaultFallback,
  containerClassName,
  imageClassName,
  containerStyle,
  resizeMode = "cover",
  accessibilityLabel,
}: FallbackImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [uri]);

  const showRemote = Boolean(uri) && !hasError;
  const contentFit: ImageContentFit = resizeMode;

  // App builds made before expo-image was added use React Native's Image.
  if (!ExpoImage) {
    return (
      <View className={containerClassName} style={containerStyle}>
        <NativeImage
          source={showRemote ? { uri: uri as string } : fallbackSource}
          className={imageClassName}
          resizeMode={resizeMode}
          accessibilityLabel={accessibilityLabel}
          onError={() => setHasError(true)}
        />
      </View>
    );
  }

  return (
    <View className={containerClassName} style={containerStyle}>
      <ExpoImage
        source={showRemote ? { uri: uri as string } : fallbackSource}
        placeholder={showRemote ? fallbackSource : undefined}
        placeholderContentFit={contentFit}
        className={imageClassName}
        contentFit={contentFit}
        cachePolicy="memory-disk"
        recyclingKey={uri ?? undefined}
        transition={150}
        accessibilityLabel={accessibilityLabel}
        onError={() => setHasError(true)}
      />
    </View>
  );
}
