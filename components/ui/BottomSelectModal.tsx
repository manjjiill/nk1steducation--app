import React from "react";
import { Modal, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "./Typography";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type BottomSelectOption<T extends string = string> = {
  label: string;
  value: T;
};

type BottomSelectModalProps<T extends string = string> = {
  visible: boolean;
  title?: string;
  value?: T;
  options: BottomSelectOption<T>[];
  onChange: (value: T) => void;
  onClose: () => void;
};

export function BottomSelectModal<T extends string = string>({
  visible,
  title = "Select Option",
  value,
  options,
  onChange,
  onClose,
}: BottomSelectModalProps<T>) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable onPress={onClose} className="flex-1 bg-black/40 justify-end">
        <Pressable
          className="bg-white rounded-t-3xl px-5 pt-5"
          style={{
            paddingBottom: Math.max(insets.bottom, 20),
          }}
        >
          <P className="text-lg font-saansMedium mb-4">{title}</P>

          {options.map((option) => {
            const active = option.value === value;

            return (
              <Pressable
                key={option.value}
                onPress={() => {
                  onChange(option.value);
                  onClose();
                }}
                className="h-[3.75rem] flex-row items-center justify-between border-b border-black/10"
              >
                <P className="text-light-text font-saansRegular">
                  {option.label}
                </P>

                {active && (
                  <Ionicons name="checkmark" size={22} color="#2563EB" />
                )}
              </Pressable>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default BottomSelectModal;
