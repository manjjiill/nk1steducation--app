import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import RemoteImage from "@/components/ui/RemoteImage";
import { Ionicons } from "@expo/vector-icons";
import YoutubePlayer from "react-native-youtube-iframe";
import Animated, { FadeOut } from "react-native-reanimated";

type Props = {
  videoId: string;
  height?: number;
};

/*
 * The batch introduction video, made to feel instant:
 *
 * - The video's poster shows straight away (YouTube's own thumbnail, a
 *   small image), instead of a blank box while the player loads.
 * - (The library's `useLocalHTML` would save a round trip, but YouTube
 *   refuses embeds from a page with no web origin, so it is not used.)
 * - The player loads behind the poster at once, so it is usually ready by
 *   the time the student taps play. A tap before then asks it to play
 *   as soon as it is ready.
 */
export default function FastYoutubeIntro({ videoId, height = 200 }: Props) {
  const [isReady, setIsReady] = useState(false);
  const [wantsToPlay, setWantsToPlay] = useState(false);
  const [showPoster, setShowPoster] = useState(true);

  useEffect(() => {
    setIsReady(false);
    setWantsToPlay(false);
    setShowPoster(true);
  }, [videoId]);

  // Ready: the player's own poster and play button take over, so the
  // first tap plays the video (a tap on our poster would need a second).
  useEffect(() => {
    if (isReady) setShowPoster(false);
  }, [isReady]);

  // Never leave the student waiting on the poster: after a tap, show the
  // player itself (its own loading or error) if it is still not ready.
  useEffect(() => {
    if (!wantsToPlay || isReady) return;

    const timeout = setTimeout(() => setShowPoster(false), 6000);
    return () => clearTimeout(timeout);
  }, [wantsToPlay, isReady]);

  const handleStateChange = useCallback((state: string) => {
    if (state === "ended") setWantsToPlay(false);
    // Played from the player's own controls.
    if (state === "playing") {
      setWantsToPlay(true);
      setShowPoster(false);
    }
  }, []);

  return (
    <View
      style={{ height }}
      className="w-full overflow-hidden rounded-2xl bg-black"
    >
      <YoutubePlayer
        height={height}
        videoId={videoId}
        play={wantsToPlay && isReady}
        onReady={() => setIsReady(true)}
        onChangeState={handleStateChange}
        initialPlayerParams={{
          rel: false,
          modestbranding: true,
          iv_load_policy: 3,
        }}
        webViewProps={{
          androidLayerType: "hardware",
          allowsInlineMediaPlayback: true,
          mediaPlaybackRequiresUserAction: false,
        }}
      />

      {showPoster ? (
        <Animated.View
          exiting={FadeOut.duration(220)}
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Play introduction video"
            onPress={() => setWantsToPlay(true)}
            className="flex-1 items-center justify-center"
          >
            <View
              style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
            >
              <RemoteImage
                source={{ uri: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            </View>
            <View
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                backgroundColor: "rgba(0,0,0,0.18)",
              }}
            />

            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: "rgba(0,0,0,0.55)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {wantsToPlay ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Ionicons
                  name="play"
                  size={30}
                  color="#ffffff"
                  style={{ marginLeft: 4 }}
                />
              )}
            </View>
          </Pressable>
        </Animated.View>
      ) : null}
    </View>
  );
}
