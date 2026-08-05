"use client";

import { Button } from "@/components/ui/Button";
import { H2, P } from "@/components/ui/Typography";
import { useAuth } from "@/lib/api/auth/auth.hook";
import { useRouter } from "expo-router";
import React, { useRef, useEffect, useCallback } from "react";
import {
  View,
  FlatList,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import Card, { CARD_GAP } from "./Card";

export type YouTubeChannel = {
  name: string;
  url: string;
  subscribers?: string;
};

const channels: YouTubeChannel[] = [
  {
    name: "NK-1st Education (After SEE)",
    url: "https://www.youtube.com/@nk-1steducation973",
    subscribers: "58K+",
  },
  {
    name: "NK-1st Foundation (SEE 2083)",
    url: "https://www.youtube.com/@NK-1stFoundation",
    subscribers: "51K+",
  },
  {
    name: "NK-1st Army (Class 8)",
    url: "https://www.youtube.com/@nkquestionsingh",
    subscribers: "3K+",
  },
  {
    name: "NK-1st EPC Class 11 & 12",
    url: "https://www.youtube.com/@narendrasingh-si6fp",
    subscribers: "3K+",
  },
  {
    name: "NK-1st EduTech",
    url: "https://www.youtube.com/@NK1stEduTechApp",
    subscribers: "1K+",
  },
];

const MULTIPLIER = 3;
const infiniteData = Array(MULTIPLIER).fill(channels).flat();

const SCREEN_WIDTH = Dimensions.get("window").width;
const SIDE_PADDING = 24;

const CARD_WIDTH = (SCREEN_WIDTH - SIDE_PADDING * 2 - CARD_GAP) / 1.75;

const ITEM_SIZE = CARD_WIDTH + CARD_GAP;

const AUTO_SCROLL_SPEED = 0.6; // pixels per frame

function useAutoScroll(
  listRef: React.RefObject<FlatList<YouTubeChannel> | null>,
) {
  const offsetX = useRef(0);
  const frameRef = useRef<number | null>(null);
  const lastFrameTime = useRef(0);
  const isPaused = useRef(false);

  const totalOneSet = channels.length * ITEM_SIZE;

  const stop = useCallback(() => {
    isPaused.current = true;
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  }, []);

  const animate = useCallback(
    (timestamp: number) => {
      if (isPaused.current) return;

      if (!lastFrameTime.current) {
        lastFrameTime.current = timestamp;
      }

      const delta = timestamp - lastFrameTime.current;
      lastFrameTime.current = timestamp;

      offsetX.current += AUTO_SCROLL_SPEED * (delta / 16.67);

      // FIX: Handle the infinite loop reset synchronously here
      if (offsetX.current >= totalOneSet * 2) {
        offsetX.current -= totalOneSet;
      }

      listRef.current?.scrollToOffset({
        offset: offsetX.current,
        animated: false,
      });

      frameRef.current = requestAnimationFrame(animate);
    },
    [listRef, totalOneSet],
  );

  const start = useCallback(() => {
    if (frameRef.current) return;
    isPaused.current = false;
    lastFrameTime.current = 0;
    frameRef.current = requestAnimationFrame(animate);
  }, [animate]);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    // FIX: Only sync the offset when the user is actively dragging (paused)
    // Otherwise, this fights with the animate loop and causes jitter.
    if (isPaused.current) {
      offsetX.current = e.nativeEvent.contentOffset.x;
    }
  }, []);

  useEffect(() => {
    start();
    return () => stop();
  }, [start, stop]);

  return {
    onScroll,
    pauseScroll: stop,
    resumeScroll: start,
  };
}

export function YouTubeChannelSlider() {
  const { user } = useAuth();
  const router = useRouter();

  const listRef = useRef<FlatList<YouTubeChannel>>(null);

  const { onScroll, pauseScroll, resumeScroll } = useAutoScroll(listRef);

  return (
    <View className="bg-white pt-20 pb-14 border-b border-black/[.025]">
      <View className="mx-auto w-[85%] mb-6">
        <View className="items-center mb-8">
          <H2 className="text-center font-editorialRegular">
            Join The NK Family, Today!
          </H2>

          <P className="mt-3 text-center text-black/70">
            Explore our 10+ YouTube Channels and subscribe to get access to
            quality education for free.
          </P>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={infiniteData}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, index) => index.toString()}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onTouchStart={pauseScroll}
        onTouchEnd={resumeScroll}
        onMomentumScrollEnd={resumeScroll}
        removeClippedSubviews={false}
        windowSize={5}
        contentContainerStyle={{
          paddingHorizontal: SIDE_PADDING,
          paddingVertical: 12,
        }}
        getItemLayout={(_, index) => ({
          length: ITEM_SIZE,
          offset: ITEM_SIZE * index,
          index,
        })}
        renderItem={({ item }) => <Card channel={item} />}
      />

      <View className="w-[85%] mx-auto items-center pt-[2.5rem] mb-[5rem]">
        <Button
          title={user ? "Explore Courses" : "Get Started"}
          className="px-8"
          onPress={() => router.push(user ? "/courses" : "/register")}
        />
      </View>
    </View>
  );
}

export default YouTubeChannelSlider;
