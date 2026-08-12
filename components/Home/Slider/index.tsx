import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  GestureResponderEvent,
  Image,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { router } from "expo-router";

import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useBanners } from "../../../lib/api/banner/banner.hook";

const AUTO_PLAY_TIME = 4000;
const MOBILE_BANNER_ASPECT_RATIO = 16 / 9;
const SCROLL_THRESHOLD = 10;

const WEBSITE_URL =
  process.env.EXPO_PUBLIC_WEBSITE_URL ?? "https://nk1steducation.com";

type BannerItem = {
  _id: string;
  title?: string;
  image?: string;
  url?: string;
  isActive?: boolean;

  images?: {
    mobile?: {
      url?: string;
    };

    desktop?: {
      url?: string;
    };
  };
};

function normalizeUrl(value?: string) {
  const trimmedValue = value?.trim();

  if (!trimmedValue) {
    return null;
  }

  try {
    /*
     * Supports absolute website URLs:
     *
     * https://nk1steducation.com/batches/class-12
     *
     * and relative URLs:
     *
     * /batches/class-12
     */
    return new URL(trimmedValue, WEBSITE_URL);
  } catch {
    return null;
  }
}

function normalizeHostname(hostname: string) {
  return hostname.toLowerCase().replace(/^www\./, "");
}

function isOurWebsiteUrl(url: URL) {
  try {
    const websiteUrl = new URL(WEBSITE_URL);

    return (
      normalizeHostname(url.hostname) === normalizeHostname(websiteUrl.hostname)
    );
  } catch {
    return false;
  }
}

function getMobileRoute(url: URL): string | null {
  const segments = url.pathname
    .split("/")
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));

  if (segments.length === 0) {
    return "/(tabs)";
  }

  const [resource, identifier] = segments;

  /*
   * Website:
   * /batch/:slug
   * /batches/:slug
   *
   * Mobile:
   * /batches/:slug
   */
  if ((resource === "batch" || resource === "batches") && identifier) {
    return `/batches/${encodeURIComponent(identifier)}`;
  }

  /*
   * Website:
   * /course/:slug
   * /courses/:slug
   *
   * Mobile:
   * /courses/:slug
   */
  if ((resource === "course" || resource === "courses") && identifier) {
    return `/courses/${encodeURIComponent(identifier)}`;
  }

  /*
   * Website:
   * /category/:slug
   * /categories/:slug
   *
   * Mobile:
   * /categories/:slug
   */
  if ((resource === "category" || resource === "categories") && identifier) {
    return `/categories/${encodeURIComponent(identifier)}`;
  }

  /*
   * Website:
   * /combo-offers
   *
   * Mobile:
   * /(tabs)/comboOffers
   */
  if (resource === "combo-offers" || resource === "comboOffers") {
    return "/(tabs)/comboOffers";
  }

  /*
   * Website:
   * /profile
   */
  if (resource === "profile") {
    return "/(tabs)/profile";
  }

  return null;
}

async function openBannerUrl(value?: string) {
  const parsedUrl = normalizeUrl(value);

  if (!parsedUrl) {
    Alert.alert("Invalid link", "This banner does not contain a valid link.");

    return;
  }

  /*
   * Links belonging to your website are converted
   * to Expo Router routes and opened inside the app.
   */
  if (isOurWebsiteUrl(parsedUrl)) {
    const mobileRoute = getMobileRoute(parsedUrl);

    if (mobileRoute) {
      router.push(mobileRoute as never);
      return;
    }
  }

  /*
   * YouTube, Facebook and other external links
   * open in their app or in the device browser.
   */
  try {
    const externalUrl = parsedUrl.toString();

    const canOpen = await Linking.canOpenURL(externalUrl);

    if (!canOpen) {
      Alert.alert(
        "Unable to open link",
        "This link is not supported on your device.",
      );

      return;
    }

    await Linking.openURL(externalUrl);
  } catch {
    Alert.alert(
      "Unable to open link",
      "Something went wrong while opening this link.",
    );
  }
}

function BannerPlaceholder({
  width,
  height,
}: {
  width: number;
  height: number;
}) {
  return (
    <View
      style={{
        width,
        height,
      }}
      className="items-center justify-center bg-gray-100"
    >
      <ActivityIndicator size="small" color="#6366f1" />
    </View>
  );
}

function BannerImageUnavailable({
  width,
  height,
}: {
  width: number;
  height: number;
}) {
  return (
    <View
      style={{
        width,
        height,
      }}
      className="items-center justify-center bg-gray-100"
    >
      <Text className="text-sm text-black/50">Banner image unavailable</Text>
    </View>
  );
}

function readImageUrl(value: unknown): string | null {
  if (typeof value === "string") {
    return value.trim() || null;
  }

  if (!value || typeof value !== "object") {
    return null;
  }

  const image = value as {
    url?: unknown;
    src?: unknown;
    image?: unknown;
    secure_url?: unknown;
  };

  const possibleUrl = image.url ?? image.src ?? image.image ?? image.secure_url;

  return typeof possibleUrl === "string" ? possibleUrl.trim() || null : null;
}

function BannerSlide({
  banner,
  width,
  height,
}: {
  banner: BannerItem;
  width: number;
  height: number;
}) {
  const imageCandidates = useMemo(() => {
    const candidates = [
      readImageUrl(banner.images?.mobile),

      /*
       * Your API response contains this legacy image,
       * so use it if the mobile image fails.
       */
      readImageUrl(banner.image),

      readImageUrl(banner.images?.desktop),
    ].filter((value): value is string => Boolean(value));

    return [...new Set(candidates)];
  }, [banner.image, banner.images?.mobile, banner.images?.desktop]);

  const [imageIndex, setImageIndex] = useState(0);
  const [isImageLoading, setIsImageLoading] = useState(true);
  const [hasImageError, setHasImageError] = useState(false);

  const touchStart = useRef<{
    x: number;
    y: number;
  } | null>(null);

  const didMove = useRef(false);

  const imageUrl = imageCandidates[imageIndex];

  useEffect(() => {
    setImageIndex(0);
    setIsImageLoading(true);
    setHasImageError(false);
  }, [banner._id]);

  const handleTouchStart = (event: GestureResponderEvent) => {
    touchStart.current = {
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY,
    };

    didMove.current = false;
  };

  const handleTouchMove = (event: GestureResponderEvent) => {
    if (!touchStart.current) {
      return;
    }

    const deltaX = Math.abs(event.nativeEvent.pageX - touchStart.current.x);

    const deltaY = Math.abs(event.nativeEvent.pageY - touchStart.current.y);

    if (deltaX > SCROLL_THRESHOLD || deltaY > SCROLL_THRESHOLD) {
      didMove.current = true;
    }
  };

  const handlePress = () => {
    const wasScrolling = didMove.current;

    touchStart.current = null;
    didMove.current = false;

    if (wasScrolling) {
      return;
    }

    void openBannerUrl(banner.url);
  };

  const handleImageError = () => {
    const hasAnotherImage = imageIndex < imageCandidates.length - 1;

    if (hasAnotherImage) {
      setImageIndex((currentIndex) => currentIndex + 1);
      setIsImageLoading(true);
      return;
    }

    setIsImageLoading(false);
    setHasImageError(true);
  };

  if (!imageUrl || hasImageError) {
    return <BannerImageUnavailable width={width} height={height} />;
  }

  return (
    <Pressable
      disabled={!banner.url}
      accessibilityRole={banner.url ? "link" : "image"}
      accessibilityLabel={
        banner.title
          ? banner.url
            ? `${banner.title}. Open banner link`
            : banner.title
          : "Promotional banner"
      }
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onPress={handlePress}
      style={({ pressed }) => ({
        width,
        height,
        opacity: pressed && banner.url ? 0.96 : 1,
      })}
    >
      {isImageLoading && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 10,
          }}
        >
          <BannerPlaceholder width={width} height={height} />
        </View>
      )}

      <Image
        key={imageUrl}
        source={{ uri: imageUrl }}
        resizeMode="cover"
        onLoadStart={() => {
          setIsImageLoading(true);
        }}
        onLoad={() => {
          setIsImageLoading(false);
          setHasImageError(false);
        }}
        onLoadEnd={() => {
          setIsImageLoading(false);
        }}
        onError={(event) => {
          console.warn(
            "Banner image failed:",
            imageUrl,
            event.nativeEvent.error,
          );

          handleImageError();
        }}
        style={{
          width,
          height,
        }}
      />
    </Pressable>
  );
}

function Dot({ active }: { active: boolean }) {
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
  const { banners = [], isLoadingBanners } = useBanners();

  const { width } = useWindowDimensions();

  const flatListRef = useRef<FlatList<BannerItem>>(null);

  const [activeIndex, setActiveIndex] = useState(0);

  const slideWidth = width;

  const bannerHeight = slideWidth / MOBILE_BANNER_ASPECT_RATIO;

  useEffect(() => {
    if (banners.length <= 1) {
      return;
    }

    const timeout = setTimeout(() => {
      const nextIndex =
        activeIndex === banners.length - 1 ? 0 : activeIndex + 1;

      flatListRef.current?.scrollToIndex({
        index: nextIndex,
        animated: true,
      });

      setActiveIndex(nextIndex);
    }, AUTO_PLAY_TIME);

    return () => {
      clearTimeout(timeout);
    };
  }, [activeIndex, banners.length]);

  useEffect(() => {
    if (banners.length === 0) {
      setActiveIndex(0);
      return;
    }

    if (activeIndex >= banners.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, banners.length]);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextIndex = Math.round(
      event.nativeEvent.contentOffset.x / slideWidth,
    );

    setActiveIndex(nextIndex);
  };

  if (isLoadingBanners) {
    return <BannerPlaceholder width={slideWidth} height={bannerHeight} />;
  }

  if (banners.length === 0) {
    return null;
  }

  return (
    <View>
      <View
        style={{
          width: slideWidth,
          height: bannerHeight,
          overflow: "hidden",
          alignSelf: "center",
        }}
      >
        <FlatList
          ref={flatListRef}
          data={banners}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          snapToInterval={slideWidth}
          decelerationRate="fast"
          keyExtractor={(item) => item._id}
          onMomentumScrollEnd={handleScrollEnd}
          getItemLayout={(_, index) => ({
            length: slideWidth,
            offset: slideWidth * index,
            index,
          })}
          onScrollToIndexFailed={({ index }) => {
            flatListRef.current?.scrollToOffset({
              offset: index * slideWidth,
              animated: true,
            });
          }}
          renderItem={({ item }) => (
            <BannerSlide
              banner={item}
              width={slideWidth}
              height={bannerHeight}
            />
          )}
        />
      </View>

      {banners.length > 1 && (
        <View className="mt-4 flex-row items-center justify-center gap-2">
          {banners.map((banner: BannerItem, index: number) => (
            <Dot key={banner._id} active={index === activeIndex} />
          ))}
        </View>
      )}
    </View>
  );
}
