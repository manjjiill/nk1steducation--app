import { ActionSheetIOS, Alert, Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { File } from "expo-file-system";
import type { DiscussionImageInput } from "@/lib/api/discussion/discussion.type";

export const REPLY_IMAGE_HINT =
  "You can attach one JPG, PNG or WEBP image up to 1MB.";

export const REPLY_IMAGE_TOO_LARGE_MESSAGE =
  "Image must be 1MB or less. Please choose a smaller image.";

// Must match the server limit for discussionImage.
const REPLY_IMAGE_MAX_BYTES = 1024 * 1024;

// Small enough to stay under 1MB, large enough to keep handwriting readable.
const MAX_IMAGE_DIMENSION = 1600;

// The second quality is only used when the first result is still over 1MB.
const JPEG_QUALITIES = [0.7, 0.5];

/**
 * An error whose message can be shown to the user as is.
 */
export class ReplyImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReplyImageError";
  }
}

type ImageSource = "camera" | "library";

function chooseImageSource(): Promise<ImageSource | null> {
  return new Promise((resolve) => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: "Attach image",
          options: ["Cancel", "Take Photo", "Choose from Library"],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) resolve("camera");
          else if (buttonIndex === 2) resolve("library");
          else resolve(null);
        },
      );

      return;
    }

    Alert.alert(
      "Attach image",
      "Choose an option",
      [
        {
          text: "Camera",
          onPress: () => resolve("camera"),
        },
        {
          text: "Gallery",
          onPress: () => resolve("library"),
        },
        {
          text: "Cancel",
          style: "cancel",
          onPress: () => resolve(null),
        },
      ],
      {
        cancelable: true,
        onDismiss: () => resolve(null),
      },
    );
  });
}

async function launchPicker(source: ImageSource) {
  // Every image is re-encoded below, so ask the picker for the original file
  // rather than compressing it twice.
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    quality: 1,
  };

  if (source === "camera") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Permission required",
        "Camera permission is required to take a photo.",
      );
      return null;
    }

    const result = await ImagePicker.launchCameraAsync(options);

    return result.canceled ? null : (result.assets[0] ?? null);
  }

  const result = await ImagePicker.launchImageLibraryAsync(options);

  return result.canceled ? null : (result.assets[0] ?? null);
}

/**
 * Converts any picked image (HEIC, PNG, large photos) to a JPEG that is at
 * most MAX_IMAGE_DIMENSION on its longest side and REPLY_IMAGE_MAX_BYTES on
 * disk.
 */
export async function prepareReplyImage(
  uri: string,
): Promise<DiscussionImageInput> {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  let image = original;

  try {
    const longestSide = Math.max(original.width, original.height);

    if (longestSide > MAX_IMAGE_DIMENSION) {
      const scale = MAX_IMAGE_DIMENSION / longestSide;

      image = await ImageManipulator.manipulate(original)
        .resize({
          width: Math.round(original.width * scale),
          height: Math.round(original.height * scale),
        })
        .renderAsync();
    }

    for (const compress of JPEG_QUALITIES) {
      const saved = await image.saveAsync({
        compress,
        format: SaveFormat.JPEG,
      });

      // The picker's fileSize can be missing, so read the converted file.
      const file = new File(saved.uri);

      if (!file.exists) {
        throw new ReplyImageError(
          "Could not read the selected image. Please try another one.",
        );
      }

      if (file.size <= REPLY_IMAGE_MAX_BYTES) {
        return {
          uri: saved.uri,
          fileName: "reply.jpg",
          mimeType: "image/jpeg",
        };
      }
    }
  } finally {
    if (image !== original) {
      image.release();
    }

    original.release();
  }

  throw new ReplyImageError(REPLY_IMAGE_TOO_LARGE_MESSAGE);
}

/**
 * Lets the user take or choose a photo and returns it ready for upload, or
 * null if they cancel. Throws ReplyImageError for problems worth showing.
 */
export async function pickReplyImage(): Promise<DiscussionImageInput | null> {
  const source = await chooseImageSource();

  if (!source) {
    return null;
  }

  const asset = await launchPicker(source);

  if (!asset) {
    return null;
  }

  return prepareReplyImage(asset.uri);
}
