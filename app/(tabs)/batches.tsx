import NoResults from "../../components/ui/NoResults";
import { View, ScrollView, ActivityIndicator } from "react-native";
import { PageBanner } from "../../components/ui/PageBanner";
import { BatchCard } from "../../components/Cards/Batch";
import { useBatches } from "../../lib/api/batch/batch.hook";
import { PullToRefresh } from "@/components/ui/PullToRefresh";

function getBatchCourse(batchCourse: unknown) {
  if (
    typeof batchCourse === "object" &&
    batchCourse !== null &&
    "slug" in batchCourse
  ) {
    const course = batchCourse as {
      name?: string;
      title?: string;
      slug?: string;
    };

    return {
      name: course.name || course.title || "Course",
      slug: course.slug || "",
    };
  }

  return undefined;
}

export default function Batches() {
  const query =
    "?fields=title,slug,course,startDate,endDate,lectureMode,thumbnail,actualPrice,offerPrice";

  const { batches, isLoadingBatches, refetchBatches } = useBatches(query);

  const handleRefresh = async () => {
    await refetchBatches?.();
  };

  return (
    <View className="bg-white flex-1">
      <PullToRefresh
        onRefresh={handleRefresh}
        contentContainerClassName="pb-10 flex-grow"
      >
        <PageBanner
          title="Batches"
          subtitle="Explore all available batches and enroll now"
          backHref={"/"}
        />

        {isLoadingBatches ? (
          <View className="items-center justify-center py-16">
            <ActivityIndicator size="large" />
          </View>
        ) : batches.length === 0 ? (
          <View className="py-16">
            <NoResults
              icon={require("../../assets/icons/3d/no-result.webp")}
              title="No batches found"
              description="There are no batches available right now."
            />
          </View>
        ) : (
          <View className="flex flex-col items-center mt-6 gap-y-[5rem] pt-[3.5rem] pb-[7.5rem]">
            {batches.map((batch) => (
              <View key={batch._id} className="w-[90%]">
                <BatchCard
                  batch={batch}
                  course={getBatchCourse(batch.course)}
                />
              </View>
            ))}
          </View>
        )}
      </PullToRefresh>
    </View>
  );
}
