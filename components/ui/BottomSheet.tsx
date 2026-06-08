import React, { ReactNode, useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Pressable,
  Text,
  View,
} from "react-native";

const { height } = Dimensions.get("window");

type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  heightPercent?: number;
  showCloseButton?: boolean;
};

const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  onClose,
  children,
  heightPercent = 92,
  showCloseButton = true,
}) => {
  const translateY = useRef(new Animated.Value(height)).current;

  const closeSheet = () => {
    Animated.timing(translateY, {
      toValue: height,
      duration: 240,
      useNativeDriver: true,
    }).start(onClose);
  };

  useEffect(() => {
    if (visible) {
      translateY.setValue(height);

      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 18,
        stiffness: 120,
      }).start();
    }
  }, [visible, translateY]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return gestureState.dy > 8;
      },

      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },

      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 120 || gestureState.vy > 1.2) {
          closeSheet();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeSheet}
    >
      <View className="flex-1 justify-end bg-black/40">
        <Animated.View
          style={{
            height: `${heightPercent}%`,
            transform: [{ translateY }],
          }}
          className="rounded-t-[2rem] bg-white"
        >
          <View
            {...panResponder.panHandlers}
            className="items-center pt-4 pb-3"
          >
            <View className="h-1.5 w-14 rounded-full bg-gray-300" />
          </View>

          {showCloseButton && (
            <Pressable
              onPress={closeSheet}
              className="absolute right-5 top-5 z-10 h-9 w-9 items-center justify-center rounded-full bg-gray-100"
            >
              <Text className="text-xl text-black">×</Text>
            </Pressable>
          )}

          {children}
        </Animated.View>
      </View>
    </Modal>
  );
};

export default BottomSheet;
