import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import {
  Directions,
  FlingGestureHandler,
  State,
} from "react-native-gesture-handler";
import TestimonialCard from "./Card";

const { width } = Dimensions.get("screen");

const DATA = [
  {
    text: "This event was absolutely incredible! The vibe, the music, everything was just perfect.",
    handle: "@afrovibes",
    poster:
      "https://www.creative-flyers.com/wp-content/uploads/2020/07/Afro-vibes-flyer-template.jpg",
  },
  {
    text: "Had the best night ever. The jungle theme was so immersive and fun!",
    handle: "@jungleparty",
    poster:
      "https://www.creative-flyers.com/wp-content/uploads/2019/11/Jungle-Party-Flyer-Template-1.jpg",
  },
  {
    text: "One of the most memorable celebrations I've been to. Highly recommend!",
    handle: "@nycevents",
    poster:
      "https://www.creative-flyers.com/wp-content/uploads/2020/06/4th-Of-July-Invitation.jpg",
  },
  {
    text: "Amazing crowd, great music, and beautiful atmosphere. Can’t wait for the next one!",
    handle: "@summerfest",
    poster:
      "https://www.creative-flyers.com/wp-content/uploads/2020/07/Summer-Music-Festival-Poster.jpg",
  },
];

const BOX_WIDTH = width * 1;
const ITEM_WIDTH = BOX_WIDTH * 0.82;
const ITEM_HEIGHT = ITEM_WIDTH * 1.5;
const BOX_HEIGHT = ITEM_HEIGHT + 50;

export default function Slider() {
  const [data, setData] = useState(DATA);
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
    if (index >= data.length - 1) {
      setActiveIndex(0);
      return;
    }

    setActiveIndex(index + 1);
  };

  const prev = () => {
    if (index <= 0) {
      setActiveIndex(data.length - 1);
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

  useEffect(() => {
    const interval = setInterval(next, 3000);
    return () => clearInterval(interval);
  }, [index]);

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
            {data.map((item, itemIndex) => {
              const inputRange = [itemIndex - 1, itemIndex, itemIndex + 1];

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
                    zIndex: data.length - Math.abs(index - itemIndex),
                    left: (BOX_WIDTH - ITEM_WIDTH) / 2,
                    top: (BOX_HEIGHT - ITEM_HEIGHT) / 2,
                    transform: [{ translateX }, { translateY }, { scale }],
                  }}
                >
                  <TestimonialCard
                    poster={item.poster}
                    text={item.text}
                    handle={item.handle}
                  />
                </Animated.View>
              );
            })}
          </View>

          <View className="flex-row justify-center gap-3.5 mt-8">
            <Pressable
              onPress={prev}
              className="w-16 h-16 rounded-xl bg-light-primary/10 items-center justify-center"
            >
              <Text className="text-2xl font-bold text-light-primary">←</Text>
            </Pressable>

            <Pressable
              onPress={next}
              className="w-16 h-16 rounded-xl bg-light-primary/10 items-center justify-center"
            >
              <Text className="text-2xl font-bold text-light-primary">→</Text>
            </Pressable>
          </View>
        </View>
      </FlingGestureHandler>
    </FlingGestureHandler>
  );
}
