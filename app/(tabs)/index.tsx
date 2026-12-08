import React, { useCallback, useRef } from "react";
import {
  Image,
  Platform,
  StyleSheet,
  View,
  type ViewToken,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Header from "../../components/Home/Header";
import Testimonials from "../../components/Home/Testimonials";
import CategorySlider from "../../components/Home/CategorySlider";
import Stats from "../../components/Home/Stats";
import Footer from "../../components/Home/Footer";
import YouTubeChannelSlider from "@/components/Home/YoutubeSlider";
import ComboOffer from "@/components/ComboOffers";
import Slider from "@/components/Home/Slider";
import { PullToRefreshFlatList } from "@/components/ui/PullToRefresh";
import { markHomeSectionSeen } from "@/lib/home/sectionVisibility";

const BASE_GRADIENT_HEIGHT = 100;

type HomeSection =
  | "banner"
  | "categories"
  | "combo"
  | "stats"
  | "testimonials"
  | "youtube"
  | "footer";

const HOME_SECTIONS: HomeSection[] = [
  "banner",
  "categories",
  "combo",
  "stats",
  "testimonials",
  "youtube",
  "footer",
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  const heroHeight = BASE_GRADIENT_HEIGHT + insets.top;

  const renderSection = useCallback(({ item }: { item: HomeSection }) => {
    switch (item) {
      case "banner":
        return (
          <View className="mb-[3.5rem]">
            <Slider />
          </View>
        );
      case "categories":
        return (
          <View className="mb-[3.5rem]">
            <CategorySlider />
          </View>
        );
      case "combo":
        return (
          // Carries its own bottom spacing, so it leaves no gap when there
          // are no offers and it renders nothing.
          <ComboOffer />
        );
      case "stats":
        return (
          <View className="mb-[5rem]">
            <Stats />
          </View>
        );
      case "testimonials":
        return (
          <View className="pb-[5rem]">
            <Testimonials />
          </View>
        );
      case "youtube":
        return <YouTubeChannelSlider />;
      case "footer":
        return <Footer />;
    }
  }, []);

  /*
   * Tells sections when they have really come into view (see
   * sectionVisibility). FlatList requires both of these to keep the same
   * identity for the life of the list, hence the refs.
   */
  const viewabilityConfig = useRef({
    /*
     * A section counts as seen once it fills a little under half the screen (or is
     * fully on screen, if it is shorter than that) and stays for a moment,
     * so a fast scroll past does not count. Measured against the screen, not
     * the section's own height, so a section taller than the screen still
     * qualifies.
     */
    viewAreaCoveragePercentThreshold: 45,
    minimumViewTime: 150,
  });

  const handleViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken<HomeSection>[] }) => {
      viewableItems.forEach(({ item, isViewable }) => {
        if (isViewable) {
          markHomeSectionSeen(item);
        }
      });
    },
  );

  return (
    <View style={styles.root}>
      <PullToRefreshFlatList
        data={HOME_SECTIONS}
        keyExtractor={(item) => item}
        renderItem={renderSection}
        viewabilityConfig={viewabilityConfig.current}
        onViewableItemsChanged={handleViewableItemsChanged.current}
        minimumRefreshDurationMs={1100}
        indicatorTopOffset={insets.top + 10}
        showsVerticalScrollIndicator={false}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        updateCellsBatchingPeriod={75}
        windowSize={3}
        removeClippedSubviews={Platform.OS === "android"}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={[styles.hero, { height: heroHeight }]}>
            <Image
              source={require("../../assets/images/gradient.jpg")}
              style={styles.topGradient}
              resizeMode="stretch"
              resizeMethod="resize"
            />

            <View style={[styles.safeHeader, { paddingTop: insets.top + 10 }]}>
              <Header />
            </View>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#f8f7ff",
  },
  topGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    width: "100%",
    height: "100%",
  },
  hero: {
    position: "relative",
    zIndex: 9999,
    elevation: 24,
  },
  safeHeader: {
    paddingHorizontal: 20,
    zIndex: 9999,
    elevation: 24,
  },
  listContent: {
    flexGrow: 1,
  },
});
