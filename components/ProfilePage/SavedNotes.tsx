import React, { useEffect, useState } from "react";
import { ActivityIndicator, View, ScrollView, Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import Toast from "react-native-toast-message";
import { Ionicons } from "@expo/vector-icons";
import { PageBanner } from "../ui/PageBanner";
import { P } from "../ui/Typography";
import NoResults from "../ui/NoResults";
import { NoteCard, type NoteViewContext } from "../Cards/Note";
import {
  useMyOfflineNotes,
  useRemoveOfflineNote,
} from "../../lib/api/offlineNote/offlineNote.hook";
import {
  canStreamOfflineNote,
  deleteTempOfflinePdf,
  isOfflineNoteCancelled,
  prepareOfflineNoteForViewing,
} from "../../lib/offline/secureOfflineNote";
import { showErrorToast } from "../../utils/showErrorToast";

const SAVED_NOTES_SWIPE_HINT_KEY = "saved_notes_swipe_hint_seen";

export default function SavedNotes() {
  const router = useRouter();

  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const [showSwipeHint, setShowSwipeHint] = useState(false);

  const { offlineNotes, isLoadingOfflineNotes, errorOfflineNotes } =
    useMyOfflineNotes();

  const { removeOffline } = useRemoveOfflineNote();

  // Entries whose note no longer exists render nothing; leave them out so an
  // empty list shows the "No saved notes" message instead of a blank page.
  const visibleNotes = offlineNotes.filter(
    (entry) => entry.note && typeof entry.note === "object",
  );

  useEffect(() => {
    if (isLoadingOfflineNotes) return;
    if (errorOfflineNotes) return;
    if (!offlineNotes || offlineNotes.length === 0) return;

    let isActive = true;

    const run = async () => {
      try {
        const seen = await AsyncStorage.getItem(SAVED_NOTES_SWIPE_HINT_KEY);

        if (seen === "true") return;

        await AsyncStorage.setItem(SAVED_NOTES_SWIPE_HINT_KEY, "true");

        requestAnimationFrame(() => {
          if (!isActive) return;

          setShowSwipeHint(true);

          setTimeout(() => {
            if (isActive) setShowSwipeHint(false);
          }, 4000);
        });
      } catch (e) {}
    };

    run();

    return () => {
      isActive = false;
    };
  }, [isLoadingOfflineNotes, errorOfflineNotes, offlineNotes.length]);

  const handleViewNote = async (
    noteId: string,
    title: string,
    { onProgress, signal }: NoteViewContext,
  ) => {
    try {
      // Newer saved notes open at once and are decrypted page by page.
      if (canStreamOfflineNote(noteId)) {
        onProgress(1);
        router.push({
          pathname: "/pdf-viewer",
          params: { title, noteId, isOffline: "true", offlineStream: "true" },
        });
        return;
      }

      // Older ones are decrypted in full first (with progress and cancel).
      const tempPdfUri = await prepareOfflineNoteForViewing(noteId, {
        onProgress,
        signal,
      });

      // Cancelled just as it finished: stay on the list.
      if (signal.aborted) {
        void deleteTempOfflinePdf(noteId);
        return;
      }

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
      if (isOfflineNoteCancelled(error)) return;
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
        ) : visibleNotes.length > 0 ? (
          <View className="px-6 mt-6 gap-4">
            {showSwipeHint && (
              <View className="flex-row items-center gap-2 rounded-2xl bg-light-background border border-black/10 px-3.5 py-3">
                <Ionicons
                  name="arrow-forward-circle-outline"
                  size={18}
                  color="#000"
                />
                <P className="flex-1 text-xs font-saansRegular text-black/60">
                  Tip: swipe a saved note to the right to delete it.
                </P>
              </View>
            )}

            {visibleNotes.map((offlineNote, index) => {
              const note = offlineNote.note;

              if (!note) return null;

              return (
                <NoteCard
                  key={offlineNote._id}
                  title={note.title}
                  onView={(context) =>
                    handleViewNote(note._id, note.title, context)
                  }
                  onDelete={() => handleDeleteNote(note._id, note.title)}
                  isDeleting={deletingNoteId === note._id}
                  hintSwipe={showSwipeHint && index === 0}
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
