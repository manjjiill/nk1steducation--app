import React from "react";
import {
  Image as NativeImage,
  type AccessibilityProps,
  type ImageStyle,
  type StyleProp,
} from "react-native";
import type { ImageContentFit } from "expo-image";
import { ExpoImage, prefetchImages } from "@/lib/image/expoImage";

type ResizeMode = "cover" | "contain" | "stretch" | "center" | "repeat";

const CONTENT_FIT: Record<ResizeMode, ImageContentFit> = {
  cover: "cover",
  contain: "contain",
  stretch: "fill",
  center: "none",
  repeat: "cover",
};

/** Same shape as React Native Image's onLoad, so existing handlers work. */
export type RemoteImageLoadEvent = {
  nativeEvent: {
    source: { width: number; height: number; uri: string };
  };
};

type RemoteImageProps = AccessibilityProps & {
  source: { uri?: string | null };
  className?: string;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ResizeMode;
  onLoad?: (event: RemoteImageLoadEvent) => void;
  onLoadEnd?: () => void;
  onError?: () => void;
  /** Fade-in in ms when the image appears. 0 disables it. */
  transition?: number;
  /** Load before other images, e.g. the first home banner. */
  priority?: "low" | "normal" | "high";
  /** Accepted for drop-in compatibility; expo-image always downscales. */
  resizeMethod?: "auto" | "resize" | "scale" | "none";
};

/**
 * Network image for the whole app (drop-in for React Native's Image with a
 * `{ uri }` source).
 *
 * - Cached on disk, so images open instantly on the next visit and offline.
 * - `recyclingKey` stops a reused native view from briefly showing the
 *   picture it held before (e.g. a testimonial flashing in a banner).
 * - Short fade-in instead of popping in.
 *
 * In an app build made before expo-image was added it falls back to React
 * Native's Image, so the app still runs (without the disk cache).
 */
export default function RemoteImage({
  source,
  className,
  style,
  resizeMode = "cover",
  onLoad,
  onLoadEnd,
  onError,
  transition = 150,
  priority = "normal",
  resizeMethod: _resizeMethod,
  ...accessibility
}: RemoteImageProps) {
  const uri = source?.uri || null;

  if (!ExpoImage) {
    return (
      <NativeImage
        {...accessibility}
        source={uri ? { uri } : {}}
        className={className}
        style={style}
        resizeMode={resizeMode}
        onLoad={(event) => {
          onLoad?.({
            nativeEvent: {
              source: {
                width: event.nativeEvent.source.width,
                height: event.nativeEvent.source.height,
                uri: uri ?? event.nativeEvent.source.uri,
              },
            },
          });
        }}
        onLoadEnd={onLoadEnd}
        onError={onError ? () => onError() : undefined}
      />
    );
  }

  return (
    <ExpoImage
      {...accessibility}
      source={uri ? { uri } : null}
      className={className}
      style={style}
      contentFit={CONTENT_FIT[resizeMode]}
      cachePolicy="memory-disk"
      recyclingKey={uri}
      transition={transition}
      priority={priority}
      onLoad={(event: {
        source: { width: number; height: number; url: string };
      }) => {
        onLoad?.({
          nativeEvent: {
            source: {
              width: event.source.width,
              height: event.source.height,
              /*
               * Report the URL this view asked for. With recyclingKey set, a
               * load event always belongs to this view's own image.
               */
              uri: uri ?? event.source.url,
            },
          },
        });
      }}
      onLoadEnd={onLoadEnd}
      onError={onError ? () => onError() : undefined}
    />
  );
}

/** Starts downloading images into the disk cache before they are shown. */
export function prefetchRemoteImages(urls: (string | null | undefined)[]) {
  const unique = [...new Set(urls.filter((url): url is string => !!url))];

  if (!unique.length) {
    return;
  }

  void prefetchImages(unique).catch(() => {
    // Best effort: the image still loads normally when it is shown.
  });
}
