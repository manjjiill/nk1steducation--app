import { router } from "expo-router";
import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ImageBackground,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { fontFamily } from "../../constants/fonts";
import { setHasSeenOnboarding } from "../../lib/onboarding/onboarding-store";

const slides = [
  {
    title: "Master Every Concept",
    text: "Learn Physics, Chemistry, Mathematics, and more with expert-led video lessons and interactive practice.",
  },
  {
    title: "Track Your Preparation",
    text: "Monitor your progress with quizzes, performance insights, and daily study streaks.",
  },
  {
    title: "Achieve Your Goals",
    text: "Follow personalized learning paths and prepare confidently for exams and academic success.",
  },
];

const { height } = Dimensions.get("window");

export default function Onboarding() {
  const [activeIndex, setActiveIndex] = useState(0);

  const handleNext = () => {
    if (activeIndex === slides.length - 1) {
      setHasSeenOnboarding();
      router.replace("/auth");
    } else {
      setActiveIndex((prev) => prev + 1);
    }
  };

  const slide = slides[activeIndex];

  return (
    <View style={styles.container}>
      <ImageBackground
        source={require("../../assets/images/onboarding.webp")}
        style={styles.image}
        resizeMode="cover"
      >
        <LinearGradient
          colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.85)", "rgba(0,0,0,0.95)"]}
          style={styles.gradient}
        />

        <View style={styles.content}>
          <View key={activeIndex} style={styles.textWrapper}>
            <Text style={styles.title}>{slide.title}</Text>
            <Text style={styles.text}>{slide.text}</Text>

            <View style={styles.dots}>
              {slides.map((_, index) => (
                <Pressable
                  key={index}
                  onPress={() => setActiveIndex(index)}
                  style={[
                    styles.dot,
                    activeIndex === index && styles.activeDot,
                  ]}
                />
              ))}
            </View>
          </View>

          <Pressable style={styles.button} onPress={handleNext}>
            <Text style={styles.buttonText}>
              {activeIndex === slides.length - 1 ? "Get Started" : "Next"}
            </Text>
          </Pressable>
        </View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  image: {
    height: height,
    width: "100%",
    justifyContent: "flex-end",
  },
  gradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 500, // 👈 only covers content area
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  dots: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
    justifyContent: "center",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.25)",
  },
  activeDot: {
    backgroundColor: "#fff",
  },
  textWrapper: {
    marginBottom: 28,
    width: "80%",
    alignSelf: "center",
  },
  title: {
    color: "#fff",
    fontSize: 40,
    fontWeight: "800",
    marginBottom: 12,
    fontFamily: fontFamily.editorialMedium,
    textTransform: "capitalize",
    textAlign: "center",
  },
  text: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 16,
    marginBottom: 20,
    fontFamily: fontFamily.saansRegular,
    lineHeight: 20,
    textAlign: "center",
  },
  button: {
    height: 56,
    borderRadius: 999,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "#000",
    fontWeight: "700",
    textTransform: "uppercase",
    fontFamily: fontFamily.saansMedium,
  },
});
