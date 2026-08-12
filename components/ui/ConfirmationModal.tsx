import React from "react";

import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { Button } from "./Button";

type AppModalProps = {
  visible: boolean;

  title: string;
  description?: string;

  children?: React.ReactNode;

  confirmText?: string;
  cancelText?: string;

  onClose: () => void;
  onCancel?: () => void;

  onConfirm?: (() => void) | (() => Promise<void>);

  confirmLoading?: boolean;
  confirmDisabled?: boolean;
  cancelDisabled?: boolean;

  showFooter?: boolean;
};

export function ConfirmationModal({
  visible,
  title,
  description,
  children,

  confirmText = "Confirm",
  cancelText = "Cancel",

  onClose,
  onCancel,
  onConfirm,

  confirmLoading = false,
  confirmDisabled = false,
  cancelDisabled = false,

  showFooter = true,
}: AppModalProps) {
  const handleClose = () => {
    if (confirmLoading) {
      return;
    }

    Keyboard.dismiss();
    onClose();
  };

  const handleCancel = () => {
    if (cancelDisabled || confirmLoading) {
      return;
    }

    Keyboard.dismiss();

    if (onCancel) {
      onCancel();
      return;
    }

    onClose();
  };

  const handleConfirm = () => {
    if (confirmDisabled || confirmLoading || !onConfirm) {
      return;
    }

    Keyboard.dismiss();

    void onConfirm();
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
        className="flex-1"
      >
        <View className="flex-1 items-center justify-center px-5 py-8">
          {/* Backdrop */}
          <Pressable
            accessibilityLabel="Close modal"
            onPress={handleClose}
            className="absolute inset-0 bg-black/50"
          />

          {/* Modal */}
          <View
            style={{
              width: "100%",
              maxWidth: 520,
              maxHeight: "92%",
              flexShrink: 1,
            }}
            className="overflow-hidden rounded-3xl bg-white"
          >
            {/* Header */}
            <View className="shrink-0 flex-row items-center border-b border-black/10 px-5 py-4">
              <Text
                numberOfLines={2}
                className="flex-1 pr-3 font-editorialMedium text-[1.3rem] leading-7 tracking-tight text-black/90"
              >
                {title}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close modal"
                disabled={confirmLoading}
                onPress={handleClose}
                className="h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/5"
                style={({ pressed }) => ({
                  opacity: pressed || confirmLoading ? 0.6 : 1,
                })}
              >
                <Ionicons name="close" size={18} color="#111111" />
              </Pressable>
            </View>

            {/* Scrollable body */}
            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={
                Platform.OS === "ios" ? "interactive" : "on-drag"
              }
              automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
              showsVerticalScrollIndicator={false}
              bounces={false}
              nestedScrollEnabled
              style={{
                flexGrow: 0,
                flexShrink: 1,
              }}
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 20,
                paddingBottom: 24,
              }}
            >
              {description ? (
                <Text className="font-saansRegular text-base leading-6 text-black/70">
                  {description}
                </Text>
              ) : null}

              {children ? (
                <View className={description ? "mt-5" : ""}>{children}</View>
              ) : null}
            </ScrollView>

            {/* Footer */}
            {showFooter ? (
              <View className="shrink-0 flex-row gap-3 border-t border-black/10 bg-white px-3 py-3">
                <View className="flex-1">
                  <Button
                    title={cancelText}
                    variant="outline"
                    disabled={cancelDisabled || confirmLoading}
                    onPress={handleCancel}
                    className="w-full"
                    textClassName="uppercase !text-[.8rem] !tracking-tight"
                  />
                </View>

                <View className="flex-1">
                  <Button
                    title={confirmLoading ? "Please wait..." : confirmText}
                    variant="blockPrimary"
                    disabled={confirmDisabled || confirmLoading}
                    onPress={handleConfirm}
                    className="w-full"
                    textClassName="uppercase !text-[.8rem] !tracking-tight"
                  />
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
