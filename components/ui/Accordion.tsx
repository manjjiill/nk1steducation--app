import React, { ReactNode, useEffect, useState } from "react";
import { LayoutChangeEvent, Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

type Props = {
  header: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  isOpen?: boolean;
  onToggle?: () => void;
};

const Accordion: React.FC<Props> = ({
  header,
  children,
  defaultOpen = false,
  isOpen,
  onToggle,
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [contentHeight, setContentHeight] = useState(0);

  const opened = isOpen ?? internalOpen;

  const progress = useSharedValue(opened ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(opened ? 1 : 0, { duration: 250 });
  }, [opened, progress]);

  const handleToggle = () => {
    if (onToggle) {
      onToggle();
      return;
    }

    setInternalOpen((prev) => !prev);
  };

  const bodyStyle = useAnimatedStyle(() => ({
    height: progress.value * contentHeight,
    opacity: progress.value,
  }));

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.value * 180}deg` }],
  }));

  const onContentLayout = (event: LayoutChangeEvent) => {
    setContentHeight(event.nativeEvent.layout.height);
  };

  return (
    <View className="overflow-hidden rounded-2xl bg-light-primary/[0.05] border border-light-primary/[0.06]">
      <Pressable
        onPress={handleToggle}
        className="flex-row items-center justify-between px-5 py-5"
      >
        <View className="flex-1">{header}</View>

        <Animated.View style={chevronStyle}>
          <MaterialIcons name="keyboard-arrow-down" size={35} color="#5749da" />
        </Animated.View>
      </Pressable>

      <Animated.View style={bodyStyle} className="overflow-hidden">
        <View
          onLayout={onContentLayout}
          className="absolute left-0 right-0 border-t border-black/10 px-5 py-4"
        >
          {children}
        </View>
      </Animated.View>
    </View>
  );
};

export default Accordion;
