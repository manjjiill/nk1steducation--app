import React, { useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import {
  deleteOfflineNoteSecurely,
  saveEncryptedOfflineNote,
} from "../../../lib/offline/secureOfflineNote";
import {
  useOfflineNoteDownloadData,
  useOfflineNoteStatus,
  useRemoveOfflineNote,
  useSaveNoteForOffline,
} from "../../../lib/api/offlineNote/offlineNote.hook";
import {
  useNotePdfUrl,
  useTrackNoteView,
} from "../../../lib/api/note/note.hook";
import Toast from "react-native-toast-message";
import { showErrorToast } from "../../../utils/showErrorToast";
import { Note } from "@/lib/api/note/note.type";

type Props = {
  note: Note;
  onView?: (note: Note, pdfUrl: string) => void;
};

const NoteCard: React.FC<Props> = ({ note, onView }) => {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isFetchingView, setIsFetchingView] = useState(false);

  const hasTrackedViewRef = useRef(false);

  const { isSavedOffline, isLoadingOfflineNoteStatus } = useOfflineNoteStatus(
    note._id,
  );
  const { getDownloadData, isGettingDownloadData } =
    useOfflineNoteDownloadData();
  const { saveOffline, isSavingOffline } = useSaveNoteForOffline();
  const { removeOffline, isRemovingOffline } = useRemoveOfflineNote();

  const notePdfUrlMutation = useNotePdfUrl();
  const trackNoteViewMutation = useTrackNoteView();

  const isOfflineLoading =
    isLoadingOfflineNoteStatus ||
    isGettingDownloadData ||
    isSavingOffline ||
    isRemovingOffline ||
    isDownloadingPdf;

  const isViewLoading = isFetchingView;

  const isCardDisabled = isOfflineLoading || isViewLoading;

  // const handleOfflinePress = async () => {
  //   try {
  //     setIsDownloadingPdf(true);

  //     if (isSavedOffline) {
  //       await deleteOfflineNoteSecurely(note._id);
  //       await removeOffline(note._id);
  //       Toast.show({ type: "success", text1: "Removed offline" });
  //       return;
  //     }

  //     const downloadableNote = await getDownloadData(note._id);

  //     if (!downloadableNote?.pdfUrl) throw new Error("PDF URL not found");

  //     await saveEncryptedOfflineNote(downloadableNote);
  //     await saveOffline(note._id);
  //     Toast.show({ type: "success", text1: "Saved offline" });
  //   } catch (error) {
  //     showErrorToast(error, "Offline action failed");
  //   } finally {
  //     setIsDownloadingPdf(false);
  //   }
  // };

  const handleOfflinePress = async () => {
    try {
      setIsDownloadingPdf(true);

      if (isSavedOffline) {
        await deleteOfflineNoteSecurely(note._id);
        await removeOffline(note._id);

        Toast.show({
          type: "success",
          text1: "Removed offline",
        });

        return;
      }

      console.log("Downloading note:", {
        noteId: note._id,
        note,
      });

      const downloadableNote = await getDownloadData(note._id);

      console.log("OFFLINE DOWNLOAD DATA:", downloadableNote);

      if (!downloadableNote?.pdfUrl) {
        throw new Error("PDF URL not returned from offline download API");
      }

      await saveEncryptedOfflineNote(downloadableNote);

      console.log("Encrypted PDF saved locally");

      await saveOffline(note._id);

      console.log("Offline note registered on backend");

      Toast.show({
        type: "success",
        text1: "Saved offline",
      });
    } catch (error) {
      console.error("OFFLINE NOTE ERROR:", error);

      showErrorToast(error, "Offline action failed");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleViewPress = async () => {
    try {
      setIsFetchingView(true);

      const pdfUrl = await notePdfUrlMutation.mutateAsync({
        noteId: note._id,
      });

      if (!hasTrackedViewRef.current) {
        hasTrackedViewRef.current = true;

        try {
          await trackNoteViewMutation.mutateAsync({
            noteId: note._id,
          });
        } catch {
          hasTrackedViewRef.current = false;
        }
      }

      onView?.(note, pdfUrl);
    } catch (error) {
      showErrorToast(error, "Failed to open PDF");
    } finally {
      setIsFetchingView(false);
    }
  };

  return (
    <View className="rounded-xl border border-black/[.05] bg-white px-4 py-4">
      {/* ... Header stays the same ... */}
      <View className="flex-row items-center gap-x-4">
        <View className="h-11 w-11 items-center justify-center rounded-full bg-light-primary/10">
          <MaterialIcons name="description" size={24} color="#111827" />
        </View>
        <View className="flex-1">
          <Text className="text-base font-saansMedium tracking-tight text-light-primary">
            {note.title}
          </Text>
          <Text className="mt-1 text-xs font-saansMedium uppercase tracking-tight text-gray-700">
            {isSavedOffline ? "Available Offline" : "PDF Note"}
          </Text>
        </View>
      </View>

      <View className="mt-4 flex-row gap-x-3 border-t border-black/10 pt-4">
        <Pressable
          disabled={isCardDisabled}
          onPress={handleOfflinePress}
          className={`flex-1 flex-row items-center justify-center gap-x-2 rounded-lg border px-2 py-2 ${
            isSavedOffline
              ? "bg-light-primary border-light-primary"
              : "bg-black/[0.05] border-black/10"
          } ${isCardDisabled ? "opacity-70" : "opacity-100"}`}
        >
          {isOfflineLoading ? (
            <ActivityIndicator
              size="small"
              color={isSavedOffline ? "#fff" : "#111827"}
            />
          ) : (
            <MaterialIcons
              name={isSavedOffline ? "offline-pin" : "download"}
              size={18}
              color={isSavedOffline ? "#fff" : "#111827"}
            />
          )}
          <Text
            className={`text-xs font-saansMedium uppercase shadow-xs ${isSavedOffline ? "text-white" : "text-black"}`}
          >
            {isOfflineLoading
              ? isSavedOffline
                ? "Removing..."
                : "Downloading..."
              : isSavedOffline
                ? "Remove Offline"
                : "Save Offline"}
          </Text>
        </Pressable>

        <Pressable
          disabled={isCardDisabled}
          onPress={handleViewPress}
          className={`flex-1 flex-row items-center justify-center gap-x-2 rounded-lg bg-light-primary px-3 py-3 ${
            isCardDisabled ? "opacity-70" : "opacity-100"
          }`}
        >
          {isViewLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <MaterialIcons name="visibility" size={18} color="#fff" />
          )}
          <Text className="text-xs font-saansMedium uppercase text-white shadow-xs">
            {isViewLoading ? "Loading..." : "View"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

export default NoteCard;
