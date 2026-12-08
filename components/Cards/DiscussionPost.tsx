import React, { useMemo, useState } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { RichText } from "@/components/ui/RichText";
import { formatTimeAgo } from "@/utils";
import AnimatedHeartButton from "../ui/HeartButton";
import Toast from "react-native-toast-message";
import RemoteImage from "../ui/RemoteImage";

export type DiscussionPostUser = {
  _id?: string;
  name?: string;
  photo?: string;
};

export type DiscussionPost = {
  _id: string;
  user?: DiscussionPostUser;
  type: "academic" | "non_academic";
  content: string;
  imageUrl?: string | null;
  upvoteCount?: number;
  replyCount?: number;
  createdAt: string;
  isMine?: boolean;
  isUpvoted?: boolean;
};

type DiscussionPostCardProps = {
  post: DiscussionPost;
  onOpenPress?: (post: DiscussionPost) => void;
  onReplyPress?: (post: DiscussionPost) => void;
  onUpdatePress?: (post: DiscussionPost) => void;
  onDeletePress?: (post: DiscussionPost) => void;
  onUpvotePress?: (post: DiscussionPost) => void | Promise<void>;
  isBlocked?: boolean;
  isMuted?: boolean;
};

export function DiscussionPostCard({
  post,
  onOpenPress,
  onReplyPress,
  onUpdatePress,
  onDeletePress,
  onUpvotePress,
  isBlocked,
  isMuted,
}: DiscussionPostCardProps) {
  const { width } = useWindowDimensions();
  const [imageHeight, setImageHeight] = useState<number | null>(null);
  const [menuVisible, setMenuVisible] = useState(false);

  const listHorizontalPadding = 16 * 2;
  const cardInnerGap = 20 * 2;
  const imageWidth = width - listHorizontalPadding - cardInnerGap;

  const userName = post.user?.name || "Unknown User";
  const avatarInitial = userName.charAt(0).toUpperCase();

  const postedAgo = useMemo(
    () => formatTimeAgo(post.createdAt),
    [post.createdAt],
  );

  const isOwner = Boolean(post.isMine ?? false);

  const handleUpdatePress = () => {
    setMenuVisible(false);
    onUpdatePress?.(post);
  };

  const handleDeletePress = () => {
    setMenuVisible(false);
    onDeletePress?.(post);
  };

  const handleUpvotePress = async () => {
    await onUpvotePress?.(post);
  };

  const handleOpenPress = () => {
    if (menuVisible) {
      setMenuVisible(false);
      return;
    }

    onOpenPress?.(post);
  };

  return (
    <Pressable onPress={handleOpenPress} className="mb-6 rounded-3xl">
      <View className="overflow-hidden rounded-2xl">
        <LinearGradient
          colors={["#fff1f7", "#eef6ff"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View className="p-5 relative z-20" style={{ elevation: 20 }}>
            <Pressable
              onPress={() => {}}
              className="mb-5 flex-row items-center gap-3 relative z-20"
            >
              {post.user?.photo ? (
                <RemoteImage
                  source={{ uri: post.user.photo }}
                  className="h-12 w-12 rounded-full bg-gray-200"
                  resizeMode="cover"
                />
              ) : (
                <View className="h-12 w-12 rounded-full bg-white/70 items-center justify-center">
                  <Text className="text-lg font-saansSemiBold text-dark-primary">
                    {avatarInitial}
                  </Text>
                </View>
              )}

              <View className="flex-1">
                <Text className="text-base font-saansSemiBold text-dark-primary">
                  {userName}
                </Text>

                <Text className="mt-0.5 text-sm font-saansRegular text-gray-600">
                  {postedAgo}
                </Text>
              </View>

              {isOwner ? (
                <View className="relative">
                  <Pressable
                    onPress={() => setMenuVisible((prev) => !prev)}
                    hitSlop={10}
                    className="h-9 w-9 rounded-full items-center justify-center bg-white/60"
                  >
                    <Ionicons
                      name="ellipsis-vertical"
                      size={20}
                      color="#374151"
                    />
                  </Pressable>

                  {menuVisible ? (
                    <>
                      <Pressable
                        className="absolute -inset-[999px] z-10"
                        onPress={() => setMenuVisible(false)}
                      />

                      <View className="absolute right-0 top-11 z-[9999] w-48 rounded-2xl bg-white shadow-lg border border-black/10 overflow-hidden">
                        <Pressable
                          onPress={handleUpdatePress}
                          className="flex-row items-center gap-3 px-4 py-3 active:bg-gray-100"
                        >
                          <Ionicons
                            name="create-outline"
                            size={18}
                            color="#374151"
                          />

                          <Text className="text-sm font-saansSemiBold text-gray-700">
                            Update Discussion
                          </Text>
                        </Pressable>

                        <View className="h-[1px] bg-gray-100" />

                        <Pressable
                          onPress={handleDeletePress}
                          className="flex-row items-center gap-3 px-4 py-3 active:bg-red-50"
                        >
                          <Ionicons
                            name="trash-outline"
                            size={18}
                            color="#dc2626"
                          />

                          <Text className="text-sm font-saansSemiBold text-red-600">
                            Delete Discussion
                          </Text>
                        </Pressable>
                      </View>
                    </>
                  ) : null}
                </View>
              ) : null}
            </Pressable>

            <View>
              <RichText html={post.content} contentWidth={imageWidth} />
            </View>
          </View>

          {post.imageUrl ? (
            <View className="px-5 mb-[2.25rem]">
              <RemoteImage
                source={{ uri: post.imageUrl }}
                className="w-full rounded-xl"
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
            </View>
          ) : null}

          <View className="flex-row items-center justify-between px-5 py-4 border-t border-black/10">
            <Pressable
              onPress={(event) => {
                event.stopPropagation?.();
                onReplyPress?.(post);
              }}
              className="flex-row items-center gap-2"
            >
              <Ionicons name="chatbubble-outline" size={21} color="#374151" />

              <Text className="text-sm font-saansSemiBold text-gray-700">
                {post.replyCount ?? 0} Reply
              </Text>
            </Pressable>

            <AnimatedHeartButton
              initialCount={post.upvoteCount ?? 0}
              initialUpvoted={Boolean(post.isUpvoted)}
              onChange={handleUpvotePress}
              isBlocked={isBlocked}
              isMuted={isMuted}
            />
          </View>
        </LinearGradient>
      </View>
    </Pressable>
  );
}
