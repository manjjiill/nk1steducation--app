import NoResults from "../ui/NoResults";
import { View, ScrollView, ActivityIndicator, Text } from "react-native";
import { PageBanner } from "../ui/PageBanner";
import { BatchCard } from "../Cards/Batch";
import { useMyPurchasedBatches } from "../../lib/api/batch/batch.hook";

export default function Batches() {
  const { purchasedBatches, isLoadingPurchasedBatches, errorPurchasedBatches } =
    useMyPurchasedBatches();

  return (
    <View className="flex-1 bg-white">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-[7rem]"
      >
        <PageBanner
          title="Batches"
          subtitle="View your enrolled and available batches"
          backHref={"/profile"}
        />

        <View className="px-6 gap-6 mb-[2.5rem] mt-[4rem]">
          {isLoadingPurchasedBatches ? (
            <View className="flex-1 items-center justify-center bg-white">
              <ActivityIndicator />
              <Text className="mt-3 font-saansMedium text-gray-500">
                Loading batches...
              </Text>
            </View>
          ) : errorPurchasedBatches ? (
            <NoResults
              icon={require("../../assets/icons/3d/no-result.webp")}
              title="Could not load batches"
              description="Something went wrong while loading your purchased batches."
            />
          ) : purchasedBatches.length === 0 ? (
            <NoResults
              icon={require("../../assets/icons/3d/no-result.webp")}
              title="No batches found"
              description="You have not purchased any batches yet."
            />
          ) : (
            <View className="flex flex-col gap-y-[5rem]">
              {purchasedBatches.map((batch) => (
                <BatchCard key={batch._id} batch={batch} variant="profile" />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
