import React from "react";
import NoResults from "../../ui/NoResults";
import ZoomLiveClass from "./Zoom/ZoomLiveClass";
import { PageBanner } from "../../ui/PageBanner";
import {
  KeyboardAvoidingView,
  View,
  Platform,
  ActivityIndicator,
} from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { useLocalSearchParams } from "expo-router";
import { useBatchContent } from "../../../lib/api/batch/batch.hook";

const Live = () => {
  const { slug } = useLocalSearchParams();

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const { batchContent, isLoadingBatchContent, errorBatchContent } =
    useBatchContent(batchSlug, "liveClass");

  const liveClass = batchContent?.liveClasses?.[0];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-white"
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <PageBanner
          title="Live Class"
          subtitle="Join your ongoing sessions and upcoming live classes"
          backHref={{
            pathname: "/batches/details/[slug]",
            params: {
              slug: batchSlug,
            },
          }}
        />

        <View className="px-5 pt-6 mb-[5rem]">
          {isLoadingBatchContent ? (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator />
            </View>
          ) : errorBatchContent ? (
            <NoResults
              icon={require("../../../assets/icons/3d/video.webp")}
              title="Could not load live class"
              description="Something went wrong while loading your live class."
              backButton
            />
          ) : !liveClass ? (
            <NoResults
              icon={require("../../../assets/icons/3d/no-result.webp")}
              title="No live class"
              description="There is no active live class available right now."
              backButton
            />
          ) : (
            <>
              <ZoomLiveClass data={liveClass} />
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default Live;
