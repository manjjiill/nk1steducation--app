import React from "react";
import {
  Modal,
  Pressable,
  Text,
  View,
  TouchableWithoutFeedback,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { Button } from "./Button";
import { H3, P } from "./Typography";

type AppModalProps = {
  visible: boolean;
  title: string;
  description?: string;
  children?: React.ReactNode;

  confirmText?: string;
  cancelText?: string;

  onClose: () => void;
  onCancel?: () => void;
  onConfirm?: () => void;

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
  const handleCancel = () => {
    if (onCancel) {
      onCancel();
      return;
    }

    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 items-center justify-center bg-black/50 px-5">
          <TouchableWithoutFeedback>
            <View className="w-full rounded-2xl bg-white overflow-hidden">
              {/* Header */}
              <View className="flex-row items-center justify-between border-b border-black/10 px-5 py-4">
                <H3 className="flex-1 pr-4 font-editorialMedium tracking-tighter text-xl">
                  {title}
                </H3>

                <Pressable
                  onPress={onClose}
                  className="h-9 w-9 items-center justify-center rounded-full bg-black/5"
                >
                  <Ionicons name="close" size={18} color="#111" />
                </Pressable>
              </View>

              <View className="px-5 py-5">
                {description ? (
                  <P className="text-base leading-6 text-black/80">
                    {description}
                  </P>
                ) : null}

                {children ? (
                  <View className={description ? "mt-4" : ""}>{children}</View>
                ) : null}
              </View>

              {showFooter ? (
                <View className="flex-row gap-3 mt-2.5 px-3 py-3">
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
                      onPress={onConfirm}
                      className="w-full"
                      textClassName="uppercase !text-[.8rem] !tracking-tight"
                    />
                  </View>
                </View>
              ) : null}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
