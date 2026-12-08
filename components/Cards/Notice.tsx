import React, { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Notice } from "../../lib/api/notice/notice.type";
import { RichText } from "../ui/RichText";
import RemoteImage from "../ui/RemoteImage";

type NoticeCardProps = {
  notice: Notice;
};

export function NoticeCard({ notice }: NoticeCardProps) {
  const [contentWidth, setContentWidth] = useState(0);
  const [imageRatio, setImageRatio] = useState(16 / 9);
  useEffect(() => {
    setImageRatio(16 / 9);
  }, [notice.imageUrl]);

  return (
    <View className="mb-8 rounded-3xl">
      <View className="overflow-hidden rounded-2xl">
        <LinearGradient
          colors={["#fff1f7", "#eef6ff"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View className="p-5">
            <View
              onLayout={(event) =>
                setContentWidth(event.nativeEvent.layout.width)
              }
            >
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
              {contentWidth > 0 ? (
                <RichText
                  html={notice.content}
                  contentWidth={contentWidth}
                  variant="notice"
                />
              ) : null}
            </View>

            {notice.imageUrl ? (
              <RemoteImage
                source={{ uri: notice.imageUrl }}
                className="mt-4 w-full rounded-xl"
                resizeMode="contain"
                accessibilityLabel={`Image attached to notice: ${notice.title}`}
                style={{ aspectRatio: imageRatio }}
                onLoad={({ nativeEvent }) => {
                  const { width, height } = nativeEvent.source;
                  if (width > 0 && height > 0) setImageRatio(width / height);
                }}
              />
            ) : null}
          </View>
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
