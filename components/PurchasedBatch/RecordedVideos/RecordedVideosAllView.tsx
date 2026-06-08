import React from "react";
import BottomSheet from "../../ui/BottomSheet";
import { ScrollView, Text, View, Pressable } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { RecordedClass } from "../../../lib/api/batch/batch.type";
import { useRouter } from "expo-router";
import { getYoutubeVideoId } from "../../../utils";

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  items: RecordedClass[];
};

const RecordedVideosAllView: React.FC<Props> = ({
  visible,
  onClose,
  title,
  items,
}) => {
  const router = useRouter();

  if (!items.length) return null;

  const openVideo = (video: RecordedClass) => {
    const videoId = getYoutubeVideoId(video.videoUrl);

    if (!videoId) {
      console.log("Invalid video URL:", video.videoUrl);
      return;
    }

    onClose();

    router.push({
      pathname: "/video-player",
      params: {
        title: video.title,
        videoId,
      },
    });
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} heightPercent={75}>
      <View className="px-6 pt-4">
        <Text className="text-4xl font-editorialRegular tracking-tight text-light-primary">
          {title}
        </Text>

        <Text className="mt-2 text-base font-saansMedium text-gray-500">
          {items.length} videos available
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 24,
          paddingBottom: 40,
          rowGap: 12,
        }}
        showsVerticalScrollIndicator={false}
      >
        {items.map((item, index) => (
          <Pressable
            key={item._id ?? index}
            onPress={() => openVideo(item)}
            className="flex-row items-center gap-x-4 rounded-xl bg-black/[0.04] px-4 py-4"
          >
            <View className="h-11 w-11 items-center justify-center rounded-full bg-light-primary/10">
              <MaterialIcons name="play-arrow" size={26} color="#111827" />
            </View>

            <View className="flex-1">
              <Text className="text-base font-saansMedium tracking-tight text-light-primary">
                {item.title}
              </Text>

              <Text className="mt-1 text-xs font-saansMedium uppercase tracking-tight text-gray-700">
                Recorded Class
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </BottomSheet>
  );
};

export default RecordedVideosAllView;
