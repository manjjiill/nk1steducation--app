import ParticipantsStack from "../../../components/ui/ParticipantsStack";
import ContentCard from "../../../components/Cards/Content";
import NoResults from "../../../components/ui/NoResults";
import YoutubePlayer from "react-native-youtube-iframe";
import { View, Image, Text, ActivityIndicator } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { PageBanner } from "../../../components/ui/PageBanner";
import { H1, P } from "../../../components/ui/Typography";
import { Button } from "../../../components/ui/Button";
import { useLocalSearchParams, useRouter } from "expo-router";
import { usePublicBatch } from "../../../lib/api/batch/batch.hook";
import { useMemo } from "react";
import {
  getYoutubeVideoId,
  hasMeaningfulHtml,
  openSafeLink,
} from "../../../utils";
import { useWindowDimensions } from "react-native";
import { RichText } from "../../../components/ui/RichText";
import Toast from "react-native-toast-message";
import { PullToRefresh } from "@/components/ui/PullToRefresh";

const participantImages = [
  require("../../../assets/images/participants/1.jpeg"),
  require("../../../assets/images/participants/2.webp"),
  require("../../../assets/images/participants/3.jpeg"),
  require("../../../assets/images/participants/1.jpeg"),
  require("../../../assets/images/participants/2.webp"),
  require("../../../assets/images/participants/3.jpeg"),
];

const participants = participantImages.map((avatar, index) => ({
  id: String(index + 1),
  avatar,
}));

function formatDate(date?: string) {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getFakeEnrolledCount(seed?: string) {
  const value = seed || "batch";

  let hash = 0;

  for (let i = 0; i < value.length; i++) {
    hash = value.charCodeAt(i) + ((hash << 5) - hash);
  }

  return Math.abs(hash % 451) + 50; // 50 to 500
}

export default function BatchDetails() {
  const router = useRouter();
  const { slug } = useLocalSearchParams();
  const { width } = useWindowDimensions();

  const batchIdOrSlug = Array.isArray(slug) ? slug[0] : slug;

  const { batch, isLoadingBatch, errorBatch, refetchBatch } =
    usePublicBatch(batchIdOrSlug);

  const enrolledCount = useMemo(
    () => getFakeEnrolledCount(batch?._id || batch?.slug),
    [batch?._id, batch?.slug],
  );

  const videoId = getYoutubeVideoId(batch?.detailsVideo);

  const handleRefresh = async () => {
    await refetchBatch?.();
  };

  if (isLoadingBatch) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator />
        <Text className="mt-3 font-saansMedium text-gray-500">
          Loading batches...
        </Text>
      </View>
    );
  }

  if (errorBatch || !batch) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center px-6">
        <NoResults
          icon={require("../../../assets/icons/3d/no-result.webp")}
          title="No batches found"
          description="There are no batches available right now."
          backButton={true}
        />
      </View>
    );
  }

  const handleBuyNow = () => {
    if (!batch?.slug) {
      Toast.show({
        type: "error",
        text1: "Invalid batch link",
      });
      return;
    }

    const url = `https://www.nk1steducation.com/batches/${batch.slug}`;
    openSafeLink(url);
  };

  return (
    <View className="flex-1 bg-gray-50">
      <PullToRefresh
        onRefresh={handleRefresh}
        contentContainerClassName="pb-[8.5rem] flex-grow"
      >
        <PageBanner type="singleBatch" backHref={"/batches"}>
          <View className="mt-[1.5rem] w-full">
            <H1 className="font-editorialLight !text-3xl">{batch.title}</H1>

            <View className="flex flex-col gap-y-2 mt-5">
              <View className="flex flex-row items-center gap-4">
                <View className="w-[2.75rem] flex items-center justify-center h-auto aspect-square rounded-full bg-light-primary/20">
                  <Image
                    source={require("../../../assets/icons/person.png")}
                    className="h-6 w-6"
                    resizeMode="contain"
                  />
                </View>

                <Text className="font-saansMedium tracking-tighter text-base text-black/80">
                  For Students
                </Text>
              </View>

              <View className="flex flex-row items-center gap-4">
                <View className="w-[2.75rem] flex items-center justify-center h-auto aspect-square rounded-full bg-light-primary/20">
                  <Image
                    source={require("../../../assets/icons/calendar.png")}
                    className="h-6 w-6"
                    resizeMode="contain"
                  />
                </View>

                <View className="flex items-center flex-row gap-2">
                  <Text className="font-saansMedium tracking-tighter text-base text-black/80">
                    Starts on {formatDate(batch.startDate)}
                  </Text>

                  <View className="w-[2px] h-[1.75rem] bg-black/70" />

                  <Text className="font-saansMedium tracking-tighter text-base text-black/80">
                    Ends on {formatDate(batch.endDate)}
                  </Text>
                </View>
              </View>
            </View>

            <View className="mt-[1.5rem] border-t border-black/10 pt-[1.5rem] flex-row items-center justify-between">
              <ParticipantsStack
                participants={participants}
                totalParticipants={participants.length}
              />

              <P className="text-sm uppercase font-saansSemiBold !text-light-primary tracking-tighter">
                {enrolledCount}+ enrolled
              </P>
            </View>
          </View>

          <View className="flex-row gap-3 mt-[2.5rem]">
            {batch?.isPurchased ? (
              <Button
                variant="blockPrimary"
                title="Explore"
                onPress={() =>
                  router.push(`/batches/details/${batch.slug}` as any)
                }
                className="w-full"
                textClassName="uppercase font-saansBold text-sm"
              />
            ) : (
              <Button
                variant="blockPrimary"
                title="Buy Now"
                onPress={handleBuyNow}
                className="w-full"
                textClassName="uppercase font-saansBold text-sm"
              />
            )}
          </View>
        </PageBanner>

        <View className="mt-[2.5rem] mb-[2.5rem] w-[90%] self-center gap-y-6">
          {videoId ? (
            <ContentCard title="Introduction Video">
              <YoutubePlayer height={200} videoId={videoId} />
            </ContentCard>
          ) : null}

          
          {hasMeaningfulHtml(batch?.description) && (
            <ContentCard title="Batch Overview">
              <RichText
                html={batch.description ?? "<p>No description available.</p>"}
              />
            </ContentCard>
          )}
        </View>
      </PullToRefresh>
    </View>
  );
}
