import Toast from "react-native-toast-message";
import { getErrorMessage } from "./getErrorMessage";

export function showErrorToast(
  error: unknown,
  title = "Something went wrong",
  fallback = "Please try again",
) {
  const message = getErrorMessage(error, fallback);

  Toast.show({
    type: "error",
    text1: title,
    text2: message,
  });
}
