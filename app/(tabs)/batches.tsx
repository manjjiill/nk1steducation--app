import NoResults from "../../components/ui/NoResults";
import {
  View,
  ActivityIndicator,
  Animated,
  Pressable,
  Text,
  TextInput,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { PageBanner } from "../../components/ui/PageBanner";
import { BatchCard } from "../../components/Cards/Batch";
import { useInfiniteBatches } from "@/lib/api/batch/batch.hook";
import { useEffect, useRef, useState } from "react";
import { router, type Href } from "expo-router";
import { getLastRouteOutside } from "@/lib/navigation/routeHistory";
import { Ionicons } from "@expo/vector-icons";
import { PullToRefreshFlatList } from "@/components/ui/PullToRefresh";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  BACK_BUTTON_LEFT,
  BACK_BUTTON_TOP_GAP,
} from "@/components/ui/StickyBackButton";

/** Width of the sticky back button (`w-12`) plus the gap after it. */
const STICKY_BACK_CLEARANCE = 48 + 12;
/** Height of the sticky back button (`h-9`). */
const BACK_BUTTON_HEIGHT = 36;
/** Height of the compact search field shown while stuck (`h-11`). */
const STICKY_SEARCH_HEIGHT = 44;
/** `pt-8` above the search field inside the list header. */
const SEARCH_TOP_PADDING = 32;

type SearchFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  compact?: boolean;
};

function SearchField({ value, onChangeText, compact = false }: SearchFieldProps) {
  return (
    <View
      className={`${
        compact ? "h-11" : "mb-6 h-14"
      } flex-row items-center rounded-lg border border-black/10 bg-white px-4`}
    >
      <Ionicons
        name="search-outline"
        size={compact ? 20 : 22}
        color="rgba(0,0,0,0.45)"
      />

      <TextInput
        value={value}
        onChangeText={onChangeText}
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

      {value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={10}
          onPress={() => onChangeText("")}
          className="ml-2 h-8 w-8 items-center justify-center rounded-full bg-black/5"
        >
          <Ionicons name="close" size={17} color="#111827" />
        </Pressable>
      ) : null}
    </View>
  );
}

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
  "lectureMode",
  "thumbnail",
  "actualPrice",
  "offerPrice",
  // Shows "printed book available" on the card; the book itself is
  // fetched with the batch when Buy Now is tapped.
  "bookOffer",
].join(",");

export default function Batches() {
  /*
   * Back returns to the screen the user came from. The tab navigator's own
   * "back" always lands on Home, so the last screen outside this section is
   * looked up instead. With nothing to return to (opened from a notification
   * or a link), the user's own batches are the closest useful place.
   */
  const handleBack = () => {
    const origin = getLastRouteOutside("/batches");

    router.navigate((origin ?? "/profile/batches") as Href);
  };

  const insets = useSafeAreaInsets();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  /*
   * The search field scrolls with the banner. Once it reaches the status bar
   * a compact copy is pinned at the top, beside the sticky back button, so
   * search stays reachable while browsing. Both copies share the same state.
   */
  const [bannerHeight, setBannerHeight] = useState(0);
  const [isSearchStuck, setIsSearchStuck] = useState(false);
  const stickyOpacity = useRef(new Animated.Value(0)).current;

  // Vertically centre the compact field on the sticky back button.
  const stickyTopPadding =
    insets.top +
    BACK_BUTTON_TOP_GAP +
    (BACK_BUTTON_HEIGHT - STICKY_SEARCH_HEIGHT) / 2;

  const stickThreshold = bannerHeight + SEARCH_TOP_PADDING - stickyTopPadding;

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!bannerHeight) {
      return;
    }

    const shouldStick = event.nativeEvent.contentOffset.y >= stickThreshold;

    if (shouldStick !== isSearchStuck) {
      setIsSearchStuck(shouldStick);
    }
  };

  useEffect(() => {
    Animated.timing(stickyOpacity, {
      toValue: isSearchStuck ? 1 : 0,
      duration: 150,
      useNativeDriver: true,
    }).start();
  }, [isSearchStuck, stickyOpacity]);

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
    errorBatches,

    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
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

  return (
    <View className="bg-white flex-1">
      <PullToRefreshFlatList
        data={batches}
        keyExtractor={(batch) => batch._id}
        minimumRefreshDurationMs={1100}
        indicatorTopOffset={insets.top + 10}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        // Each card fills most of the screen, so a few at a time is enough.
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={7}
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
            <View
              onLayout={(event) =>
                setBannerHeight(event.nativeEvent.layout.height)
              }
            >
              <PageBanner
                title="Batches"
                subtitle="Explore all available batches and enroll now"
                onBack={handleBack}
              />
            </View>

            <View className="px-5 pb-5 pt-8">
              <SearchField value={searchInput} onChangeText={setSearchInput} />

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
        onScroll={handleScroll}
        scrollEventThrottle={16}
      />

      <Animated.View
        pointerEvents={isSearchStuck ? "auto" : "none"}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          opacity: stickyOpacity,
          paddingTop: stickyTopPadding,
          paddingBottom: 10,
          paddingLeft: BACK_BUTTON_LEFT + STICKY_BACK_CLEARANCE,
          paddingRight: 20,
        }}
        className="border-b border-black/5 bg-white"
      >
        <SearchField
          compact
          value={searchInput}
          onChangeText={setSearchInput}
        />
      </Animated.View>
    </View>
  );
}
