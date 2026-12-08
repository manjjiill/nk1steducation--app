import { StickyBackSlot } from "@/components/ui/StickyBackButton";
import React, { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";
import { PullToRefreshFlatList } from "@/components/ui/PullToRefresh";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import type { ColorValue, ImageSourcePropType } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { H1, P } from "@/components/ui/Typography";
import { usePublicBatch } from "@/lib/api/batch/batch.hook";
import { getBatchContent } from "@/lib/api/batch/batch.api";
import { normalizeWhatsappUrl } from "@/utils/openWhatsapp";
import { useAuth } from "@/lib/api/auth/auth.hook";
import { Button } from "@/components/ui/Button";
import NoResults from "@/components/ui/NoResults";
import StartBatchToggle from "@/components/Batch/StartBatchToggle";
import { clearStartBatch, useStartBatchSlug } from "@/lib/home/startBatch";

type TabKey = "live" | "videos" | "exams" | "notes" | "notice" | "discussion";

type Item = {
  key: TabKey;
  title: string;
  icon: ImageSourcePropType;
  gradient: readonly [ColorValue, ColorValue, ...ColorValue[]];
};

const ITEMS: Item[] = [
  {
    key: "live",
    title: "Live Class",
    icon: require("../../../../assets/icons/live.png"),
    gradient: ["#7C3AED", "#A78BFA"],
  },
  {
    key: "videos",
    title: "Recorded Videos",
    icon: require("../../../../assets/icons/video.png"),
    gradient: ["#2563EB", "#60A5FA"],
  },
  {
    key: "exams",
    title: "Exams",
    icon: require("../../../../assets/icons/exam.png"),
    gradient: ["#F59E0B", "#FCD34D"],
  },
  {
    key: "notes",
    title: "Notes",
    icon: require("../../../../assets/icons/notes.png"),
    gradient: ["#10B981", "#6EE7B7"],
  },
  {
    key: "notice",
    title: "Notice",
    icon: require("../../../../assets/icons/notice.png"),
    gradient: ["#F093FB", "#F5576C"],
  },
  {
    key: "discussion",
    title: "Discussion",
    icon: require("../../../../assets/icons/discussion.png"),
    gradient: ["#667eea", "#764ba2"],
  },
];

const PurchasedBatchDetails = () => {
  const { slug, from } = useLocalSearchParams();

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const { user, isLoadingUser } = useAuth();
  const { batch, isLoadingBatch, errorBatch, refetchBatch } =
    usePublicBatch(batchSlug);

  /*
   * The exams and discussion screens look the batch up by id, this screen by
   * slug. Store the loaded batch under its id as well, so those screens open
   * with it already available and do not fetch it a second time.
   */
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (batch?._id && batch._id !== batchSlug) {
      queryClient.setQueryData(["batches", "public", batch._id], batch);
    }
  }, [batch, batchSlug, queryClient]);

  const isAdmin = user?.role === "admin";
  const hasPurchased = Boolean(batch?.isPurchased);
  const hasAccess = isAdmin || hasPurchased;

  /*
   * Load the notes and recorded videos while the student is still on this
   * menu, so those two screens open with their content already there.
   */
  const prefetchSlug = hasAccess ? batch?.slug?.trim() : undefined;

  useEffect(() => {
    if (!prefetchSlug) return;

    for (const tab of ["notes", "recordedClasses"] as const) {
      void queryClient.prefetchQuery({
        queryKey: ["batch-content", prefetchSlug, tab],
        queryFn: () => getBatchContent(prefetchSlug, tab),
        // Same freshness as useBatchContent, so nothing is fetched twice.
        staleTime: 1000 * 60 * 10,
        retry: false,
      });
    }
  }, [prefetchSlug, queryClient]);

  /*
   * This screen can be opened with either a batch slug or a MongoDB ID because
   * usePublicBatch supports both. The batch-content API, however, accepts only
   * the slug. Always use the canonical slug returned by the batch response for
   * content routes so repeated navigation cannot turn a valid request into a
   * /batch-content/:id 404.
   */
  const contentBatchSlug = batch?.slug?.trim() || batchSlug;

  /*
   * Pull down to reload the batch (which also re-checks access) and the
   * notes and recorded videos prefetched for this batch.
   */
  const handleRefresh = async () => {
    await Promise.all([
      refetchBatch(),
      contentBatchSlug
        ? queryClient.invalidateQueries({
            queryKey: ["batch-content", contentBatchSlug],
          })
        : undefined,
    ]);
  };

  const TAB_ROUTES: Record<TabKey, string> = {
    live: `/batches/details/${contentBatchSlug}/live`,
    videos: `/batches/details/${contentBatchSlug}/recorded-videos`,
    exams: `/batches/details/${batch?._id}/exams`,
    notes: `/batches/details/${contentBatchSlug}/notes`,
    notice: `/batches/details/${contentBatchSlug}/notice`,
    discussion: `/batches/details/${batch?._id}/discussion`,
  };

  useEffect(() => {
    if (isLoadingUser || isLoadingBatch) return;
    if (!batchSlug) return;

    if (!user) {
      router.replace("/login");
      return;
    }
  }, [isLoadingUser, isLoadingBatch, user, batchSlug]);

  /*
   * A start batch the student can no longer open (access ended) must not
   * keep hijacking app launch.
   */
  const startBatchSlug = useStartBatchSlug(user?._id);
  const lostStartBatch =
    Boolean(batch) && !hasAccess && startBatchSlug === batch?.slug;

  useEffect(() => {
    if (lostStartBatch) void clearStartBatch();
  }, [lostStartBatch]);

  const handleOpenWhatsapp = async () => {
    const link = batch?.whatsappGroupLink;

    if (!link) {
      Alert.alert(
        "WhatsApp group unavailable",
        "No WhatsApp group link is available for this batch.",
      );
      return;
    }

    const whatsappUrl = normalizeWhatsappUrl(link);

    try {
      const canOpen = await Linking.canOpenURL(whatsappUrl);

      if (!canOpen) {
        Alert.alert(
          "Cannot open WhatsApp",
          "Please make sure WhatsApp is installed or try opening the link in your browser.",
        );
        return;
      }

      await Linking.openURL(whatsappUrl);
    } catch (error) {
      Alert.alert(
        "Something went wrong",
        "Could not open the WhatsApp group link.",
      );
    }
  };

  const handleBack = () => {
    // Back to the screen the user came from (this page is in a real stack).
    if (router.canGoBack()) {
      router.back();
      return;
    }

    /*
     * Opened directly from a notification or a link: go to where the link
     * said it came from, or else the user's own batches.
     */
    router.replace(((from as string) || "/profile/batches") as Href);
  };

  if (isLoadingUser || isLoadingBatch) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator />
        <Text className="mt-3 font-saansMedium text-sm text-gray-500">
          Loading batch...
        </Text>
      </View>
    );
  }

  if (!user) {
    return null;
  }

  // A failed request is not a missing batch: say so and offer a retry.
  if (!batch && errorBatch) {
    return (
      <View className="flex-1 flex items-center justify-center px-7">
        <NoResults
          icon={require("@/assets/icons/3d/no-result.webp")}
          title="Could not load this batch"
          description="Check your internet connection and try again."
          actionLabel="Try again"
          onAction={() => void refetchBatch()}
        />
      </View>
    );
  }

  if (!batch) {
    return (
      <View className="flex-1 flex items-center justify-center px-7">
        <NoResults
          icon={require("@/assets/icons/3d/no-result.webp")}
          title="This batch does not exist or is no longer available."
        />

        <Button
          title="browse batches"
          className="mt-6"
          textClassName="!text-sm"
          onPress={() => router.replace(`/batches` as any)}
        />
      </View>
    );
  }

  if (!hasAccess) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-6">
        <Image
          source={require("@/assets/icons/3d/restrict.webp")}
          className="w-[12rem] h-[12rem] mb-4"
          resizeMode="contain"
        />

        <Text className="text-center font-editorialMedium capitalize tracking-tight text-xl text-black">
          Access restricted
        </Text>

        <Text className="mt-5 mb-5 text-center font-saansRegular tracking-tight text-base leading-5 text-gray-600">
          You need to purchase this batch before accessing live classes, videos,
          exams, notes, notices, and discussions.
        </Text>

        <Button
          title="View batch"
          className="mt-6"
          textClassName="!text-sm"
          onPress={() => router.replace(`/batches/${batchSlug}` as any)}
        />

        <Pressable onPress={() => router.replace("/batches")} className="mt-4">
          <Text className="font-editorialRegular underline capitalize text-lg text-light-primary">
            Browse batches
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      <PullToRefreshFlatList
        data={[]}
        renderItem={() => null}
        onRefresh={handleRefresh}
        minimumRefreshDurationMs={1100}
        indicatorTopOffset={insets.top + 10}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
        ListHeaderComponent={
          <ImageBackground
            source={require("@/assets/images/page-banner-2.jpg")}
            resizeMode="cover"
            className="min-h-screen"
          >
            <SafeAreaView
              edges={["top"]}
              className="flex-1 px-4 pb-[10rem] pt-2"
            >
              <View className="flex-1 justify-between">
                <View>
                  <View className="flex-row items-center justify-between">
                    <StickyBackSlot onPress={handleBack} />

                    {batch.slug ? (
                      <StartBatchToggle
                        userId={user._id}
                        slug={batch.slug}
                        title={batch.title}
                      />
                    ) : null}
                  </View>

                  <View className="mt-[3.5rem] flex-col items-start px-2.5">
                    <H1 className="font-editorialRegular !text-3xl !text-black/80">
                      {batch?.title || "Batch Details"}
                    </H1>

                    <P className="mt-2 text-dark-secondary">
                      Your classes, recordings, notes and exams, all in one
                      place.
                    </P>

                    <View className="flex-row flex-wrap justify-between gap-y-10 mt-10 bg-white/50 py-[2rem] rounded-3xl">
                      {ITEMS.map((item) => {
                        return (
                          <Pressable
                            key={item.key}
                            onPress={() => {
                              if (!contentBatchSlug) return;

                              router.push(TAB_ROUTES[item.key] as any);
                            }}
                            className="w-[50%] flex-col items-center gap-y-3.5"
                          >
                            <LinearGradient
                              colors={item.gradient}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 1 }}
                              style={{
                                width: 85,
                                height: 85,
                                borderRadius: 20,
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <Image
                                source={item.icon}
                                style={{
                                  width: 35,
                                  height: 35,
                                  tintColor: "#fff",
                                }}
                                resizeMode="contain"
                              />
                            </LinearGradient>

                            <Text
                              className={`text-center tracking-tight font-saansMedium text-[1.1rem]`}
                            >
                              {item.title}
                            </Text>
                          </Pressable>
                        );
                      })}

                      {/* Last tile: the batch's WhatsApp group, when it has one. */}
                      {batch?.whatsappGroupLink ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Join the batch WhatsApp group"
                          onPress={handleOpenWhatsapp}
                          className="w-[50%] flex-col items-center gap-y-3.5"
                        >
                          <LinearGradient
                            colors={["#4ADE80", "#16A34A"]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={{
                              width: 85,
                              height: 85,
                              borderRadius: 20,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Ionicons
                              name="logo-whatsapp"
                              size={38}
                              color="#fff"
                            />
                          </LinearGradient>

                          <Text className="text-center tracking-tight font-saansMedium text-[1.1rem]">
                            WhatsApp Group
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                </View>
              </View>
            </SafeAreaView>
          </ImageBackground>
        }
      />
    </View>
  );
};

export default PurchasedBatchDetails;
