import React from "react";
import { View, StyleSheet, Image, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Header from "../../components/Home/Header";
import Slider from "../../components/Home/Slider";
import Testimonials from "../../components/Home/Testimonials";
import CTACard from "../../components/Home/CTACard";
import CategorySlider from "../../components/Home/CategorySlider";
import Stats from "../../components/Home/Stats";
import Footer from "../../components/Home/Footer";
import YouTubeChannelSlider from "@/components/Home/YoutubeSlider";

const BASE_GRADIENT_HEIGHT = 100;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  const heroHeight = BASE_GRADIENT_HEIGHT + insets.top;

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false}>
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

        <View
          style={styles.content}
          className="gap-y-[2.5rem] mb-[6rem] pb-[7.5rem]"
        >
          <Slider />
          <CategorySlider />
          <Testimonials />
        </View>

        <View className="pb-[5rem]">
          <CTACard />
          <Stats />
        </View>

        <YouTubeChannelSlider />
        <Footer />
      </ScrollView>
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
