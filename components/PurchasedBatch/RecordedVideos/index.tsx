import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { PageBanner } from "../../ui/PageBanner";
import NoResults from "../../ui/NoResults";
import RecordedVideoAccordion, {
  RecordedVideoSubjectSection,
} from "./RecordedVideoAccordion";
import RecordedVideosAllView from "./RecordedVideosAllView";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useBatchContent } from "../../../lib/api/batch/batch.hook";
import { RecordedClass } from "../../../lib/api/batch/batch.type";

const RecordedVideos = () => {
  const { slug } = useLocalSearchParams();

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const { batchContent, isLoadingBatchContent, errorBatchContent } =
    useBatchContent(batchSlug, "recordedClasses");

  const [selectedSubject, setSelectedSubject] =
    useState<RecordedVideoSubjectSection | null>(null);
  const [openAccordionId, setOpenAccordionId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      return () => {
        setOpenAccordionId(null);
        setSelectedSubject(null);
      };
    }, []),
  );

  const recordedVideos: RecordedVideoSubjectSection[] = useMemo(() => {
    if (!batchContent?.recordedClasses) return [];

    return batchContent.recordedClasses.map((subject) => ({
      id: String(subject._id),
      title: subject.name,
      videos: Array.isArray(subject.recordedClasses)
        ? subject.recordedClasses.filter((video): video is RecordedClass =>
            Boolean(video?._id),
          )
        : [],
    }));
  }, [batchContent?.recordedClasses]);

  const hasVideos = recordedVideos.some((subject) => subject.videos.length > 0);

  return (
    <View className="bg-white flex-1">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <PageBanner
          title="Recorded Videos"
          subtitle="Watch recorded lectures anytime at your own pace"
          backHref={{
            pathname: "/batches/details/[slug]",
            params: {
              slug: batchSlug,
            },
          }}
        />

        {isLoadingBatchContent ? (
          <View className="py-20 items-center justify-center">
            <ActivityIndicator />
          </View>
        ) : errorBatchContent ? (
          <View className="pt-[5rem]">
            <NoResults
              icon={require("../../../assets/icons/3d/recorded-videos.webp")}
              title="Could not load recorded videos"
              description="Something went wrong while loading recorded videos."
            />
          </View>
        ) : hasVideos ? (
          <View className="px-5 pt-8 gap-y-4">
            {recordedVideos.map((item) => (
              <RecordedVideoAccordion
                key={item.id}
                item={item}
                isOpen={openAccordionId === item.id}
                onToggle={() =>
                  setOpenAccordionId((current) =>
                    current === item.id ? null : item.id,
                  )
                }
                onOpenSheet={(subject) => setSelectedSubject(subject)}
              />
            ))}
          </View>
        ) : (
          <View className="pt-[5rem]">
            <NoResults
              icon={require("../../../assets/icons/3d/recorded-videos.webp")}
              title="No results found"
              description="This batch doesn't have any recorded videos."
              backButton
              backHref={{
                pathname: "/batches/details/[slug]",
                params: {
                  slug: batchSlug,
                },
              }}
            />
          </View>
        )}
      </ScrollView>

      <RecordedVideosAllView
        visible={!!selectedSubject}
        onClose={() => setSelectedSubject(null)}
        title={selectedSubject?.title ?? ""}
        items={selectedSubject?.videos ?? []}
      />
    </View>
  );
};

export default RecordedVideos;
