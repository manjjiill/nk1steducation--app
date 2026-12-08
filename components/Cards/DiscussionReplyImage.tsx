import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ImageViewerModal } from "../ui/ImageViewerModal";
import { P } from "../ui/Typography";
import RemoteImage from "../ui/RemoteImage";

// Photos of handwritten working must stay readable, so images are fitted
// inside this height instead of being cropped.
const MAX_IMAGE_HEIGHT = 320;
const PLACEHOLDER_HEIGHT = 180;
const THUMBNAIL_SIZE = 72;
const THUMBNAIL_REMOVE_OFFSET = 8;

// A freshly uploaded image can be missing from storage for a moment, so a
// first failure is retried instead of being shown as broken.
const MAX_LOAD_ATTEMPTS = 3;
const RETRY_DELAY_MS = 1200;

type DiscussionReplyImageProps = {
  uri: string;
};

/**
 * A reply image fitted to the available width. Tap to view full screen.
 * Pass `key={uri}` so a changed image resets the loading state.
 */
export function DiscussionReplyImage({ uri }: DiscussionReplyImageProps) {
  const [containerWidth, setContainerWidth] = useState(0);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    "loading",
  );
  const [viewerVisible, setViewerVisible] = useState(false);
  // Bumped to remount the Image, which makes it request the URL again.
  const [attempt, setAttempt] = useState(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const retryLoad = (delayMs: number) => {
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);

    retryTimerRef.current = setTimeout(() => {
      setStatus("loading");
      setAttempt((current) => current + 1);
    }, delayMs);
  };

  const handleLoadError = () => {
    if (attempt + 1 < MAX_LOAD_ATTEMPTS) {
      retryLoad(RETRY_DELAY_MS);
      return;
    }

    setStatus("error");
  };

  let size: { width: number | "100%"; height: number } = {
    width: containerWidth || "100%",
    height: PLACEHOLDER_HEIGHT,
  };

  if (aspectRatio && containerWidth) {
    const heightAtFullWidth = containerWidth / aspectRatio;

    size =
      heightAtFullWidth <= MAX_IMAGE_HEIGHT
        ? { width: containerWidth, height: heightAtFullWidth }
        : { width: MAX_IMAGE_HEIGHT * aspectRatio, height: MAX_IMAGE_HEIGHT };
  }

  if (status === "error") {
    return (
      <Pressable
        onPress={() => {
          setStatus("loading");
          setAttempt(0);
        }}
        accessibilityRole="button"
        accessibilityLabel="Retry loading image"
        className="mt-3 h-20 flex-row items-center justify-center gap-2 rounded-xl bg-white/70"
      >
        <Ionicons name="refresh-outline" size={20} color="#9ca3af" />
        <P className="text-sm !text-gray-500">
          Image failed to load. Tap to retry.
        </P>
      </Pressable>
    );
  }

  return (
    <View
      className="mt-3"
      onLayout={(event) => setContainerWidth(event.nativeEvent.layout.width)}
    >
      <Pressable
        onPress={() => setViewerVisible(true)}
        disabled={status !== "loaded"}
        accessibilityRole="imagebutton"
        accessibilityLabel="Open reply image"
        className="overflow-hidden rounded-xl bg-white/70"
        style={size}
      >
        <RemoteImage
          key={attempt}
          source={{ uri }}
          style={{ width: "100%", height: "100%" }}
          resizeMode="contain"
          onLoad={(event) => {
            const { width, height } = event.nativeEvent.source;

            if (width && height) {
              setAspectRatio(width / height);
            }

            setStatus("loaded");
          }}
          onError={handleLoadError}
        />

        {status === "loading" ? (
          <View className="absolute inset-0 items-center justify-center">
            <ActivityIndicator />
          </View>
        ) : null}
      </Pressable>

      <ImageViewerModal
        visible={viewerVisible}
        uri={uri}
        onClose={() => setViewerVisible(false)}
      />
    </View>
  );
}

type ReplyImageThumbnailProps = {
  uri: string;
  onRemove: () => void;
  disabled?: boolean;
};

/**
 * A small preview with an × button, used while writing or editing a reply.
 */
export function ReplyImageThumbnail({
  uri,
  onRemove,
  disabled = false,
}: ReplyImageThumbnailProps) {
  return (
    // The × sits inside this padding because Android ignores touches outside
    // a view's bounds.
    <View
      style={{
        width: THUMBNAIL_SIZE + THUMBNAIL_REMOVE_OFFSET,
        height: THUMBNAIL_SIZE + THUMBNAIL_REMOVE_OFFSET,
        paddingTop: THUMBNAIL_REMOVE_OFFSET,
        paddingRight: THUMBNAIL_REMOVE_OFFSET,
      }}
    >
      <RemoteImage
        source={{ uri }}
        className="rounded-xl bg-gray-200"
        style={{ width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE }}
        resizeMode="cover"
        accessibilityLabel="Attached image"
      />

      <Pressable
        onPress={onRemove}
        disabled={disabled}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Remove image"
        className={`absolute right-0 top-0 h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-dark-primary ${
          disabled ? "opacity-60" : ""
        }`}
      >
        <Ionicons name="close" size={14} color="#fff" />
      </Pressable>
    </View>
  );
}
