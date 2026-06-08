import React, { useRef, useState } from "react";
import { View } from "react-native";
import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import {
  actions,
  RichEditor,
  RichToolbar,
} from "react-native-pell-rich-editor";
import { P } from "./Typography";

type RichTextEditorProps<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label?: string;
  placeholder?: string;
  className?: string;
};

export function RichTextEditor<T extends FieldValues>({
  control,
  name,
  label,
  placeholder = "Write something...",
  className = "",
}: RichTextEditorProps<T>) {
  const richText = useRef<RichEditor>(null);
  const [focused, setFocused] = useState(false);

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

          <View
            className={`rounded-xl overflow-hidden bg-gray-50 border ${
              error
                ? "border-red-500"
                : focused
                  ? "border-blue-500"
                  : "border-gray-200"
            } ${className}`}
          >
            <RichToolbar
              editor={richText}
              actions={[
                actions.setBold,
                actions.setItalic,
                actions.setUnderline,
                actions.insertBulletsList,
                actions.insertOrderedList,
                actions.undo,
                actions.redo,
              ]}
              style={{
                borderBottomWidth: 1,
                borderBottomColor: "rgba(0,0,0,0.08)",
                backgroundColor: "transparent",
              }}
              iconTint="rgba(0,0,0,0.55)"
              selectedIconTint="#2563EB"
            />

            <RichEditor
              ref={richText}
              initialContentHTML={value || ""}
              placeholder={placeholder.replace(/\b\w/g, (c) => c.toUpperCase())}
              onChange={onChange}
              onFocus={() => setFocused(true)}
              onBlur={() => {
                setFocused(false);
                onBlur();
              }}
              editorStyle={{
                backgroundColor: "transparent",
                color: "#111827",
                placeholderColor: "rgba(0,0,0,0.5)",
                contentCSSText: `
                  font-size: 16px;
                  min-height: 180px;
                  font-family: sans-serif;
                   padding: 14px;
                `,
              }}
              style={{
                minHeight: 220,
              }}
            />
          </View>

          {error?.message && (
            <P className="text-sm text-red-500">{error.message}</P>
          )}
        </View>
      )}
    />
  );
}

export default RichTextEditor;
