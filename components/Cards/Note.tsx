import { useEffect, useRef } from "react";
import { ActivityIndicator, View, Pressable } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { H2, P } from "../ui/Typography";
import { Ionicons } from "@expo/vector-icons";
import NetInfo from "@react-native-community/netinfo";
import Toast from "react-native-toast-message";

type NoteCardProps = {
  title: string;
  onView?: () => void;
  onDelete?: () => void;
  isDeleting?: boolean;
  hintSwipe?: boolean;
};

export function NoteCard({
  title,
  onView,
  onDelete,
  isDeleting = false,
  hintSwipe = false,
}: NoteCardProps) {
  const swipeableRef = useRef<Swipeable>(null);

  useEffect(() => {
    if (!hintSwipe || !onDelete) return;

    const openTimer = setTimeout(() => {
      swipeableRef.current?.openLeft();
    }, 600);

    const closeTimer = setTimeout(() => {
      swipeableRef.current?.close();
    }, 1700);

    return () => {
      clearTimeout(openTimer);
      clearTimeout(closeTimer);
    };
  }, [hintSwipe, onDelete]);

  const handleDeletePress = async () => {
    if (!onDelete) return;

    // Check internet connection before attempting to delete
    const networkState = await NetInfo.fetch();

    if (!networkState.isConnected) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "You must be online to remove this saved note.",
      });

      // Close the swipeable row since the action was blocked
      swipeableRef.current?.close();
      return;
    }

    // If online, proceed with the deletion
    onDelete();
  };

  const renderLeftActions = () => {
    if (!onDelete) return null;

    return (
      <Pressable
        onPress={handleDeletePress}
        disabled={isDeleting}
        className="w-24 rounded-2xl bg-red-500 items-center justify-center mr-3"
      >
        {isDeleting ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="trash-outline" size={14} color="#fff" />

            <P className="text-xs font-saansSemiBold uppercase text-white">
              Delete
            </P>
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <Swipeable
      ref={swipeableRef}
      renderLeftActions={renderLeftActions}
      overshootLeft={false}
      enabled={Boolean(onDelete)}
    >
      <View className="rounded-2xl bg-light-background border border-black/40 py-5 px-3.5">
        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-1">
            <H2
              style={{ lineHeight: 22 }}
              className="text-[1.25rem] font-editorialRegular text-black"
            >
              {title}
            </H2>
          </View>

          <Pressable
            onPress={onView}
            className="rounded-full bg-light-primary px-5 py-1.5"
          >
            <P className="text-xs font-saansSemiBold uppercase text-white">
              View
            </P>
          </Pressable>
        </View>
      </View>
    </Swipeable>
  );
}
