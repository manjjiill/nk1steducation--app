import {
  View,
  Text,
  Linking,
  Animated,
  Pressable,
  ImageBackground,
  Alert,
} from "react-native";
import { YouTubeChannel } from ".";
import { useCallback, useRef } from "react";
import { useScrollSafePress } from "@/hooks/useScrollSafePress";

const SCROLL_THRESHOLD = 10;

function Card({ channel }: { channel: YouTubeChannel }) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateScale = useCallback(
    (value: number) => {
      Animated.spring(scale, {
        toValue: value,
        useNativeDriver: true,
        friction: 4,
      }).start();
    },
    [scale],
  );

  const openChannel = useCallback(async () => {
    const url = channel.url?.trim();

    if (!url) {
      Alert.alert(
        "Link unavailable",
        "This YouTube channel does not have a valid link.",
      );

      return;
    }

    try {
      const canOpen = await Linking.canOpenURL(url);

      if (!canOpen) {
        Alert.alert(
          "Unable to open YouTube",
          "This link is not supported on your device.",
        );

        return;
      }

      await Linking.openURL(url);
    } catch {
      Alert.alert(
        "Unable to open YouTube",
        "Something went wrong while opening the channel.",
      );
    }
  }, [channel.url]);

  const { onTouchStart, onTouchMove, onPress, didMove } = useScrollSafePress(
    () => {
      void openChannel();
    },
  );

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Open ${channel.name} on YouTube`}
      onTouchStart={onTouchStart}
      onTouchMove={(event) => {
        onTouchMove(event);

        if (didMove.current) {
          animateScale(1);
        }
      }}
      onPress={onPress}
      onPressIn={() => animateScale(0.96)}
      onPressOut={() => animateScale(1)}
      className="w-full h-full"
    >
      <Animated.View
        style={{
          transform: [{ scale }],
          borderRadius: 16,
          overflow: "hidden",
          flex: 1,
        }}
        className="w-full h-full border border-black/10"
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
