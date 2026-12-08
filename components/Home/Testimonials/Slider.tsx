import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Dimensions, Pressable, Text, View } from "react-native";
import {
  Directions,
  FlingGestureHandler,
  State,
} from "react-native-gesture-handler";
import TestimonialCard from "./Card";
import { useScreenFocused } from "@/hooks/useScreenFocused";
import { ArrowLeft, ArrowRight } from "lucide-react-native";

const { width } = Dimensions.get("screen");

const DATA = [
  {
    text: "NK Education is one of the best online learning platforms in Nepal. The teachers explain every topic in a simple and easy way. Because of their guidance, my confidence and academic performance have improved greatly. Highly recommended for SEE students.",
    handle: "nk1steducation",
    poster: require("../../../assets/images/testimonials/testimonial-1.webp"),
    rank: "SEE 2082 | 3.96 GPA",
  },
  {
    text: "I am very happy to be a student of NK-1st Education. The classes are interactive, the study materials are excellent, and the teachers are always ready to help. It is truly a leading educational platform for quality learning.",
    handle: "nk1steducation",
    poster: require("../../../assets/images/testimonials/testimonial-2.webp"),
    rank: "KMC Scholar Rank 1 | 3.96 GPA",
  },
  {
    text: "NK-1st Education provides outstanding educational support for students. The lessons are clear, well-organized, and focused on exam success. Thanks to this platform, I achieved better results than I expected.",
    handle: "nk1steducation",
    poster: require("../../../assets/images/testimonials/testimonial-3.webp"),
    rank: "SEE 2082 | 3.96 GPA",
  },
  {
    text: "The best thing about NK-1st Education is that learning becomes enjoyable and easy. The teachers are friendly, experienced, and dedicated to student success. I recommend this platform to every student in Nepal.",
    handle: "nk1steducation",
    poster: require("../../../assets/images/testimonials/testimonial-4.webp"),
    rank: "KMC Scholar Rank 14",
  },
  {
    text: "NK-1st Education is a top-quality online education platform in Nepal. The free and premium study resources are very helpful, and the teaching methods are excellent. Thank you for helping students achieve their academic goals and build a brighter future.",
    handle: "nk1steducation",
    poster: require("../../../assets/images/testimonials/testimonial-5.webp"),
    rank: "KMC Scholar Rank 24 | SEE 3.96",
  },

  {
    text: "NK-1st Education is more than just an online learning platform—it is a place where students gain confidence and knowledge. The supportive teachers and excellent resources make learning enjoyable and effective.",
    handle: "nk1steducation",
    poster: require("../../../assets/images/testimonials/testimonial-6.webp"),
    rank: "KMC Scholar Rank 3 | SEE 2082 4 GPA",
  },

  {
    text: "I love studying with NK-1st Education. The platform provides high-quality educational content, regular guidance, and useful practice materials. It has helped me become a better and more confident student. Highly recommended!",
    handle: "nk1steducation",
    poster: require("../../../assets/images/testimonials/testimonial-7.webp"),
    rank: "Rank 2 | SEE 4 GPA",
  },
];

const BOX_WIDTH = width * 1;
const ITEM_WIDTH = BOX_WIDTH * 0.82;
const ITEM_HEIGHT = ITEM_WIDTH * 1.5;
const BOX_HEIGHT = ITEM_HEIGHT + 50;

export default function Slider() {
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

  const next = () => {
    if (index >= DATA.length - 1) {
      setActiveIndex(0);
      return;
    }

    setActiveIndex(index + 1);
  };

  const prev = () => {
    if (index <= 0) {
      setActiveIndex(DATA.length - 1);
      return;
    }

    setActiveIndex(index - 1);
  };

  useEffect(() => {
    Animated.spring(scrollXAnimated, {
      toValue: scrollXIndex,
      useNativeDriver: true,
      stiffness: 120,
      damping: 18,
      mass: 1,
    }).start();
  }, [index]);

  // Auto-advance only while the home screen is the one being looked at.
  useEffect(() => {
    if (!isScreenFocused) return;

    const interval = setInterval(next, 3000);
    return () => clearInterval(interval);
  }, [index, isScreenFocused]);

  return (
    <FlingGestureHandler
      direction={Directions.LEFT}
      onHandlerStateChange={(ev) => {
        if (ev.nativeEvent.state === State.END) next();
      }}
    >
      <FlingGestureHandler
        direction={Directions.RIGHT}
        onHandlerStateChange={(ev) => {
          if (ev.nativeEvent.state === State.END) prev();
        }}
      >
        <View className="w-full">
          <View
            className="items-center justify-center mt-1.5 overflow-hidden self-center"
            style={{
              width: BOX_WIDTH,
              height: BOX_HEIGHT,
            }}
          >
            {DATA.map((item, itemIndex) => {
              const inputRange = [itemIndex - 1, itemIndex, itemIndex + 1];
              const directDistance = Math.abs(index - itemIndex);
              const circularDistance = Math.min(
                directDistance,
                DATA.length - directDistance,
              );
              const shouldMountCard = circularDistance <= 1;

              const translateX = scrollXAnimated.interpolate({
                inputRange,
                outputRange: [70, 0, -70],
              });

              const translateY = scrollXAnimated.interpolate({
                inputRange,
                outputRange: [24, 0, 24],
              });

              const scale = scrollXAnimated.interpolate({
                inputRange,
                outputRange: [0.88, 1, 0.88],
              });

              const opacity = scrollXAnimated.interpolate({
                inputRange,
                outputRange: [0.6, 1, 0.6],
              });

              return (
                <Animated.View
                  key={`${itemIndex}`}
                  className="absolute rounded-2xl"
                  style={{
                    width: ITEM_WIDTH,
                    height: ITEM_HEIGHT,
                    opacity,
                    zIndex: DATA.length - Math.abs(index - itemIndex),
                    left: (BOX_WIDTH - ITEM_WIDTH) / 2,
                    top: (BOX_HEIGHT - ITEM_HEIGHT) / 2,
                    transform: [{ translateX }, { translateY }, { scale }],
                  }}
                >
                  {shouldMountCard ? (
                    <TestimonialCard
                      poster={item.poster}
                      text={item.text}
                      handle={item.handle}
                      rank={item.rank}
                    />
                  ) : null}
                </Animated.View>
              );
            })}
          </View>

          <View className="flex-row justify-center gap-3.5 mt-8">
            <Pressable
              onPress={prev}
              className="w-16 h-16 rounded-xl bg-light-primary/10 items-center justify-center"
            >
              <ArrowLeft size={25} strokeWidth={1.5} color="#000" />
            </Pressable>

            <Pressable
              onPress={next}
              className="w-16 h-16 rounded-xl bg-light-primary/10 items-center justify-center"
            >
              <ArrowRight size={25} strokeWidth={1.5} color="#000" />
            </Pressable>
          </View>
        </View>
      </FlingGestureHandler>
    </FlingGestureHandler>
  );
}
