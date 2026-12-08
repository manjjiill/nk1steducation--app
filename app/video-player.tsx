import { BackButton } from "@/components/ui/StickyBackButton";
import React from "react";
import YoutubePlayer from "../components/ui/YoutubePlayer";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import { goBackOr } from "@/lib/navigation/goBack";
import { useTrackBatchItem } from "@/lib/batch/lastPage";

const VideoPlayerScreen = () => {
  const params = useLocalSearchParams();

  const title = Array.isArray(params.title) ? params.title[0] : params.title;
  const videoId = Array.isArray(params.videoId)
    ? params.videoId[0]
    : params.videoId;

  // Remembered as the batch's last page when opened from a batch.
  useTrackBatchItem("video", videoId, title);

  if (!videoId) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="px-4 py-3">
          <BackButton onPress={() => goBackOr()} />
        </View>

        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-base font-saansMedium text-light-primary">
            Video not found.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center gap-x-3 border-b border-black/10 px-4 py-3">
        <BackButton onPress={() => goBackOr()} />

        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="text-base font-saansMedium text-light-primary"
          >
            {title || "Recorded Class"}
          </Text>

          <Text className="mt-0.5 text-xs font-saansMedium text-gray-500">
            Recorded Class
          </Text>
        </View>
      </View>

      <View className="px-4 pt-5">
        <YoutubePlayer videoId={videoId} height={220} autoPlay />
      </View>
    </SafeAreaView>
  );
};

export default VideoPlayerScreen;
