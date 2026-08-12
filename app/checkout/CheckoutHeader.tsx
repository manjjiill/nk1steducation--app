import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft } from "lucide-react-native";

const BASE_GRADIENT_HEIGHT = 85;

export default function CheckoutHeader() {
  const insets = useSafeAreaInsets();

  const heroHeight = BASE_GRADIENT_HEIGHT + insets.top;

  return (
    <View
      style={[
        styles.hero,
        {
          height: heroHeight,
        },
      ]}
    >
      <Image
        source={require("../../assets/images/gradient.jpg")}
        style={styles.topGradient}
        resizeMode="stretch"
      />

      <View
        style={[
          styles.safeHeader,
          {
            paddingTop: insets.top + 10,
          },
        ]}
      >
        <View className="relative h-[55px] flex-row items-center justify-center">
          <Pressable
            onPress={() => router.back()}
            hitSlop={15}
            className="absolute left-0 z-20 h-[3.25rem] w-[3.25rem] items-center justify-center rounded-full bg-white"
          >
            <ChevronLeft size={30} color="rgba(0,0,0,0.75)" strokeWidth={1.5} />
          </Pressable>

          <Text className="text-[1.85rem] font-editorialRegular tracking-tighter text-black/90">
            Checkout
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    position: "relative",
    zIndex: 9999,
    elevation: 24,
  },

  topGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    width: "100%",
    height: "100%",
  },

  safeHeader: {
    paddingHorizontal: 20,
    zIndex: 9999,
    elevation: 24,
  },
});
