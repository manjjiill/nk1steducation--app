import React, { useState } from "react";
import { ActivityIndicator, View, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import Toast from "react-native-toast-message";
import { PageBanner } from "../ui/PageBanner";
import NoResults from "../ui/NoResults";
import { NoteCard } from "../Cards/Note";
import {
  useMyOfflineNotes,
  useRemoveOfflineNote,
} from "../../lib/api/offlineNote/offlineNote.hook";
import { prepareOfflineNoteForViewing } from "../../lib/offline/secureOfflineNote";
import { showErrorToast } from "../../utils/showErrorToast";

export default function SavedNotes() {
  const router = useRouter();

  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);

  const { offlineNotes, isLoadingOfflineNotes, errorOfflineNotes } =
    useMyOfflineNotes();

  const { removeOffline } = useRemoveOfflineNote();

  const handleViewNote = async (noteId: string, title: string) => {
    try {
      const tempPdfUri = await prepareOfflineNoteForViewing(noteId);

      router.push({
        pathname: "/pdf-viewer",
        params: {
          title,
          pdfUrl: tempPdfUri,
          isOffline: "true",
          noteId,
        },
      });
    } catch (error) {
      console.log("OPEN SAVED NOTE ERROR:", error);
      showErrorToast(error, "Could not open note");
    }
  };

  const handleDeleteNote = (noteId: string, title: string) => {
    Alert.alert(
      "Delete saved note?",
      `Remove "${title}" from your offline saved notes?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setDeletingNoteId(noteId);

              await removeOffline(noteId);

              Toast.show({
                type: "success",
                text1: "Saved note removed",
                text2: "This note has been deleted from offline storage.",
              });
            } catch (error) {
              console.log("DELETE SAVED NOTE ERROR:", error);
              showErrorToast(error, "Could not delete saved note");
            } finally {
              setDeletingNoteId(null);
            }
          },
        },
      ],
    );
  };

  return (
    <View className="flex-1 bg-white">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-[6.5rem]"
      >
        <PageBanner
          title="Saved Notes"
          subtitle="View your downloaded and saved study notes"
          backHref={"/profile"}
        />

        {isLoadingOfflineNotes ? (
          <View className="py-20 items-center justify-center">
            <ActivityIndicator />
          </View>
        ) : errorOfflineNotes ? (
          <View className="pt-[5rem]">
            <NoResults
              icon={require("../../assets/icons/3d/notes.webp")}
              title="Could not load saved notes"
              description="Something went wrong while loading your saved notes."
            />
          </View>
        ) : offlineNotes.length > 0 ? (
          <View className="px-6 mt-6 gap-4">
            {offlineNotes.map((offlineNote) => {
              const note = offlineNote.note;

              if (!note) return null;

              return (
                <NoteCard
                  key={offlineNote._id}
                  title={note.title}
                  onView={() => handleViewNote(note._id, note.title)}
                  onDelete={() => handleDeleteNote(note._id, note.title)}
                  isDeleting={deletingNoteId === note._id}
                />
              );
            })}
          </View>
        ) : (
          <View className="pt-[5rem]">
            <NoResults
              icon={require("../../assets/icons/3d/notes.webp")}
              title="No saved notes"
              description="You have not saved any notes offline yet."
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}
