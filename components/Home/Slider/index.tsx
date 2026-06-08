import { useEffect, useRef, useState } from "react";
import {
  View,
  Image,
  FlatList,
  useWindowDimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ActivityIndicator,
  Pressable,
  Linking,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { useBanners } from "../../../lib/api/banner/banner.hook";

const AUTO_PLAY_TIME = 4000;
const MOBILE_BANNER_ASPECT_RATIO = 16 / 9;

function Dot({ active }: { active: boolean; index: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;

    if (active) {
      progress.value = withTiming(1, {
        duration: AUTO_PLAY_TIME,
        easing: Easing.linear,
      });
    }
  }, [active, progress]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View
      className={`h-2 overflow-hidden rounded-full bg-black/10 ${
        active ? "w-10" : "w-2"
      }`}
    >
      {active && (
        <Animated.View
          className="h-full rounded-full bg-light-primary"
          style={progressStyle}
        />
      )}
    </View>
  );
}

export default function Slider() {
  const { banners, isLoadingBanners } = useBanners();
  const { width } = useWindowDimensions();

  const flatListRef = useRef<FlatList>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const SLIDE_WIDTH = width;
  const BANNER_HEIGHT = SLIDE_WIDTH / MOBILE_BANNER_ASPECT_RATIO;

  useEffect(() => {
    if (banners.length <= 1) return;

    const slideTimeout = setTimeout(() => {
      const nextIndex =
        activeIndex === banners.length - 1 ? 0 : activeIndex + 1;

      flatListRef.current?.scrollToIndex({
        index: nextIndex,
        animated: true,
      });

      setActiveIndex(nextIndex);
    }, AUTO_PLAY_TIME);

    return () => clearTimeout(slideTimeout);
  }, [activeIndex, banners.length]);

  useEffect(() => {
    if (activeIndex > banners.length - 1) {
      setActiveIndex(0);
    }
  }, [activeIndex, banners.length]);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SLIDE_WIDTH);
    setActiveIndex(index);
  };

  const handleBannerPress = async (url?: string) => {
    if (!url) return;

    const canOpen = await Linking.canOpenURL(url);

    if (canOpen) {
      await Linking.openURL(url);
    }
  };

  if (isLoadingBanners) {
    return (
      <View
        style={{
          width: SLIDE_WIDTH,
          height: BANNER_HEIGHT,
        }}
        className="items-center justify-center bg-gray-100"
      >
        <ActivityIndicator size="small" />
      </View>
    );
  }

  if (banners.length === 0) {
    return null;
  }

  return (
    <View>
      <View
        style={{
          width: SLIDE_WIDTH,
          height: BANNER_HEIGHT,
          overflow: "hidden",
          alignSelf: "center",
        }}
      >
        <FlatList
          ref={flatListRef}
          data={banners}
          keyExtractor={(item) => item._id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          snapToInterval={SLIDE_WIDTH}
          decelerationRate="fast"
          onMomentumScrollEnd={handleScrollEnd}
          getItemLayout={(_, index) => ({
            length: SLIDE_WIDTH,
            offset: SLIDE_WIDTH * index,
            index,
          })}
          renderItem={({ item }) => {
            const mobileImage = item.images?.mobile?.url;
            const fallbackImage = item.images?.desktop?.url;
            const imageUrl = mobileImage || fallbackImage;

            if (!imageUrl) {
              return (
                <View
                  style={{
                    width: SLIDE_WIDTH,
                    height: BANNER_HEIGHT,
                  }}
                  className="items-center justify-center bg-gray-100"
                />
              );
            }

            return (
              <Pressable
                onPress={() => handleBannerPress(item.url)}
                style={{
                  width: SLIDE_WIDTH,
                  height: BANNER_HEIGHT,
                }}
              >
                <Image
                  source={{ uri: imageUrl }}
                  resizeMode="cover"
                  style={{
                    width: "100%",
                    height: "100%",
                  }}
                />
              </Pressable>
            );
          }}
        />
      </View>

      {banners.length > 1 && (
        <View className="mt-4 flex-row items-center justify-center gap-2">
          {banners.map((_, index) => (
            <Dot key={index} index={index} active={index === activeIndex} />
          ))}
        </View>
      )}
    </View>
  );
}
