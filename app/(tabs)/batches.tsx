import NoResults from "../../components/ui/NoResults";
import {
  View,
  ActivityIndicator,
  Pressable,
  Text,
  FlatList,
  TextInput,
} from "react-native";
import { PageBanner } from "../../components/ui/PageBanner";
import { BatchCard } from "../../components/Cards/Batch";
import { useInfiniteBatches } from "@/lib/api/batch/batch.hook";
import { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";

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

const BATCH_FIELDS = [
  "title",
  "slug",
  "course",
  "startDate",
  "endDate",
  "lectureMode",
  "thumbnail",
  "actualPrice",
  "offerPrice",
].join(",");

export default function Batches() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  /*
   * Debounce search so the API is not requested
   * on every immediate keyboard event.
   */
  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput.trim());
    }, 400);

    return () => {
      clearTimeout(timeout);
    };
  }, [searchInput]);

  const {
    batches,
    totalBatches,

    isLoadingBatches,
    isRefetchingBatches,
    errorBatches,

    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,

    refetchBatches,
  } = useInfiniteBatches({
    search,
    fields: BATCH_FIELDS,
    limit: 10,
  });

  const handleLoadMore = () => {
    if (!hasNextPage || isFetchingNextPage) {
      return;
    }

    void fetchNextPage();
  };

  const handleRefresh = async () => {
    await refetchBatches();
  };

  return (
    <View className="bg-white flex-1">
      <FlatList
        data={batches}
        keyExtractor={(batch) => batch._id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 140,
          flexGrow: batches.length ? undefined : 1,
        }}
        renderItem={({ item: batch }) => (
          <View className="mb-20 items-center">
            <View className="w-[90%]">
              <BatchCard batch={batch} course={getBatchCourse(batch.course)} />
            </View>
          </View>
        )}
        ListHeaderComponent={
          <View>
            <PageBanner
              title="Batches"
              subtitle="Explore all available batches and enroll now"
              backHref="/"
            />

            <View className="px-5 pb-5 pt-8">
              <View className="mb-6 h-14 flex-row items-center rounded-lg border border-black/10 bg-white px-4">
                <Ionicons
                  name="search-outline"
                  size={22}
                  color="rgba(0,0,0,0.45)"
                />

                <TextInput
                  value={searchInput}
                  onChangeText={setSearchInput}
                  placeholder="Search batches"
                  placeholderTextColor="rgba(0,0,0,0.35)"
                  returnKeyType="search"
                  autoCapitalize="none"
                  autoCorrect={false}
                  clearButtonMode="never"
                  className="ml-3 flex-1 p-0 font-saansMedium tracking-tight text-base leading-5 text-black/80"
                  style={{
                    paddingVertical: 0,
                    textAlignVertical: "center",
                    includeFontPadding: false,
                  }}
                />

                {searchInput.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                    hitSlop={10}
                    onPress={() => setSearchInput("")}
                    className="ml-2 h-8 w-8 items-center justify-center rounded-full bg-black/5"
                  >
                    <Ionicons name="close" size={17} color="#111827" />
                  </Pressable>
                ) : null}
              </View>

              {search ? (
                <View className="bg-light-accent/5 border border-light-accent/20 rounded-lg mb-[1.5rem] px-4 py-2">
                  <Text className="font-editorialMedium tracking-tight text-dark-accent text-xl mb-0 pb-0">
                    {totalBatches} result{totalBatches === 1 ? "" : "s"} found
                  </Text>
                  <Text className="text-[.8rem] mt-1 tracking-tight font-saansMedium text-dark-accent/80">
                    Showing batches matching {search}.
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          isLoadingBatches ? (
            <View className="flex-1 items-center justify-center py-20">
              <ActivityIndicator size="large" color="#6251D9" />
            </View>
          ) : errorBatches ? (
            <View className="flex-1 py-16">
              <NoResults
                icon={require("../../assets/icons/3d/no-result.webp")}
                title="Unable to load batches"
                description={
                  errorBatches instanceof Error
                    ? errorBatches.message
                    : "Please try again."
                }
              />
            </View>
          ) : (
            <View className="flex-1 py-16">
              <NoResults
                icon={require("../../assets/icons/3d/no-result.webp")}
                title={search ? "No matching batches" : "No batches found"}
                description={
                  search
                    ? `No batches match "${search}".`
                    : "There are no batches available right now."
                }
              />
            </View>
          )
        }
        ListFooterComponent={
          <View>
            {isFetchingNextPage ? (
              <View className="items-center justify-center py-8">
                <ActivityIndicator size="small" color="#6251D9" />
              </View>
            ) : null}

            {!hasNextPage && batches.length > 10 ? (
              <View className="items-center pb-6">
                <NoResults
                  icon={require("../../assets/icons/3d/no-result.webp")}
                  title="All batches loaded"
                  description="You have reached the end of the batch list."
                />
              </View>
            ) : null}
          </View>
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        refreshing={isRefetchingBatches && !isFetchingNextPage}
        onRefresh={handleRefresh}
      />
    </View>
  );
}
