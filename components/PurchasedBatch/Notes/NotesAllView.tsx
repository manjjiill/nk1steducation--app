import React from "react";
import BottomSheet from "../../ui/BottomSheet";
import { ScrollView, Text, View, Pressable } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import NoteCard from "./Card";
import { Note } from "../../../lib/api/batch/batch.type";
import { useRouter } from "expo-router";

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  items: Note[] | null;
  icon?: keyof typeof MaterialIcons.glyphMap;
};

const NotesAllView: React.FC<Props> = ({
  visible,
  onClose,
  title,
  items,
  icon = "description",
}) => {
  const router = useRouter();

  if (!items?.length) return null;

  const openPdf = (note: Note) => {
    onClose();

    router.push({
      pathname: "/pdf-viewer",
      params: {
        title: note.title,
        pdfUrl: note.pdfUrl,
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
          {items.length} items available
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
          <NoteCard
            key={note._id}
            note={note}
            onSaveOffline={(note) => console.log("save offline", note)}
            onView={openPdf}
          />
        ))}
      </ScrollView>
    </BottomSheet>
  );
};

export default NotesAllView;
