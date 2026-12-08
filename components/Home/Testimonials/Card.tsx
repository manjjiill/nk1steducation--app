import {
  ImageBackground,
  Text,
  View,
  StyleSheet,
  Image,
  Pressable,
  Linking,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";

type TestimonialCardProps = {
  poster: any;
  text: string;
  handle: string;
  rank: string;
};

export default function TestimonialCard({
  poster,
  text,
  handle,
  rank,
}: TestimonialCardProps) {
  return (
    <View className="flex-1 rounded-2xl overflow-hidden">
      <ImageBackground
        source={poster}
        className="flex-1"
        resizeMode="cover"
        resizeMethod="resize"
      >
        <LinearGradient
          colors={[
            "rgba(0,0,0,0.5)",
            "transparent",
            "rgba(0,0,0,0.75)",
            "#000",
          ]}
          locations={[0, 0.3, 0.6, 1]}
          style={StyleSheet.absoluteFillObject}
        >
          <View className="flex-1 flex flex-col justify-between p-[1.5rem]">
            {/* Instagram handle */}
            <Pressable
              onPress={() => Linking.openURL(`https://instagram.com/${handle}`)}
              className="flex-row items-center gap-2"
            >
              <Image
                source={require("@/assets/icons/instagram.png")}
                style={{ width: 25, height: 25 }}
                resizeMode="contain"
              />

              <Text className="text-white font-saansSemiBold tracking-tighter text-xl">
                @{handle}
              </Text>
            </Pressable>

            {/* Testimonial text */}
            <View className="flex flex-col items-start gap-y-3.5">
              <Image
                source={require("@/assets/icons/quote.png")}
                style={{ width: 50, height: 50 }}
                resizeMode="contain"
              />

              {rank && (
                <LinearGradient
                  colors={["#7c3aed", "#a855f7", "#ec4899"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  className="px-4 py-2 rounded-full"
                >
                  <Text className="text-white font-saansSemiBold text-sm capitalize">
                    {rank}
                  </Text>
                </LinearGradient>
              )}

              <Text
                className="text-white text-2xl leading-[1.5] font-editorialLight"
                numberOfLines={5}
              >
                {text}
              </Text>
            </View>
          </View>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
}
