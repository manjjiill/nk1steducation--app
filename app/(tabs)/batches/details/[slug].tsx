import React, { useEffect } from "react";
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
import { ScrollView } from "react-native-gesture-handler";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { ColorValue, ImageSourcePropType } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { H1, P } from "@/components/ui/Typography";
import { usePublicBatch } from "@/lib/api/batch/batch.hook";
import { normalizeWhatsappUrl } from "@/utils/openWhatsapp";
import { useAuth } from "@/lib/api/auth/auth.hook";
import { Button } from "@/components/ui/Button";
import NoResults from "@/components/ui/NoResults";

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
  const { batch, isLoadingBatch } = usePublicBatch(batchSlug);

  const isAdmin = user?.role === "admin";
  const hasPurchased = Boolean(batch?.isPurchased);
  const hasAccess = isAdmin || hasPurchased;

  const TAB_ROUTES: Record<TabKey, string> = {
    live: `/batches/details/${batchSlug}/live`,
    videos: `/batches/details/${batchSlug}/recorded-videos`,
    exams: `/batches/details/${batch?._id}/exams`,
    notes: `/batches/details/${batchSlug}/notes`,
    notice: `/batches/details/${batchSlug}/notice`,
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
    if (from) {
      router.replace(from as string);
      return;
    }

    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace(`/batches/${batchSlug}`);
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
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="flex-grow"
      >
        <ImageBackground
          source={require("@/assets/images/page-banner-2.jpg")}
          resizeMode="cover"
          className="min-h-screen"
        >
          <SafeAreaView edges={["top"]} className="flex-1 px-4 pb-[10rem] pt-2">
            <View className="flex-1 justify-between">
              <View>
                <View className="flex-row items-center justify-between">
                  <Pressable
                    onPress={handleBack}
                    className="h-[3.25rem] aspect-square items-center justify-center rounded-full bg-white"
                  >
                    <Ionicons name="arrow-back" size={17} color="#5749da" />
                  </Pressable>
                </View>

                <View className="mt-[3.5rem] flex-col items-start px-2.5">
                  <H1 className="font-editorialRegular !text-3xl !text-black/80">
                    {batch?.title || "Batch Details"}
                  </H1>

                  <P className="mt-2 text-dark-secondary">
                    Get access to live class, recorded class, notes, test exams.
                  </P>

                  <View className="flex-row flex-wrap justify-between gap-y-10 mt-10 bg-white/50 py-[2rem] rounded-3xl">
                    {ITEMS.map((item) => {
                      return (
                        <Pressable
                          key={item.key}
                          onPress={() => {
                            if (!batchSlug) return;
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
                  </View>
                </View>
              </View>

              {batch?.whatsappGroupLink ? (
                <Pressable
                  onPress={handleOpenWhatsapp}
                  className="mt-10 w-full items-end"
                >
                  <View className="h-[3.75rem] aspect-square items-center justify-center rounded-full bg-white">
                    <Image
                      source={require("@/assets/icons/whatsapp.png")}
                      className="h-8 w-8"
                      resizeMode="contain"
                    />
                  </View>

                  <View className="mt-2 items-end">
                    <Text className="font-saansSemiBold text-sm uppercase tracking-tight text-light-primary">
                      Join our
                    </Text>
                    <Text className="font-saansSemiBold text-sm uppercase tracking-tight text-light-primary">
                      Whatsapp Group
                    </Text>
                  </View>
                </Pressable>
              ) : null}
            </View>
          </SafeAreaView>
        </ImageBackground>
      </ScrollView>
    </View>
  );
};

export default PurchasedBatchDetails;
