import React from "react";
import YoutubePlayer from "../components/ui/YoutubePlayer";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

const VideoPlayerScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();

  const title = Array.isArray(params.title) ? params.title[0] : params.title;
  const videoId = Array.isArray(params.videoId)
    ? params.videoId[0]
    : params.videoId;

  if (!videoId) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center px-6">
        <Text className="text-base font-saansMedium text-light-primary">
          Video not found.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center gap-x-3 border-b border-black/10 px-4 py-3">
        <Pressable onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#111827" />
        </Pressable>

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
