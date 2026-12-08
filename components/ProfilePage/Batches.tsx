import NoResults from "../ui/NoResults";
import { View, ActivityIndicator, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PageBanner } from "../ui/PageBanner";
import { PullToRefreshFlatList } from "../ui/PullToRefresh";
import { BatchCard } from "../Cards/Batch";
import { useMemo } from "react";
import { useMyPurchasedBatches } from "../../lib/api/batch/batch.hook";
import { sortBatchesByPrice } from "../../utils/batchPrice";

export default function Batches() {
  const insets = useSafeAreaInsets();
  const {
    purchasedBatches,
    isLoadingPurchasedBatches,
    errorPurchasedBatches,
    refetchPurchasedBatches,
  } = useMyPurchasedBatches();

  // Paid batches first (highest price first), then the free ones.
  const batches = useMemo(
    () => sortBatchesByPrice(purchasedBatches),
    [purchasedBatches],
  );

  return (
    <View className="flex-1 bg-white">
      <PullToRefreshFlatList
        data={isLoadingPurchasedBatches ? [] : batches}
        keyExtractor={(batch) => batch._id}
        renderItem={({ item: batch }) => (
          <View className="px-6">
            <BatchCard batch={batch} variant="profile" />
          </View>
        )}
        ItemSeparatorComponent={() => <View className="h-[5rem]" />}
        // Pull down to reload the list, e.g. right after a purchase.
        onRefresh={async () => {
          await refetchPurchasedBatches();
        }}
        minimumRefreshDurationMs={1100}
        indicatorTopOffset={insets.top + 10}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 112 }}
        ListHeaderComponent={
          <View>
            <PageBanner
              title="Batches"
              subtitle="View your enrolled and available batches"
              backHref={"/profile"}
            />
            <View className="h-[4rem]" />
          </View>
        }
        ListFooterComponent={<View className="h-[2.5rem]" />}
        ListEmptyComponent={
          <View className="px-6">
            {isLoadingPurchasedBatches ? (
              <View className="items-center justify-center bg-white">
                <ActivityIndicator />
                <Text className="mt-3 font-saansMedium text-gray-500">
                  Loading batches...
                </Text>
              </View>
            ) : errorPurchasedBatches ? (
              <NoResults
                icon={require("../../assets/icons/3d/no-result.webp")}
                title="Could not load batches"
                description="Check your internet connection and try again."
                actionLabel="Try again"
                onAction={() => void refetchPurchasedBatches()}
              />
            ) : (
              <NoResults
                icon={require("../../assets/icons/3d/no-result.webp")}
                title="No batches found"
                description="You have not purchased any batches yet."
              />
            )}
          </View>
        }
      />
    </View>
  );
}
