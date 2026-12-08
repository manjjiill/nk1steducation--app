import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { P } from "./Typography";
import RemoteImage from "./RemoteImage";

type ImageViewerModalProps = {
  visible: boolean;
  uri: string;
  onClose: () => void;
};

export function ImageViewerModal({
  visible,
  uri,
  onClose,
}: ImageViewerModalProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    setHasError(false);
  }, [uri]);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      supportedOrientations={["portrait", "landscape"]}
    >
      <View className="flex-1 bg-black">
        {/* ScrollView zoom gives pinch-to-zoom on iOS; Android ignores it. */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            width,
            height,
            alignItems: "center",
            justifyContent: "center",
          }}
          maximumZoomScale={4}
          minimumZoomScale={1}
          centerContent
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        >
          <RemoteImage
            source={{ uri }}
            style={{ width, height }}
            resizeMode="contain"
            accessibilityLabel="Full screen image"
            onLoadEnd={() => setIsLoading(false)}
            onError={() => setHasError(true)}
          />
        </ScrollView>

        {isLoading && !hasError ? (
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center"
          >
            <ActivityIndicator size="large" color="#fff" />
          </View>
        ) : null}

        {hasError ? (
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center px-8"
          >
            <Ionicons
              name="image-outline"
              size={40}
              color="rgba(255,255,255,0.6)"
            />
            <P className="mt-3 text-center !text-white/80">
              This image could not be loaded.
            </P>
          </View>
        ) : null}

        {/*
          Solid dark fill plus a light ring, so the button stays visible on
          white images as well as dark ones.
        */}
        <Pressable
          onPress={onClose}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close image"
          className="absolute right-5 h-10 w-10 rounded-full items-center justify-center border border-white/70"
          style={{
            top: insets.top + 12,
            backgroundColor: "rgba(0,0,0,0.65)",
          }}
        >
          <Ionicons name="close" size={24} color="#fff" />
        </Pressable>
      </View>
    </Modal>
  );
}
