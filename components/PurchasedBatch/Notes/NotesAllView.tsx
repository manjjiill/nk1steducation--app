import React from "react";

import BottomSheet from "../../ui/BottomSheet";
import NoteCard from "./Card";

import { ScrollView, Text, View } from "react-native";

import { MaterialIcons } from "@expo/vector-icons";

import { useRouter } from "expo-router";

import type { Note } from "../../../lib/api/note/note.type";

type Props = {
  visible: boolean;

  onClose: () => void;

  title: string;

  items: Note[] | null;

  icon?: keyof typeof MaterialIcons.glyphMap;
};

const NotesAllView: React.FC<Props> = ({ visible, onClose, title, items }) => {
  const router = useRouter();

  if (!items?.length) {
    return null;
  }

  const openPdf = (note: Note, pdfUrl: string) => {
    onClose();

    router.push({
      pathname: "/pdf-viewer",

      params: {
        title: note.title,
        pdfUrl,
      },
    });
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} heightPercent={75}>
      <View className="px-6 pt-4">
        <Text className="text-4xl font-editorialRegular tracking-tight text-light-primary">
          {title}
        </Text>

        <Text className="mt-2 text-base font-saansMedium text-gray-500">
          {items.length} {items.length === 1 ? "note" : "notes"} available
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 24,
          paddingBottom: 40,
          rowGap: 12,
        }}
        showsVerticalScrollIndicator={false}
      >
        {items.map((note) => (
          <NoteCard key={note._id} note={note} onView={openPdf} />
        ))}
      </ScrollView>
    </BottomSheet>
  );
};

export default NotesAllView;
