import React from "react";
import Accordion from "../../ui/Accordion";
import { Pressable, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { RecordedClass } from "../../../lib/api/batch/batch.type";
import { useRouter } from "expo-router";
import { getYoutubeVideoId } from "../../../utils";

export type RecordedVideoSubjectSection = {
  id: string;
  title: string;
  videos: RecordedClass[];
};

type Props = {
  item: RecordedVideoSubjectSection;
  onOpenSheet: (item: RecordedVideoSubjectSection) => void;
  isOpen: boolean;
  onToggle: () => void;
};

const RecordedVideoAccordion: React.FC<Props> = ({
  item,
  onOpenSheet,
  isOpen,
  onToggle,
}) => {
  const router = useRouter();

  const videos = Array.isArray(item.videos) ? item.videos : [];
  const visibleVideos = videos.slice(0, 3);
  const hasMoreVideos = videos.length > 3;

  const openVideo = (video: RecordedClass) => {
    const videoId = getYoutubeVideoId(video.videoUrl);

    if (!videoId) {
      return;
    }

    router.push({
      pathname: "/video-player",
      params: {
        title: video.title,
        videoId,
      },
    });
  };

  return (
    <Accordion
      isOpen={isOpen}
      onToggle={onToggle}
      header={
        <View>
          <Text className="text-2xl font-editorialRegular tracking-tight text-light-primary">
            {item.title}
          </Text>

          <Text className="mt-1 text-base font-saansMedium tracking-tight text-gray-700 capitalize">
            {item.videos.length} videos
          </Text>
        </View>
      }
    >
      <View className="gap-y-3">
        {visibleVideos.map((video, index) => (
          <Pressable
            key={video._id ?? index}
            onPress={() => openVideo(video)}
            className="flex-row items-center gap-x-4 rounded-xl bg-white px-4 py-4 border border-black/[.05]"
          >
            <View className="h-11 w-11 items-center justify-center rounded-full bg-light-primary/10">
              <MaterialIcons name="play-arrow" size={26} color="#111827" />
            </View>

            <View className="flex-1">
              <Text className="text-base font-saansMedium tracking-tight text-light-primary">
                {video.title}
              </Text>

              <Text className="mt-1 text-xs font-saansMedium uppercase tracking-tight text-gray-700">
                Recorded Class
              </Text>
            </View>
          </Pressable>
        ))}

        {hasMoreVideos && (
          <Pressable
            onPress={() => onOpenSheet(item)}
            className="mt-[1.5rem] flex-row items-center justify-center gap-x-3.5 rounded-lg bg-transparent border-[1.35px] border-light-accent px-4 py-3.5"
          >
            <Text className="text-sm text-light-accent font-saansSemiBold uppercase tracking-tighter">
              View all videos
            </Text>

            <MaterialIcons name="arrow-forward" size={18} color="#f64ad2" />
          </Pressable>
        )}
      </View>
    </Accordion>
  );
};

export default RecordedVideoAccordion;
