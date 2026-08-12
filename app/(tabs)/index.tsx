import React from "react";
import { View, StyleSheet, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import Header from "../../components/Home/Header";
import Testimonials from "../../components/Home/Testimonials";
import CTACard from "../../components/Home/CTACard";
import CategorySlider from "../../components/Home/CategorySlider";
import Stats from "../../components/Home/Stats";
import Footer from "../../components/Home/Footer";
import YouTubeChannelSlider from "@/components/Home/YoutubeSlider";
import ComboOffer from "@/components/ComboOffers";
import Slider from "@/components/Home/Slider";

const BASE_GRADIENT_HEIGHT = 100;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  const heroHeight = BASE_GRADIENT_HEIGHT + insets.top;

  const handleRefresh = async () => {};

  return (
    <View style={styles.root}>
      <PullToRefresh
        onRefresh={handleRefresh}
        contentContainerClassName="flex-grow"
      >
        <View style={[styles.hero, { height: heroHeight }]}>
          <Image
            source={require("../../assets/images/gradient.jpg")}
            style={styles.topGradient}
            resizeMode="stretch"
          />

          <View style={[styles.safeHeader, { paddingTop: insets.top + 10 }]}>
            <Header />
          </View>
        </View>

        <View style={styles.content} className="gap-y-[3.5rem] mb-[5rem]">
          <Slider />
          <CategorySlider />
          <ComboOffer />
          <Stats />
        </View>

        <View className="pb-[5rem]">
          <CTACard />
          <Testimonials />
        </View>

        <YouTubeChannelSlider />
        <Footer />
      </PullToRefresh>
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
  content: {
    paddingHorizontal: 0,
    zIndex: 1,
    elevation: 1,
  },
});
