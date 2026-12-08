import React, { useCallback, useState } from "react";
import NoResults from "../../ui/NoResults";
import ZoomLiveClass from "./Zoom/ZoomLiveClass";
import { PageBanner } from "../../ui/PageBanner";
import {
  KeyboardAvoidingView,
  View,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useBatchContent } from "../../../lib/api/batch/batch.hook";
import ZoomProvider from "@/components/Providers/ZoomProvider";
import { useAuth } from "@/lib/api/auth/auth.hook";
import { PullToRefreshFlatList } from "@/components/ui/PullToRefresh";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const Live = () => {
  const insets = useSafeAreaInsets();
  const { slug } = useLocalSearchParams();
  const { user } = useAuth();

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const {
    batchContent,
    isLoadingBatchContent,
    errorBatchContent,
    refetchBatchContent,
  } = useBatchContent(batchSlug, "liveClass");

  const liveClass = batchContent?.liveClasses?.[0];

  /*
   * Which class is live changes by the minute, but batch content is cached
   * and this screen stays mounted inside the tab navigator. Without a refresh
   * on every visit, opening a "class is starting" notification could show the
   * previous class, and joining that one fails because it is no longer active.
   * The class card is held back until the refresh settles so a stale class can
   * never be joined.
   */
  const [isRefreshingOnFocus, setIsRefreshingOnFocus] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!batchSlug) {
        setIsRefreshingOnFocus(false);
        return;
      }

      let active = true;

      setIsRefreshingOnFocus(true);

      // `cancelRefetch: false` joins a fetch already in flight (first mount).
      void refetchBatchContent({ cancelRefetch: false }).finally(() => {
        if (active) {
          setIsRefreshingOnFocus(false);
        }
      });

      return () => {
        active = false;
      };
    }, [batchSlug, refetchBatchContent]),
  );

  const handleClassUnavailable = useCallback(() => {
    void refetchBatchContent();
  }, [refetchBatchContent]);

  return (
    <ZoomProvider refreshKey={user?._id ?? "guest"}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 bg-white"
      >
        <PullToRefreshFlatList
          data={["live-class"]}
          keyExtractor={(item) => item}
          minimumRefreshDurationMs={1100}
          indicatorTopOffset={insets.top + 10}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 80, flexGrow: 1 }}
          onRefresh={async () => {
            await refetchBatchContent();
          }}
          renderItem={() => (
            <>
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
                {isLoadingBatchContent || isRefreshingOnFocus ? (
                  <View className="py-20 items-center justify-center">
                    <ActivityIndicator />
                  </View>
                ) : errorBatchContent && !liveClass ? (
                  <NoResults
                    icon={require("../../../assets/icons/3d/video.webp")}
                    title="Could not load live class"
                    description="Check your internet connection and try again."
                    actionLabel="Try again"
                    onAction={() => void refetchBatchContent()}
                    backButton
                    backHref={{
                      pathname: "/batches/details/[slug]",
                      params: {
                        slug: batchSlug,
                      },
                    }}
                  />
                ) : !liveClass ? (
                  <NoResults
                    icon={require("../../../assets/icons/3d/no-result.webp")}
                    title="No live class"
                    description="There is no active live class available right now."
                    backButton
                    backHref={{
                      pathname: "/batches/details/[slug]",
                      params: {
                        slug: batchSlug,
                      },
                    }}
                  />
                ) : (
                  <ZoomLiveClass
                    key={liveClass._id}
                    data={liveClass}
                    onClassUnavailable={handleClassUnavailable}
                  />
                )}
              </View>
            </>
          )}
        />
      </KeyboardAvoidingView>
    </ZoomProvider>
  );
};

export default Live;
