import React, { useEffect, useState } from "react";
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { H2 } from "../ui/Typography";
import { getInitials } from "../../utils";
import { showErrorToast } from "../../utils/showErrorToast";
import Toast from "react-native-toast-message";

type ProfileImageUploaderProps = {
  name?: string;
  photo?: string | null;
  isUploading?: boolean;
  onUpload: (formData: FormData) => Promise<unknown>;
};

export default function ProfileImageUploader({
  name,
  photo,
  isUploading = false,
  onUpload,
}: ProfileImageUploaderProps) {
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(
    photo ?? null,
  );

  useEffect(() => {
    setPreviewPhoto(photo ?? null);
  }, [photo]);

  const handlePickImage = () => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: "Update profile photo",
          options: ["Cancel", "Take Photo", "Choose from Gallery"],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) openCamera();
          if (buttonIndex === 2) openGallery();
        },
      );

      return;
    }

    Alert.alert("Update profile photo", "Choose an option", [
      {
        text: "Camera",
        onPress: openCamera,
      },
      {
        text: "Gallery",
        onPress: openGallery,
      },
      {
        text: "Cancel",
        style: "cancel",
      },
    ]);
  };

  const openCamera = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Camera permission is required to take a profile photo.",
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled) return;

      await uploadImage(result.assets[0]);
    } catch (error) {
      showErrorToast(error, "Could not open camera");
    }
  };

  const openGallery = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Gallery permission is required to choose a profile photo.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled) return;

      await uploadImage(result.assets[0]);
    } catch (error) {
      showErrorToast(error, "Could not open gallery");
    }
  };

  const uploadImage = async (asset: ImagePicker.ImagePickerAsset) => {
    const previousPhoto = previewPhoto;

    try {
      setPreviewPhoto(asset.uri);

      const formData = new FormData();

      const fileName =
        asset.fileName ||
        `profile-${Date.now()}.${getFileExtension(asset.uri)}`;

      const mimeType = asset.mimeType || getMimeType(asset.uri);

      formData.append("photo", {
        uri:
          Platform.OS === "ios" ? asset.uri.replace("file://", "") : asset.uri,
        name: fileName,
        type: mimeType,
      } as any);

      await onUpload(formData);

      Toast.show({
        type: "success",
        text1: "Profile updated",
        text2: "Your profile photo has been updated.",
      });
    } catch (error) {
      setPreviewPhoto(previousPhoto);
      showErrorToast(error, "Profile photo update failed");
    }
  };

  return (
    <View className="relative items-center">
      {previewPhoto ? (
        <Image
          source={{ uri: previewPhoto }}
          className="h-28 w-28 rounded-full border-4 border-white"
        />
      ) : (
        <View className="h-28 w-28 items-center justify-center rounded-full border-4 border-black/[.015] bg-light-primary/10">
          <H2 className="text-4xl font-editorialUltraLight uppercase tracking-tighter text-black">
            {getInitials(name)}
          </H2>
        </View>
      )}

      <Pressable
        onPress={handlePickImage}
        disabled={isUploading}
        className="absolute bottom-[-.7rem] rounded-full bg-light-primary p-2"
      >
        {isUploading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Ionicons name="pencil" size={16} color="#fff" />
        )}
      </Pressable>
    </View>
  );
}

function getFileExtension(uri: string) {
  const extension = uri.split(".").pop();

  if (!extension || extension.length > 5) {
    return "jpg";
  }

  return extension;
}

function getMimeType(uri: string) {
  const extension = getFileExtension(uri).toLowerCase();

  if (extension === "png") return "image/png";
  if (extension === "webp") return "image/webp";
  if (extension === "heic") return "image/heic";
  if (extension === "heif") return "image/heif";

  return "image/jpeg";
}
