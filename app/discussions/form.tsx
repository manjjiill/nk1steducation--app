import { BackButton } from "@/components/ui/StickyBackButton";
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Keyboard,
  Dimensions,
  Platform,
  ActivityIndicator,
  type GestureResponderEvent,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import type { RichEditor } from "react-native-pell-rich-editor";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import DiscussionPostForm, {
  DiscussionFormValues,
} from "@/components/Forms/DiscussionPost";
import {
  useCreateDiscussionPost,
  useDiscussionPostDetails,
  useUpdateDiscussionPost,
} from "@/lib/api/discussion/discussion.hook";
import Toast from "react-native-toast-message";

const DiscussionForm = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<KeyboardAwareScrollView>(null);
  const contentEditorRef = useRef<RichEditor>(null);
  const contentEditorContainerRef = useRef<View>(null);
  const touchStartRef = useRef({ x: 0, y: 0 });
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const { slug, discussionId } = useLocalSearchParams();

  const batchId = Array.isArray(slug) ? slug[0] : slug;
  const postId = Array.isArray(discussionId) ? discussionId[0] : discussionId;

  const isUpdateMode = Boolean(postId);

  useEffect(() => {
    if (Platform.OS !== "android") {
      return;
    }

    const showSubscription = Keyboard.addListener(
      "keyboardDidShow",
      (event) => {
        console.log(
          "[DiscussionForm] Android keyboard coordinates:",
          JSON.stringify(event.endCoordinates),
          JSON.stringify(Dimensions.get("screen")),
          JSON.stringify(Dimensions.get("window")),
        );
        setKeyboardHeight(event.endCoordinates.height);
      },
    );

    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      console.log("[DiscussionForm] Android keyboard hidden");
      setKeyboardHeight(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const createDiscussionPost = useCreateDiscussionPost(batchId);
  const updateDiscussionPost = useUpdateDiscussionPost(batchId, postId);

  const { data: discussionPost, isLoading: isDiscussionLoading } =
    useDiscussionPostDetails(batchId, postId);

  const isSubmitting =
    createDiscussionPost.isPending || updateDiscussionPost.isPending;

  const handleScreenTouchStart = (event: GestureResponderEvent) => {
    if (Platform.OS !== "android") {
      return;
    }

    touchStartRef.current = {
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY,
    };
  };

  const handleScreenTouchEnd = (event: GestureResponderEvent) => {
    if (Platform.OS !== "android" || keyboardHeight === 0) {
      return;
    }

    const touchX = event.nativeEvent.pageX;
    const touchY = event.nativeEvent.pageY;
    const didDrag =
      Math.abs(touchX - touchStartRef.current.x) > 10 ||
      Math.abs(touchY - touchStartRef.current.y) > 10;

    if (didDrag) {
      return;
    }

    contentEditorContainerRef.current?.measureInWindow(
      (editorX, editorY, editorWidth, editorHeight) => {
        const touchedEditor =
          touchX >= editorX &&
          touchX <= editorX + editorWidth &&
          touchY >= editorY &&
          touchY <= editorY + editorHeight;

        if (!touchedEditor) {
          console.log("[DiscussionForm] Dismissing keyboard after outside tap");
          contentEditorRef.current?.blurContentEditor();
          Keyboard.dismiss();
        }
      },
    );
  };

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
    <SafeAreaView
      className="flex-1 bg-white"
      onTouchStart={handleScreenTouchStart}
      onTouchEnd={handleScreenTouchEnd}
    >
      <View className="relative flex-row items-center justify-center mb-6 h-[5rem] border-b border-black/10 px-5">
        <BackButton
          onPress={() => router.back()}
          disabled={isSubmitting}
          className="absolute left-5"
        />

        <Text className="text-xl font-editorialMedium capitalize tracking-tight text-dark-primary text-center">
          {isUpdateMode ? "Update Discussion" : "Add Discussion"}
        </Text>
      </View>

      {/*
       * KeyboardAwareScrollView already adjusts its viewport for the keyboard.
       * Wrapping it in an iOS KeyboardAvoidingView made both components apply
       * the keyboard inset, which could scroll the form far past the editor.
       * Keep the Android inset workaround, but let the aware scroll view own
       * keyboard movement on iOS.
       */}
      <View
        style={{
          flex: 1,
          paddingBottom:
            Platform.OS === "android"
              ? Math.max(0, keyboardHeight - insets.bottom)
              : 0,
        }}
      >
        <KeyboardAwareScrollView
          ref={scrollViewRef}
          style={{ flex: 1 }}
          contentContainerStyle={{
            padding: 20,
            paddingBottom: Platform.OS === "android" ? 32 : 24,
            flexGrow: 1,
          }}
          enableOnAndroid
          enableAutomaticScroll
          enableResetScrollToCoords={false}
          extraHeight={Platform.OS === "android" ? 120 : 20}
          extraScrollHeight={Platform.OS === "android" ? 64 : 24}
          keyboardOpeningTime={Platform.OS === "ios" ? 250 : 0}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === "ios" ? "interactive" : "on-drag"
          }
          nestedScrollEnabled
        >
          <DiscussionPostForm
            mode={isUpdateMode ? "update" : "create"}
            initialValues={initialValues}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            contentEditorRef={contentEditorRef}
            contentEditorContainerRef={contentEditorContainerRef}
            onContentFocus={() => {
              if (Platform.OS !== "android") {
                return;
              }

              setTimeout(() => {
                scrollViewRef.current?.scrollToPosition(0, 150, true);
              }, 250);
            }}
          />
        </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
};

export default DiscussionForm;
