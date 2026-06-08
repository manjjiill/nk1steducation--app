import React from "react";
import {
  View,
  Text,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import DiscussionPostForm, {
  DiscussionFormValues,
} from "@/components/Forms/DiscussionPost";
import { ScrollView } from "react-native-gesture-handler";
import {
  useCreateDiscussionPost,
  useDiscussionPostDetails,
  useUpdateDiscussionPost,
} from "@/lib/api/discussion/discussion.hook";
import Toast from "react-native-toast-message";

const DiscussionForm = () => {
  const router = useRouter();

  const { slug, discussionId } = useLocalSearchParams();

  const batchId = Array.isArray(slug) ? slug[0] : slug;
  const postId = Array.isArray(discussionId) ? discussionId[0] : discussionId;

  const isUpdateMode = Boolean(postId);

  const createDiscussionPost = useCreateDiscussionPost(batchId);
  const updateDiscussionPost = useUpdateDiscussionPost(batchId, postId);

  const { data: discussionPost, isLoading: isDiscussionLoading } =
    useDiscussionPostDetails(batchId, postId);

  const isSubmitting =
    createDiscussionPost.isPending || updateDiscussionPost.isPending;

  const handleSubmit = async (values: DiscussionFormValues) => {
    if (!batchId) {
      Toast.show({
        type: "error",
        text1: "Batch ID is missing.",
      });
      return;
    }

    try {
      if (isUpdateMode) {
        if (!postId) {
          Toast.show({
            type: "error",
            text1: "Discussion ID is missing.",
          });
          return;
        }

        const updatedPost = await updateDiscussionPost.mutateAsync({
          type: values.type,
          content: values.content,
          discussionImage: values.discussionImage,
        });

        if (!updatedPost) {
          Toast.show({
            type: "error",
            text1: "Failed to update discussion.",
          });
          return;
        }

        Toast.show({
          type: "success",
          text1: "Discussion updated successfully.",
        });

        router.back();
        return;
      }

      const createdPost = await createDiscussionPost.mutateAsync({
        type: values.type,
        content: values.content,
        discussionImage: values.discussionImage,
      });

      if (!createdPost) {
        Toast.show({
          type: "error",
          text1: "Failed to create discussion.",
        });
        return;
      }

      Toast.show({
        type: "success",
        text1: "Discussion created successfully.",
      });

      router.back();
    } catch (error) {
      console.log("DISCUSSION FORM SUBMIT ERROR:", error);

      Toast.show({
        type: "error",
        text1: isUpdateMode
          ? "Failed to update discussion."
          : "Failed to create discussion.",
        text2: "Please try again.",
      });
    }
  };

  const initialValues: DiscussionFormValues = {
    type: discussionPost?.type ?? "academic",
    content: discussionPost?.content ?? "",
    discussionImage: discussionPost?.imageUrl
      ? {
          uri: discussionPost.imageUrl,
          fileName: "existing-discussion-image.jpg",
          mimeType: "image/jpeg",
        }
      : null,
  };

  if (isUpdateMode && isDiscussionLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
          <Text className="mt-3 text-sm text-gray-500">
            Loading discussion...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="relative flex-row items-center justify-center mb-6 h-[5rem] border-b border-black/10 px-5">
        <Pressable
          onPress={() => router.back()}
          disabled={isSubmitting}
          className="absolute left-5 h-10 w-10 rounded-full bg-gray-100 items-center justify-center"
        >
          <Ionicons name="arrow-back" size={22} color="#111" />
        </Pressable>

        <Text className="text-xl font-editorialMedium capitalize tracking-tight text-dark-primary text-center">
          {isUpdateMode ? "Update Discussion" : "Add Discussion"}
        </Text>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            padding: 20,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <DiscussionPostForm
            mode={isUpdateMode ? "update" : "create"}
            initialValues={initialValues}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default DiscussionForm;
