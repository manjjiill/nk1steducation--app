import React, { useRef, useState } from "react";
import { Animated, Pressable, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";

type AnimatedHeartButtonProps = {
  initialCount?: number;
  initialUpvoted?: boolean;
  size?: number;
  onChange?: (isUpvoted: boolean, count: number) => void;
  isBlocked?: boolean;
  isMuted?: boolean;
};

export function AnimatedHeartButton({
  initialCount = 0,
  initialUpvoted = false,
  size = 24,
  onChange,
  isBlocked,
  isMuted,
}: AnimatedHeartButtonProps) {
  const [isUpvoted, setIsUpvoted] = useState(initialUpvoted);
  const [count, setCount] = useState(initialCount);

  const heartScale = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    if (isBlocked || isMuted) {
      Toast.show({
        type: "error",
        text1: isBlocked
          ? "You are blocked from this discussion."
          : "You are muted in this discussion.",
      });
      return;
    }

    const nextUpvoted = !isUpvoted;
    const nextCount = nextUpvoted ? count + 1 : Math.max(count - 1, 0);

    setIsUpvoted(nextUpvoted);
    setCount(nextCount);

    Animated.sequence([
      Animated.spring(heartScale, {
        toValue: 1.35,
        useNativeDriver: true,
        friction: 3,
        tension: 120,
      }),
      Animated.spring(heartScale, {
        toValue: 1,
        useNativeDriver: true,
        friction: 4,
        tension: 100,
      }),
    ]).start();

    onChange?.(nextUpvoted, nextCount);
  };

  return (
    <Pressable onPress={handlePress} className="flex-row items-center gap-2">
      <Animated.View
        style={{
          transform: [{ scale: heartScale }],
        }}
      >
        <Ionicons
          name={isUpvoted ? "heart" : "heart-outline"}
          size={size}
          color={isUpvoted ? "#EF4444" : "#374151"}
        />
      </Animated.View>

      <Text
        className={`text-sm font-saansSemiBold ${
          isUpvoted ? "text-red-500" : "text-gray-700"
        }`}
      >
        {count}
      </Text>
    </Pressable>
  );
}

export default AnimatedHeartButton;
