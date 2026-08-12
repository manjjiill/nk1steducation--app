import React from "react";
import { ActivityIndicator, Text, View } from "react-native";

import NoResults from "../ui/NoResults";

import TrackedNoteCard from "../PurchasedBatch/Notes/Card";

import type { RecordedClass } from "../../lib/api/batch/batch.type";
import { Note } from "@/lib/api/note/note.type";

type Props = {
  notes?: Note[];

  recordedClasses?: RecordedClass[];

  isLoading?: boolean;

  onOpenNote: (note: Note, pdfUrl: string) => void;

  renderRecordedClass?: (
    recordedClass: RecordedClass,
    index: number,
  ) => React.ReactNode;
};

const SubjectContent: React.FC<Props> = ({
  notes = [],
  recordedClasses = [],
  isLoading = false,
  onOpenNote,
  renderRecordedClass,
}) => {
  const safeNotes = Array.isArray(notes) ? notes : [];

  const safeRecordedClasses = Array.isArray(recordedClasses)
    ? recordedClasses
    : [];

  const hasContent = safeNotes.length > 0 || safeRecordedClasses.length > 0;

  if (isLoading) {
    return (
      <View className="items-center justify-center py-16">
        <ActivityIndicator />

        <Text className="mt-3 font-saansMedium text-gray-500">
          Loading content...
        </Text>
      </View>
    );
  }

  if (!hasContent) {
    return (
      <View className="py-10">
        <NoResults
          icon={require("../../assets/icons/3d/no-result.webp")}
          title="No content found"
          description="There is no content available in this subject yet."
        />
      </View>
    );
  }

  return (
    <View>
      {/* Notes */}
      {safeNotes.length > 0 ? (
        <View className="mb-10">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-[22px] font-editorialRegular tracking-tight text-light-primary">
              Notes
            </Text>

            <Text className="text-sm font-saansMedium text-gray-500">
              {safeNotes.length}
            </Text>
          </View>

          <View className="gap-y-3">
            {safeNotes.map((note) => (
              <TrackedNoteCard key={note._id} note={note} onView={onOpenNote} />
            ))}
          </View>
        </View>
      ) : null}

      {/* Batch recorded classes */}
      {safeRecordedClasses.length > 0 && renderRecordedClass ? (
        <View className="mb-10">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-[22px] font-editorialRegular tracking-tight text-light-primary">
              Recorded Videos
            </Text>

            <Text className="text-sm font-saansMedium text-gray-500">
              {safeRecordedClasses.length}
            </Text>
          </View>

          <View className="gap-y-3">
            {safeRecordedClasses.map((recordedClass, index) => (
              <React.Fragment key={recordedClass._id ?? index}>
                {renderRecordedClass(recordedClass, index)}
              </React.Fragment>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
};

export default SubjectContent;
