import { Dimensions, FlatList, Platform, View } from "react-native";
import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { SectionHeader } from "../../ui/SectionHeader";
import { CategoryCard } from "../../Cards/Category";
import { useCategories } from "../../../lib/api/category/category.hook";

const { width } = Dimensions.get("window");

const SCREEN_PADDING = 20;
const GAP = 16;
const PEEK = 30;
const ITEM_WIDTH = width - SCREEN_PADDING * 2 - PEEK;
const SLIDE_INTERVAL = 3000;
const TRANSITION_DURATION = 900;

export default function CategorySlider() {
  const { categories } = useCategories();
  const listRef = useRef<FlatList>(null);
  const scrollOffsetRef = useRef(0);
  const isAnimatingRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const categoryCount = categories?.length ?? 0;

  useFocusEffect(
    useCallback(() => {
      if (categoryCount < 2 || isInteracting) return;

      let frame: number | undefined;
      const timer = setTimeout(() => {
        const nextIndex = (activeIndex + 1) % categoryCount;
        const startOffset = scrollOffsetRef.current;
        const targetOffset = nextIndex * (ITEM_WIDTH + GAP);
        let startTime: number | undefined;
        isAnimatingRef.current = true;

        const animate = (timestamp: number) => {
          startTime ??= timestamp;
          const progress = Math.min(
            (timestamp - startTime) / TRANSITION_DURATION,
            1,
          );
          const easedProgress = (1 - Math.cos(Math.PI * progress)) / 2;
          listRef.current?.scrollToOffset({
            offset: startOffset + (targetOffset - startOffset) * easedProgress,
            animated: false,
          });

          if (progress < 1) {
            frame = requestAnimationFrame(animate);
          } else {
            isAnimatingRef.current = false;
            setActiveIndex(nextIndex);
          }
        };

        frame = requestAnimationFrame(animate);
      }, SLIDE_INTERVAL);

      return () => {
        clearTimeout(timer);
        if (frame !== undefined) cancelAnimationFrame(frame);
        isAnimatingRef.current = false;
      };
    }, [activeIndex, categoryCount, isInteracting]),
  );

  if (!categories?.length) {
    return null;
  }

  return (
    <View className="gap-y-2 mb-[2.5rem]">
      <View className="px-[1.5rem]">
        <SectionHeader title="Categories" showSeeAll={false} />
      </View>

      <FlatList
        ref={listRef}
        data={categories}
        keyExtractor={(item) => item._id}
        horizontal
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={3}
        removeClippedSubviews={Platform.OS === "android"}
        showsHorizontalScrollIndicator={false}
        snapToAlignment="start"
        decelerationRate="fast"
        snapToInterval={ITEM_WIDTH + GAP}
        onTouchStart={() => setIsInteracting(true)}
        onTouchEnd={() => setIsInteracting(false)}
        onTouchCancel={() => setIsInteracting(false)}
        onScrollBeginDrag={() => setIsInteracting(true)}
        onScrollEndDrag={() => setIsInteracting(false)}
        onMomentumScrollEnd={() => setIsInteracting(false)}
        onScroll={({ nativeEvent }) => {
          scrollOffsetRef.current = nativeEvent.contentOffset.x;
          if (isAnimatingRef.current) return;
          const index = Math.round(
            nativeEvent.contentOffset.x / (ITEM_WIDTH + GAP),
          );
          setActiveIndex(Math.max(0, Math.min(index, categoryCount - 1)));
        }}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingRight: 15,
          paddingLeft: 15,
        }}
        renderItem={({ item, index }) => {
          const isLast = index === categories.length - 1;

          return (
            <View
              key={index}
              style={{
                width: isLast ? width - SCREEN_PADDING * 2 : ITEM_WIDTH,
                marginRight: isLast ? 0 : GAP,
              }}
            >
              <CategoryCard category={item} />
            </View>
          );
        }}
      />
    </View>
  );
}
