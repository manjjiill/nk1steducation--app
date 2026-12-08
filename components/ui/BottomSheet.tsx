import React, { ReactNode, useCallback, useEffect, useRef } from "react";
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
  closeDisabled?: boolean;
};

const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  onClose,
  children,
  heightPercent = 92,
  showCloseButton = true,
  closeDisabled = false,
}) => {
  const translateY = useRef(new Animated.Value(height)).current;
  const closeDisabledRef = useRef(closeDisabled);
  const onCloseRef = useRef(onClose);
  const isClosingRef = useRef(false);

  closeDisabledRef.current = closeDisabled;
  onCloseRef.current = onClose;

  const openSheet = useCallback(() => {
    isClosingRef.current = false;
    translateY.stopAnimation();
    translateY.setValue(height);

    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      damping: 18,
      stiffness: 120,
    }).start();
  }, [translateY]);

  const restoreSheet = useCallback(() => {
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      damping: 20,
      stiffness: 180,
    }).start();
  }, [translateY]);

  const closeSheet = useCallback(() => {
    if (closeDisabledRef.current || isClosingRef.current) {
      return;
    }

    isClosingRef.current = true;

    Animated.timing(translateY, {
      toValue: height,
      duration: 220,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        onCloseRef.current();
        return;
      }

      isClosingRef.current = false;
    });
  }, [translateY]);

  useEffect(() => {
    if (visible) {
      openSheet();
    }
  }, [openSheet, visible]);

  const closeSheetRef = useRef(closeSheet);
  const restoreSheetRef = useRef(restoreSheet);

  closeSheetRef.current = closeSheet;
  restoreSheetRef.current = restoreSheet;

  const panResponder = useRef(
    PanResponder.create({
      // Claim touches that begin on the handle so ScrollViews inside the sheet
      // cannot steal the dismissal gesture on either Android or iOS.
      onStartShouldSetPanResponder: () => !closeDisabledRef.current,
      onStartShouldSetPanResponderCapture: () => !closeDisabledRef.current,

      onMoveShouldSetPanResponder: (_, gestureState) => {
        return (
          !closeDisabledRef.current &&
          gestureState.dy > 4 &&
          Math.abs(gestureState.dy) > Math.abs(gestureState.dx)
        );
      },

      onPanResponderGrant: () => {
        translateY.stopAnimation();
      },

      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },

      onPanResponderRelease: (_, gestureState) => {
        const draggedFarEnough = gestureState.dy > 72;
        const flickedDown = gestureState.dy > 16 && gestureState.vy > 0.65;

        if (draggedFarEnough || flickedDown) {
          closeSheetRef.current();
        } else {
          restoreSheetRef.current();
        }
      },

      onPanResponderTerminate: () => {
        restoreSheetRef.current();
      },

      onPanResponderTerminationRequest: () => false,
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
            accessible
            accessibilityLabel="Drag down to close"
            className="h-12 items-center justify-start pt-4"
          >
            <View className="h-1.5 w-14 rounded-full bg-gray-300" />
          </View>

          {showCloseButton && (
            <Pressable
              disabled={closeDisabled}
              accessibilityState={{ disabled: closeDisabled }}
              onPress={closeSheet}
              className={`absolute right-5 top-5 z-10 h-9 w-9 items-center justify-center rounded-full bg-gray-100 ${
                closeDisabled ? "opacity-50" : "opacity-100"
              }`}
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
