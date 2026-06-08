import React, { useState } from "react";
import { Image, Text, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Notice } from "../../lib/api/notice/notice.type";
import { RichText } from "../ui/RichText";

type NoticeCardProps = {
  notice: Notice;
};

export function NoticeCard({ notice }: NoticeCardProps) {
  const { width } = useWindowDimensions();
  const [imageHeight, setImageHeight] = useState<number | null>(null);

  const listHorizontalPadding = 16 * 2;
  const cardInnerGap = 32 * 2; // 2rem left + 2rem right
  const imageWidth = width - listHorizontalPadding - cardInnerGap;

  return (
    <View className="mb-8 rounded-3xl">
      <View className="overflow-hidden rounded-2xl">
        <LinearGradient
          colors={["#fff1f7", "#eef6ff"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View className="p-5 mb-[1.25rem]">
            <View className="mb-[2rem]">
              <Text className="text-xl text-dark-primary font-editorialMedium">
                {notice.title}
              </Text>
              <View className="mt-2 flex-row items-center gap-2">
                <Image
                  source={require("../../assets/icons/calendar-v2.png")}
                  className="h-4 w-4 opacity-70"
                  resizeMode="contain"
                />

                <Text className="text-sm font-saansSemiBold text-gray-700">
                  {formatNoticeDate(notice.createdAt)}
                </Text>
              </View>
            </View>

            <RichText html={notice.content} contentWidth={imageWidth - 40} />
          </View>

          {notice.imageUrl ? (
            <Image
              source={{ uri: notice.imageUrl }}
              className="w-full"
              resizeMode="cover"
              style={{
                height: imageHeight ?? 220,
              }}
              onLoad={(event) => {
                const { width: originalWidth, height: originalHeight } =
                  event.nativeEvent.source;

                if (originalWidth && originalHeight) {
                  const calculatedHeight =
                    (imageWidth * originalHeight) / originalWidth;

                  setImageHeight(calculatedHeight);
                }
              }}
            />
          ) : null}
        </LinearGradient>
      </View>
    </View>
  );
}

function formatNoticeDate(date: string) {
  try {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}
