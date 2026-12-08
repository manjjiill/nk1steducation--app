import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { Modal, Pressable, View } from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { P } from "./Typography";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type SelectOption = {
  label: string;
  value: string;
};

type SelectProps<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label?: string;
  placeholder?: string;
  options: SelectOption[];
  className?: string;
};

export function Select<T extends FieldValues>({
  control,
  name,
  label,
  placeholder = "Select option",
  options,
  className = "",
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange }, fieldState: { error } }) => {
        const selectedOption = options.find((option) => option.value === value);

        return (
          <View className="gap-1">
            {label && <P className="font-saansMedium">{label}</P>}

            <Pressable
              onPress={() => setOpen(true)}
              className={`rounded-xl h-[4rem] px-4 font-saansRegular bg-light-secondary border flex-row items-center justify-between ${
                error
                  ? "border-red-500"
                  : open
                    ? "border-blue-500"
                    : "border-transparent"
              } ${className}`}
            >
              <P
                className={
                  selectedOption
                    ? "text-light-text font-saansRegular"
                    : "text-black/50 font-saansRegular"
                }
              >
                {selectedOption?.label ||
                  placeholder.replace(/\b\w/g, (c) => c.toUpperCase())}
              </P>

              <Ionicons
                name={open ? "chevron-up" : "chevron-down"}
                size={22}
                color="rgba(0,0,0,0.55)"
              />
            </Pressable>

            {error?.message && (
              <P className="text-sm text-red-500">{error.message}</P>
            )}

            <Modal
              visible={open}
              transparent
              animationType="fade"
              onRequestClose={() => setOpen(false)}
            >
              <Pressable
                onPress={() => setOpen(false)}
                className="flex-1 bg-black/40 justify-end"
              >
                <Pressable
                  className="bg-white rounded-t-3xl px-5 pt-5"
                  style={{
                    paddingBottom: Math.max(insets.bottom, 20),
                  }}
                >
                  <P className="text-lg font-saansMedium mb-4">
                    {label || placeholder}
                  </P>

                  {options.map((option) => {
                    const active = option.value === value;

                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => {
                          onChange(option.value);
                          setOpen(false);
                        }}
                        className="h-[3.75rem] flex-row items-center justify-between border-b border-black/10"
                      >
                        <P className="text-light-text font-saansRegular">
                          {option.label}
                        </P>

                        {active && (
                          <Ionicons
                            name="checkmark"
                            size={22}
                            color="#2563EB"
                          />
                        )}
                      </Pressable>
                    );
                  })}
                </Pressable>
              </Pressable>
            </Modal>
          </View>
        );
      }}
    />
  );
}
