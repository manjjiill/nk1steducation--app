import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { TextInput, View, Pressable, type TextInputProps } from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { P } from "./Typography";

type InputProps<T extends FieldValues> = TextInputProps & {
  control: Control<T>;
  name: Path<T>;
  label?: string;
};

export function Input<T extends FieldValues>({
  control,
  name,
  label,
  className = "",
  placeholder,
  style,
  secureTextEntry,
  ...props
}: InputProps<T> & { className?: string }) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = !!secureTextEntry;

  return (
    <Controller
      control={control}
      name={name}
      render={({
        field: { value, onChange, onBlur },
        fieldState: { error },
      }) => (
        <View className="gap-1">
          {label && <P className="font-saansMedium">{label}</P>}

          <View className="relative">
            <TextInput
              value={value}
              onChangeText={onChange}
              onBlur={() => {
                setFocused(false);
                onBlur();
              }}
              onFocus={() => setFocused(true)}
              placeholder={placeholder?.replace(/\b\w/g, (c) =>
                c.toUpperCase(),
              )}
              placeholderTextColor="rgba(0,0,0,0.5)"
              secureTextEntry={isPassword && !showPassword}
              style={[{ fontSize: 16 }, style]}
              className={`rounded-xl h-[4rem] px-4 font-saansRegular bg-light-secondary text-light-text border ${
                isPassword ? "pr-12" : ""
              } ${
                error
                  ? "border-red-500"
                  : focused
                    ? "border-blue-500"
                    : "border-transparent"
              } ${className}`}
              {...props}
            />

            {isPassword && (
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                className="absolute right-4 top-0 h-[4rem] items-center justify-center"
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={22}
                  color="rgba(0,0,0,0.55)"
                />
              </Pressable>
            )}
          </View>

          {error?.message && (
            <P className="text-sm text-red-500">{error.message}</P>
          )}
        </View>
      )}
    />
  );
}
