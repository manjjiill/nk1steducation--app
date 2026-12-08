import React from "react";
import Accordion from "../../ui/Accordion";
import NoteCard from "./Card";

import { Pressable, Text, View } from "react-native";

import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import type { Note } from "../../../lib/api/note/note.type";

export type NotesSubjectSection = {
  id: string;
  title: string;
  notes: Note[];
};

type Props = {
  item: NotesSubjectSection;

  onOpenSheet: (item: NotesSubjectSection) => void;

  isOpen: boolean;

  onToggle: () => void;
};

const NotesAccordion: React.FC<Props> = ({
  item,
  isOpen,
  onToggle,
  onOpenSheet,
}) => {
  const router = useRouter();

  const notes = Array.isArray(item.notes) ? item.notes : [];

  const visibleNotes = notes.slice(0, 3);

  const hasMoreNotes = notes.length > 3;

  const openPdf = (
    note: Note,
    fetchedPdfUrl: string,
    isOffline = false,
    offlineStream = false,
  ) => {
    router.push({
      pathname: "/pdf-viewer",

      params: {
        title: note.title,
        noteId: note._id,
        pdfUrl: fetchedPdfUrl,
        // A saved copy opened from the phone; the viewer removes it after.
        ...(isOffline ? { isOffline: "true" } : {}),
        ...(offlineStream ? { offlineStream: "true" } : {}),
      },
    });
  };

  return (
    <Accordion
      isOpen={isOpen}
      onToggle={onToggle}
      header={
        <View>
          <Text className="text-2xl font-editorialRegular tracking-tight text-light-primary">
            {item.title}
          </Text>

          <Text className="mt-1 text-base font-saansMedium tracking-tight text-gray-700 capitalize">
            {notes.length} {notes.length === 1 ? "note" : "notes"}
          </Text>
        </View>
      }
    >
      <View className="gap-y-3">
        {visibleNotes.map((note) => (
          <NoteCard key={note._id} note={note} onView={openPdf} />
        ))}

        {hasMoreNotes ? (
          <Pressable
            onPress={() => onOpenSheet(item)}
            className="mt-[1.5rem] flex-row items-center justify-center gap-x-3.5 rounded-lg border-[1.35px] border-light-accent bg-transparent px-4 py-3.5"
          >
            <Text className="text-sm font-saansSemiBold uppercase tracking-tighter text-light-accent">
              View all notes
            </Text>

            <MaterialIcons name="arrow-forward" size={18} color="#f64ad2" />
          </Pressable>
        ) : null}
      </View>
    </Accordion>
  );
};

export default NotesAccordion;
