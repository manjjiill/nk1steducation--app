"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Dimensions, View } from "react-native";
import {
  Directions,
  FlingGestureHandler,
  State,
} from "react-native-gesture-handler";
import { useRouter } from "expo-router";

import { Button } from "@/components/ui/Button";
import { H2, P } from "@/components/ui/Typography";
import { useAuth } from "@/lib/api/auth/auth.hook";

import Card from "./Card";
import { useScreenFocused } from "@/hooks/useScreenFocused";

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

const { width } = Dimensions.get("window");
const BOX_WIDTH = width;
const ITEM_WIDTH = width * 0.7;
const ITEM_HEIGHT = ITEM_WIDTH * 0.9;
const BOX_HEIGHT = ITEM_HEIGHT + 40;

export function YouTubeChannelSlider() {
  const { user } = useAuth();
  const router = useRouter();

  const isScreenFocused = useScreenFocused();
  const [index, setIndex] = useState(0);

  const scrollXIndex = useRef(new Animated.Value(0)).current;
  const scrollXAnimated = useRef(new Animated.Value(0)).current;

  const setActiveIndex = useCallback(
    (activeIndex: number) => {
      scrollXIndex.setValue(activeIndex);
      setIndex(activeIndex);
    },
    [scrollXIndex],
  );

  const next = useCallback(() => {
    if (index >= channels.length - 1) {
      setActiveIndex(0);
      return;
    }

    setActiveIndex(index + 1);
  }, [index, setActiveIndex]);

  const prev = useCallback(() => {
    if (index <= 0) {
      setActiveIndex(channels.length - 1);
      return;
    }

    setActiveIndex(index - 1);
  }, [index, setActiveIndex]);

  useEffect(() => {
    Animated.spring(scrollXAnimated, {
      toValue: scrollXIndex,
      useNativeDriver: true,
      stiffness: 120,
      damping: 18,
      mass: 1,
    }).start();
  }, [index, scrollXAnimated, scrollXIndex]);

  // Auto change every 3 seconds
  useEffect(() => {
    // Paused while the home screen is hidden behind another tab or screen.
    if (!isScreenFocused) return;

    const interval = setInterval(() => {
      next();
    }, 3000);

    return () => clearInterval(interval);
  }, [next, isScreenFocused]);

  return (
    <View className="w-full items-center">
      {/* HEADER */}
      <View className="w-full px-5 mb-6 items-center">
        <H2 className="text-center font-editorialRegular">Join The NK Family, Today!</H2>

        <P className="mt-3 text-center text-black/70">
          Explore our 10+ YouTube Channels and subscribe to get access to
          quality education for free.
        </P>
      </View>

      {/* SLIDER */}
      <FlingGestureHandler
        direction={Directions.LEFT}
        onHandlerStateChange={(event) => {
          if (event.nativeEvent.state === State.END) {
            next();
          }
        }}
      >
        <FlingGestureHandler
          direction={Directions.RIGHT}
          onHandlerStateChange={(event) => {
            if (event.nativeEvent.state === State.END) {
              prev();
            }
          }}
        >
          <View
            style={{
              width: "100%",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View
              style={{
                width: BOX_WIDTH,
                height: BOX_HEIGHT,
                position: "relative",
              }}
            >
              {channels.map((item, itemIndex) => {
                const inputRange = [itemIndex - 1, itemIndex, itemIndex + 1];
                const directDistance = Math.abs(index - itemIndex);
                const circularDistance = Math.min(
                  directDistance,
                  channels.length - directDistance,
                );
                const shouldMountCard = circularDistance <= 1;

                const translateX = scrollXAnimated.interpolate({
                  inputRange,
                  outputRange: [50, 0, -50],
                });

                const translateY = scrollXAnimated.interpolate({
                  inputRange,
                  outputRange: [14, 0, 14],
                });

                const scale = scrollXAnimated.interpolate({
                  inputRange,
                  outputRange: [0.9, 1, 0.9],
                });

                const opacity = scrollXAnimated.interpolate({
                  inputRange,
                  outputRange: [0.35, 1, 0.35],
                });

                return (
                  <Animated.View
                    key={item.name}
                    style={{
                      position: "absolute",

                      width: ITEM_WIDTH,
                      height: ITEM_HEIGHT,

                      // This centers the 70% card
                      left: (BOX_WIDTH - ITEM_WIDTH) / 2,
                      top: (BOX_HEIGHT - ITEM_HEIGHT) / 2,

                      alignItems: "center",
                      justifyContent: "center",

                      opacity,

                      zIndex: channels.length - Math.abs(index - itemIndex),

                      transform: [{ translateX }, { translateY }, { scale }],
                    }}
                  >
                    {shouldMountCard ? (
                      <View className="w-full h-full">
                        <Card channel={item} />
                      </View>
                    ) : null}
                  </Animated.View>
                );
              })}
            </View>
          </View>
        </FlingGestureHandler>
      </FlingGestureHandler>

      {/* CTA */}
      <View className="w-full px-5 mt-8 mb-[5rem]">
        <Button
          title={user ? "Explore Courses" : "Get Started"}
          className="w-full"
          onPress={() => router.push(user ? "/courses" : "/register")}
        />
      </View>
    </View>
  );
}

export default YouTubeChannelSlider;
