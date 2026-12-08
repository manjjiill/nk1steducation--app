import { useCallback, useRef, useState } from "react";
import { Alert } from "react-native";
import type { DiscussionImageInput } from "@/lib/api/discussion/discussion.type";
import { pickReplyImage, ReplyImageError } from "@/utils/replyImage";

/**
 * Picks and prepares a reply image, alerting the user if it can't be used.
 * Resolves to null when the user cancels or the image is rejected.
 */
export function useReplyImagePicker() {
  const busyRef = useRef(false);
  const [isPicking, setIsPicking] = useState(false);

  const pickImage = useCallback(async (): Promise<DiscussionImageInput | null> => {
    if (busyRef.current) return null;

    busyRef.current = true;
    setIsPicking(true);

    try {
      return await pickReplyImage();
    } catch (error) {
      // An alert rather than a toast, because toasts cut messages to one line.
      Alert.alert(
        "Could not attach image",
        error instanceof ReplyImageError
          ? error.message
          : "Please try another image.",
      );

      return null;
    } finally {
      busyRef.current = false;
      setIsPicking(false);
    }
  }, []);

  return { pickImage, isPicking };
}
