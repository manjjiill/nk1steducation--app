import {
  View,
  Text,
  Linking,
  Animated,
  Pressable,
  Dimensions,
  ImageBackground,
} from "react-native";
import { YouTubeChannel } from ".";
import { useRef } from "react";

const SCREEN_WIDTH = Dimensions.get("window").width;
const SIDE_PADDING = 24;
export const CARD_GAP = 20;

const CARD_WIDTH = (SCREEN_WIDTH - SIDE_PADDING * 2 - CARD_GAP) / 1.75;

function Card({ channel }: { channel: YouTubeChannel }) {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () =>
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();

  const onPressOut = () =>
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 4,
    }).start();

  return (
    <Pressable
      onPress={() => Linking.openURL(channel.url)}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={{ width: CARD_WIDTH, marginRight: CARD_GAP }}
    >
      <Animated.View
        style={{
          transform: [{ scale }],
          borderRadius: 16,
          overflow: "hidden",
          height: 210,
        }}
        className="border border-black/10"
      >
        <ImageBackground
          source={require("@/assets/images/youtube-gradient.png")}
          resizeMode="cover"
          style={{
            flex: 1,
            paddingHorizontal: 20,
            paddingTop: 25,
            paddingBottom: 20,
            justifyContent: "space-between",
          }}
        >
          <ImageBackground
            source={require("@/assets/icons/youtube.png")}
            style={{
              height: 48,
              width: 48,
            }}
            resizeMode="contain"
          />

          <View>
            <Text
              className="text-black font-editorialRegular text-xl tracking-tight"
              numberOfLines={2}
            >
              {channel.name}
            </Text>

            {channel.subscribers ? (
              <View className="flex-row items-center flex-wrap mt-1">
                <Text className="text-black/80 font-saansSemiBold text-base">
                  {channel.subscribers}
                </Text>

                <Text className="text-black/70 font-saansMedium text-base px-1.5">
                  Subscribers
                </Text>
              </View>
            ) : null}
          </View>
        </ImageBackground>
      </Animated.View>
    </Pressable>
  );
}

export default Card;
