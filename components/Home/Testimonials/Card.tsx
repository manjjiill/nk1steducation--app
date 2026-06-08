import { ImageBackground, Text, View, StyleSheet, Image } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";

type TestimonialCardProps = {
  poster: string;
  text: string;
  handle: string;
};

export default function TestimonialCard({
  poster,
  text,
  handle,
}: TestimonialCardProps) {
  return (
    <View className="flex-1 rounded-2xl overflow-hidden">
      <ImageBackground
        source={{ uri: poster }}
        className="flex-1" // Use flex-1 to fill the container
        resizeMode="cover"
      >
        <LinearGradient
          colors={[
            "rgba(0,0,0,0.5)",
            "transparent",
            "rgba(0,0,0,0.7)",
            "#7c3aed",
          ]}
          locations={[0, 0.3, 0.6, 1]}
          style={StyleSheet.absoluteFillObject}
        >
          <View className="flex-1 flex flex-col justify-between p-[1.5rem]">
            <View className="flex-row items-center gap-2">
              <Image
                source={require("../../../assets/icons/instagram.png")}
                style={{ width: 25, height: 25 }}
                resizeMode="contain"
              />
              <Text className="text-white font-saansSemiBold tracking-tighter text-xl shadow-2xl">
                {handle}
              </Text>
            </View>

            <View className="flex flex-col items-start gap-y-3.5">
              <Image
                source={require("../../../assets/icons/quote.png")}
                style={{ width: 50, height: 50 }}
                resizeMode="contain"
              />
              <Text className="text-white text-3xl leading-[1.3] font-editorialLight">
                {text}
              </Text>
            </View>
          </View>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
}
