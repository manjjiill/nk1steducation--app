import React from "react";
import Accordion from "../../ui/Accordion";
import NoteCard from "./Card";
import { Pressable, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Note } from "../../../lib/api/batch/batch.type";
import { useRouter } from "expo-router";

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

  const visibleNotes = item.notes.slice(0, 3);
  const hasMoreNotes = item.notes.length > 3;

  const openPdf = (note: Note, fetchedPdfUrl: string) => {
    router.push({
      pathname: "/pdf-viewer",
      params: {
        title: note.title,
        pdfUrl: fetchedPdfUrl,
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
            {item.notes.length} notes
          </Text>
        </View>
      }
    >
      <View className="gap-y-3">
        {visibleNotes.map((note) => (
          <NoteCard key={note._id} note={note} onView={openPdf} />
        ))}

        {hasMoreNotes && (
          <Pressable
            onPress={() => onOpenSheet(item)}
            className="mt-[1.5rem] flex-row items-center justify-center gap-x-3.5 rounded-lg bg-transparent border-[1.35px] border-light-accent px-4 py-3.5"
          >
            <Text className="text-sm text-light-accent font-saansSemiBold uppercase tracking-tighter">
              View all notes
            </Text>

            <MaterialIcons name="arrow-forward" size={18} color="#f64ad2" />
          </Pressable>
        )}
      </View>
    </Accordion>
  );
};

export default NotesAccordion;
