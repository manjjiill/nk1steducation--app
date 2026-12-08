import type { ComponentType } from "react";
import { requireOptionalNativeModule } from "expo";
import { cssInterop } from "nativewind";

/*
 * expo-image has native code, so it only works in an app build made after it
 * was added. Importing it in an older build (a dev build, or an installed
 * store build receiving new JavaScript) throws at startup and blanks the whole
 * app. Load it only when its native module is present; callers fall back to
 * React Native's Image otherwise.
 */
type ExpoImageModule = typeof import("expo-image");

function loadExpoImage(): ExpoImageModule | null {
  if (!requireOptionalNativeModule("ExpoImage")) {
    return null;
  }

  try {
    const module: ExpoImageModule = require("expo-image");

    // expo-image does not understand NativeWind's className on its own.
    cssInterop(module.Image, { className: "style" });

    return module;
  } catch {
    return null;
  }
}

const expoImageModule = loadExpoImage();

/** expo-image's Image, or null when this app build does not include it. */
export const ExpoImage: ComponentType<any> | null =
  expoImageModule?.Image ?? null;

/** Downloads images into the disk cache before they are shown. */
export function prefetchImages(urls: string[]): Promise<unknown> {
  if (expoImageModule) {
    return expoImageModule.Image.prefetch(urls, "memory-disk");
  }

  const { Image } = require("react-native") as typeof import("react-native");

  return Promise.all(urls.map((url) => Image.prefetch(url)));
}
