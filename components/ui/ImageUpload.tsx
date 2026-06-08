import React from "react";
import { Image, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { P } from "./Typography";

export type PickedImage = {
  uri: string;
  fileName?: string | null;
  mimeType?: string;
};

type Props = {
  label: string;
  value?: PickedImage | null;
  onChange: (image: PickedImage | null) => void;
};

const ImageUpload = ({ label, value, onChange }: Props) => {
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.canceled) return;

    const asset = result.assets[0];

    onChange({
      uri: asset.uri,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
    });
  };

  return (
    <View className="mb-2.5">
      {label && <P className="font-saansMedium mb-1">{label}</P>}

      {value?.uri ? (
        <View className="rounded-xl border border-gray-200 overflow-hidden bg-white">
          <Image source={{ uri: value.uri }} className="h-48 w-full" />

          <View className="flex-row">
            <Pressable
              onPress={pickImage}
              className="flex-1 h-12 items-center justify-center border-r border-gray-200"
            >
              <Text className="font-saansSemiBold uppercase tracking-tight text-xs text-light-primary">Change</Text>
            </Pressable>

            <Pressable
              onPress={() => onChange(null)}
              className="flex-1 h-12 items-center justify-center"
            >
              <Text className="font-saansSemiBold uppercase tracking-tight text-xs text-red-500">Remove</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          onPress={pickImage}
          className="h-36 rounded-xl border border-dashed border-gray-300 items-center justify-center bg-gray-50"
        >
          <Ionicons name="image-outline" size={35} color="#6B7280" />

          <Text className="mt-2 text-lg font-editorialMedium capitalize text-light-primary">
            Upload image
          </Text>

          <Text className="text-sm font-saansMedium tracking-tight capitalize text-gray-500">
            Optional discussion image
          </Text>
        </Pressable>
      )}
    </View>
  );
};

export default ImageUpload;
