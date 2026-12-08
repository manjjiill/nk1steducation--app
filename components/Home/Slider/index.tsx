import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  GestureResponderEvent,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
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
import RemoteImage, { prefetchRemoteImages } from "../../ui/RemoteImage";

const AUTO_PLAY_TIME = 4000;

const MOBILE_BANNER_ASPECT_RATIO = 16 / 9;

const SCROLL_THRESHOLD = 10;

// Maximum time we wait for an individual image.
const IMAGE_LOAD_TIMEOUT = 30000;

// Prevent the entire banner section from showing
// an infinite spinner if the API request hangs.
const BANNER_API_LOAD_TIMEOUT = 32000;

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

/**
 * Converts a banner URL into a valid URL object.
 *
 * Supports:
 *
 * https://nk1steducation.com/batches/class-12
 *
 * and:
 *
 * /batches/class-12
 */
function normalizeUrl(value?: string) {
  const trimmedValue = value?.trim();

  if (!trimmedValue) {
    return null;
  }

  try {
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

/**
 * Converts website routes into Expo Router routes.
 */
function getMobileRoute(url: URL): string | null {
  const segments = url.pathname
    .split("/")
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));

  if (segments.length === 0) {
    return "/(tabs)";
  }

  const [resource, identifier] = segments;

  /**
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

  /**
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

  /**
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

  /**
   * Website:
   * /combo-offers
   */
  if (resource === "combo-offers" || resource === "comboOffers") {
    return "/comboOffers";
  }

  /**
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

  /**
   * If this belongs to our website,
   * try opening the equivalent route inside the app.
   */
  if (isOurWebsiteUrl(parsedUrl)) {
    const mobileRoute = getMobileRoute(parsedUrl);

    if (mobileRoute) {
      router.push(mobileRoute as never);
      return;
    }
  }

  /**
   * YouTube, Facebook and other external links
   * open using the appropriate application/browser.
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
  onRetry,
}: {
  width: number;
  height: number;
  onRetry: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Retry loading banner image"
      onPress={onRetry}
      style={{
        width,
        height,
      }}
      className="items-center justify-center bg-gray-100"
    >
      <Text className="text-sm text-black/50">Banner image unavailable</Text>

      <Text className="mt-2 font-saansSemiBold text-sm text-light-primary">
        Tap to retry
      </Text>
    </Pressable>
  );
}

function BannerLoadingUnavailable({
  width,
  height,
  onRetry,
}: {
  width: number;
  height: number;
  onRetry: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Retry loading banners"
      onPress={onRetry}
      style={{
        width,
        height,
      }}
      className="items-center justify-center bg-gray-100"
    >
      <Text className="text-sm text-black/50">Unable to load banners</Text>

      <Text className="mt-2 font-saansSemiBold text-sm text-light-primary">
        Tap to retry
      </Text>
    </Pressable>
  );
}

/**
 * Handles multiple possible API image formats.
 *
 * Supports:
 *
 * "https://..."
 *
 * or:
 *
 * {
 *   url: "https://..."
 * }
 *
 * etc.
 */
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

/**
 * True when the URL a native image view reports in onLoad is the one this
 * slide asked for. Native code may percent-encode the URL, so compare the
 * decoded forms. A view with no reported URL is trusted.
 */
function isSameImageUrl(reported: unknown, expected: string) {
  if (typeof reported !== "string" || !reported) {
    return true;
  }

  const normalize = (value: string) => {
    try {
      return decodeURI(value).replace(/\/+$/, "");
    } catch {
      return value.replace(/\/+$/, "");
    }
  };

  return normalize(reported) === normalize(expected);
}

function BannerSlide({
  banner,
  width,
  height,
  isFirst = false,
}: {
  banner: BannerItem;
  width: number;
  height: number;
  isFirst?: boolean;
}) {
  /**
   * Image priority:
   *
   * 1. Mobile image
   * 2. Desktop image
   * 3. Legacy image
   *
   * If one fails, automatically try the next.
   */
  const imageCandidates = useMemo(() => {
    const candidates = [
      readImageUrl(banner.images?.mobile),
      readImageUrl(banner.images?.desktop),
      readImageUrl(banner.image),
    ].filter((value): value is string => Boolean(value));

    return [...new Set(candidates)];
  }, [banner.image, banner.images?.mobile, banner.images?.desktop]);

  const imageCandidatesKey = useMemo(
    () => imageCandidates.join("|"),
    [imageCandidates],
  );

  const [imageIndex, setImageIndex] = useState(0);

  const [isImageLoading, setIsImageLoading] = useState(true);

  const [hasImageError, setHasImageError] = useState(false);

  /*
   * The URL whose pixels are really on screen. React Native (New
   * Architecture) reuses native image views: a reused view can briefly show,
   * and even report onLoad for, the picture it held before - e.g. a
   * testimonial photo from further down the home screen. The banner image
   * stays invisible until it has loaded its own URL.
   */
  const [loadedImageUrl, setLoadedImageUrl] = useState<string | null>(null);

  const touchStart = useRef<{
    x: number;
    y: number;
  } | null>(null);

  const didMove = useRef(false);

  const imageUrl = imageCandidates[imageIndex];

  const isImageVisible = Boolean(imageUrl) && loadedImageUrl === imageUrl;

  /**
   * When the banner itself or any image URL changes,
   * restart image loading from the highest priority URL.
   */
  useEffect(() => {
    setImageIndex(0);
    setIsImageLoading(true);
    setHasImageError(false);
    setLoadedImageUrl(null);
  }, [banner._id, imageCandidatesKey]);

  /**
   * Move to the next available image.
   *
   * If no image remains, show the unavailable state.
   */
  const handleImageFailure = useCallback(() => {
    setImageIndex((currentIndex) => {
      const nextIndex = currentIndex + 1;

      if (nextIndex < imageCandidates.length) {
        setIsImageLoading(true);
        setHasImageError(false);

        return nextIndex;
      }

      setIsImageLoading(false);
      setHasImageError(true);

      return currentIndex;
    });
  }, [imageCandidates.length]);

  /**
   * React Native Image does not provide us with a
   * configurable network timeout.
   *
   * If iOS/CDN hangs for more than 30 seconds,
   * treat the image as failed and try the fallback.
   */
  useEffect(() => {
    if (!imageUrl) {
      return;
    }

    if (!isImageLoading) {
      return;
    }

    const timeout = setTimeout(() => {
      console.warn("Banner image timed out", {
        bannerId: banner._id,
        imageUrl,
      });

      handleImageFailure();
    }, IMAGE_LOAD_TIMEOUT);

    return () => {
      clearTimeout(timeout);
    };
  }, [banner._id, imageUrl, isImageLoading, handleImageFailure]);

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

  /**
   * No valid URL or all candidate images failed.
   */
  if (!imageUrl || hasImageError) {
    return (
      <BannerImageUnavailable
        width={width}
        height={height}
        onRetry={() => {
          setImageIndex(0);
          setIsImageLoading(true);
          setHasImageError(false);
          setLoadedImageUrl(null);
        }}
      />
    );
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
      {!isImageVisible && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            zIndex: 10,
          }}
        >
          <BannerPlaceholder width={width} height={height} />
        </View>
      )}

      <RemoteImage
        key={imageUrl}
        source={{ uri: imageUrl }}
        resizeMode="cover"
        priority={isFirst ? "high" : "normal"}
        // The grey placeholder already covers loading; no fade on top of it.
        transition={0}
        onLoad={(event) => {
          /*
           * Ignore a load reported for whatever a reused native view
           * showed before this slide's image.
           */
          if (!isSameImageUrl(event.nativeEvent?.source?.uri, imageUrl)) {
            return;
          }

          setLoadedImageUrl(imageUrl);
          setIsImageLoading(false);
          setHasImageError(false);
        }}
        onError={() => {
          console.warn("Banner image failed", {
            bannerId: banner._id,
            imageUrl,
          });

          handleImageFailure();
        }}
        style={{
          width,
          height,
          opacity: isImageVisible ? 1 : 0,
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
  const {
    banners = [],
    isLoadingBanners,
    errorBanners,
    refetchBanners,
  } = useBanners();

  const { width } = useWindowDimensions();

  /*
   * Download every banner as soon as the list arrives, so later slides are
   * already in the cache when auto-play reaches them.
   */
  const bannerImageKey = banners
    .map(
      (banner: BannerItem) =>
        readImageUrl(banner.images?.mobile) ??
        readImageUrl(banner.images?.desktop) ??
        readImageUrl(banner.image) ??
        "",
    )
    .join("|");

  useEffect(() => {
    prefetchRemoteImages(bannerImageKey.split("|"));
  }, [bannerImageKey]);

  const flatListRef = useRef<FlatList<BannerItem>>(null);

  const [activeIndex, setActiveIndex] = useState(0);

  const [bannerRequestTimedOut, setBannerRequestTimedOut] = useState(false);

  const slideWidth = width;

  const bannerHeight = slideWidth / MOBILE_BANNER_ASPECT_RATIO;

  /**
   * Prevent API loading from displaying an
   * ActivityIndicator forever.
   */
  useEffect(() => {
    if (!isLoadingBanners) {
      setBannerRequestTimedOut(false);
      return;
    }

    const timeout = setTimeout(() => {
      setBannerRequestTimedOut(true);

      console.warn("Banner API request has been loading for too long");
    }, BANNER_API_LOAD_TIMEOUT);

    return () => {
      clearTimeout(timeout);
    };
  }, [isLoadingBanners]);

  /**
   * Auto-play.
   */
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

  /**
   * Make sure activeIndex remains valid
   * when the API returns a different number
   * of banners.
   */
  useEffect(() => {
    if (banners.length === 0) {
      setActiveIndex(0);
      return;
    }

    if (activeIndex >= banners.length) {
      setActiveIndex(0);

      flatListRef.current?.scrollToOffset({
        offset: 0,
        animated: false,
      });
    }
  }, [activeIndex, banners.length]);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!slideWidth) {
      return;
    }

    const nextIndex = Math.round(
      event.nativeEvent.contentOffset.x / slideWidth,
    );

    if (nextIndex >= 0 && nextIndex < banners.length) {
      setActiveIndex(nextIndex);
    }
  };

  /**
   * API is loading normally.
   */
  if (isLoadingBanners && !bannerRequestTimedOut) {
    return <BannerPlaceholder width={slideWidth} height={bannerHeight} />;
  }

  /**
   * API has been stuck for too long.
   */
  if (isLoadingBanners && bannerRequestTimedOut) {
    return (
      <BannerLoadingUnavailable
        width={slideWidth}
        height={bannerHeight}
        onRetry={() => {
          setBannerRequestTimedOut(false);
          void refetchBanners();
        }}
      />
    );
  }

  if (errorBanners && banners.length === 0) {
    return (
      <BannerLoadingUnavailable
        width={slideWidth}
        height={bannerHeight}
        onRetry={() => {
          void refetchBanners();
        }}
      />
    );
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
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          windowSize={3}
          removeClippedSubviews={Platform.OS === "android"}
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
          renderItem={({ item, index }) => (
            <BannerSlide
              isFirst={index === 0}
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
