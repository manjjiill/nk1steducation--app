import React, { useState } from "react";
import { Alert, Image, Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";

import { P } from "../ui/Typography";
import { formatTimeAgo } from "@/utils";
import AnimatedHeartButton from "../ui/HeartButton";
import { TextInput } from "react-native-gesture-handler";

export type DiscussionReply = {
  _id: string;
  content: string;
  createdAt: string;
  upvoteCount?: number;
  isUpvoted?: boolean;
  isOwner?: boolean;
  user: {
    name: string;
    avatarUrl?: string | null;
  };
};

type DiscussionReplyCardProps = {
  reply: DiscussionReply;
  onUpvotePress?: (reply: DiscussionReply) => void | Promise<void>;
  onDeletePress?: (reply: DiscussionReply) => void | Promise<void>;
  onUpdatePress?: (
    reply: DiscussionReply,
    content: string,
  ) => void | Promise<void>;
  isDeleting?: boolean;
  isUpdating?: boolean;
  isUpvoting?: boolean;
  isBlocked?: boolean;
  isMuted?: boolean;
};

function DiscussionReplyCard({
  reply,
  onUpvotePress,
  onDeletePress,
  onUpdatePress,
  isDeleting = false,
  isUpdating = false,
  isUpvoting = false,
  isBlocked,
  isMuted,
}: DiscussionReplyCardProps) {
  const [menuVisible, setMenuVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [content, setContent] = useState(reply.content);

  const userName = reply.user.name || "Unknown User";
  const avatarInitial = userName.charAt(0).toUpperCase();

  const isOwner = Boolean(reply.isOwner);

  const handleDeletePress = () => {
    setMenuVisible(false);

    Alert.alert(
      "Delete Reply",
      "Are you sure you want to delete this reply? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await onDeletePress?.(reply);
          },
        },
      ],
    );
  };

  const handleStartUpdate = () => {
    setMenuVisible(false);
    setContent(reply.content);
    setIsEditing(true);
  };

  const handleCancelUpdate = () => {
    setContent(reply.content);
    setIsEditing(false);
  };

  const handleSaveUpdate = async () => {
    const trimmedContent = content.trim();

    if (!trimmedContent) {
      return;
    }

    await onUpdatePress?.(reply, trimmedContent);
    setIsEditing(false);
  };

  const handleUpvotePress = async () => {
    if (isUpvoting) return;

    await onUpvotePress?.(reply);
  };

  return (
    <View className="mb-4 rounded-2xl bg-gray-100/90">
      <View className="px-5 pt-5 pb-2">
        <View className="mb-4 flex-row items-center gap-3">
          {reply.user.avatarUrl ? (
            <Image
              source={{ uri: reply.user.avatarUrl }}
              className="h-10 w-10 rounded-full bg-dark-primary"
              resizeMode="cover"
            />
          ) : (
            <View className="h-10 w-10 rounded-full bg-dark-primary items-center justify-center">
              <P className="text-base font-saansSemiBold text-white">
                {avatarInitial}
              </P>
            </View>
          )}

          <View className="flex-1">
            <P className="text-sm !font-saansSemiBold leading-[1] tracking-tight text-dark-primary">
              {userName}
            </P>

            <P className="text-xs text-black/60 font-saansRegular">
              {formatTimeAgo(reply.createdAt)}
            </P>
          </View>

          {isOwner ? (
            <View className="relative z-50" style={{ elevation: 50 }}>
              <Pressable
                onPress={() => setMenuVisible((prev) => !prev)}
                disabled={isDeleting || isUpdating}
                hitSlop={10}
                className="h-9 w-9 rounded-full items-center justify-center bg-white/70"
              >
                <Ionicons name="ellipsis-vertical" size={19} color="#374151" />
              </Pressable>

              {menuVisible ? (
                <View
                  className="absolute right-0 top-10 z-50 w-44 rounded-2xl bg-white shadow-lg border border-black/10 overflow-hidden"
                  style={{ elevation: 50 }}
                >
                  <Pressable
                    onPress={handleStartUpdate}
                    className="flex-row items-center gap-3 px-4 py-3 active:bg-gray-100"
                  >
                    <Ionicons name="create-outline" size={18} color="#374151" />

                    <P className="text-sm !font-saansSemiBold text-gray-700">
                      Update Reply
                    </P>
                  </Pressable>

                  <View className="h-[1px] bg-gray-100" />

                  <Pressable
                    onPress={handleDeletePress}
                    disabled={isDeleting}
                    className={`flex-row items-center gap-3 px-4 py-3 active:bg-red-50 ${
                      isDeleting ? "opacity-60" : ""
                    }`}
                  >
                    <Ionicons name="trash-outline" size={18} color="#dc2626" />

                    <P className="text-sm !font-saansSemiBold text-red-600">
                      {isDeleting ? "Deleting..." : "Delete Reply"}
                    </P>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        {isEditing ? (
          <View>
            <TextInput
              value={content}
              onChangeText={setContent}
              placeholder="Update your reply..."
              placeholderTextColor="rgba(0,0,0,0.45)"
              multiline
              editable={!isUpdating}
              className="min-h-[5rem] rounded-2xl bg-white px-4 py-3 text-base text-light-text font-saansRegular"
            />

            <View className="mt-3 flex-row items-center justify-end gap-3">
              <Pressable
                onPress={handleCancelUpdate}
                disabled={isUpdating}
                className="rounded-full border border-red-500 px-4 py-2"
              >
                <P className="text-xs uppercase tracking-tight !font-saansSemiBold text-red-600">
                  Cancel
                </P>
              </Pressable>

              <Pressable
                onPress={handleSaveUpdate}
                disabled={isUpdating || !content.trim()}
                className={`rounded-full bg-light-primary px-5 py-2 ${
                  isUpdating || !content.trim() ? "opacity-60" : ""
                }`}
              >
                <P className="text-xs uppercase tracking-tight !font-saansSemiBold text-white">
                  {isUpdating ? "Saving..." : "Save"}
                </P>
              </Pressable>
            </View>
          </View>
        ) : (
          <P className="text-base text-light-text font-saansRegular leading-5">
            {reply.content}
          </P>
        )}
      </View>

      <View className="mt-4 px-5 py-3 flex-row items-center justify-end border-t border-black/5 pt-3">
        <AnimatedHeartButton
          initialCount={reply.upvoteCount ?? 0}
          initialUpvoted={Boolean(reply.isUpvoted)}
          onChange={handleUpvotePress}
          isBlocked={isBlocked}
          isMuted={isMuted}
        />
      </View>
    </View>
  );
}

export default DiscussionReplyCard;
