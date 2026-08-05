import React, { useCallback, useMemo, useState } from "react";
import NoResults from "../../ui/NoResults";
import NotesAllView from "./NotesAllView";
import NotesAccordion, { NotesSubjectSection } from "./NotesAccordion";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { PageBanner } from "../../ui/PageBanner";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useBatchContent } from "../../../lib/api/batch/batch.hook";

const Notes = () => {
  const { slug } = useLocalSearchParams();

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const { batchContent, isLoadingBatchContent, errorBatchContent } =
    useBatchContent(batchSlug, "notes");

  const [selectedSubject, setSelectedSubject] =
    useState<NotesSubjectSection | null>(null);

  const [openAccordionId, setOpenAccordionId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      return () => {
        setOpenAccordionId(null);
        setSelectedSubject(null);
      };
    }, []),
  );

  const notesData: NotesSubjectSection[] = useMemo(() => {
    return (
      batchContent?.notes?.map((subject) => ({
        id: subject._id,
        title: subject.name,
        notes: subject.notes ?? [],
      })) ?? []
    );
  }, [batchContent?.notes]);

  const hasNotes = notesData.some((subject) => subject.notes.length > 0);

  return (
    <View className="bg-white flex-1">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <PageBanner
          title="Notes"
          subtitle="Access study materials, PDFs, and revision notes"
          backHref={{
            pathname: "/batches/details/[slug]",
            params: {
              slug: batchSlug,
            },
          }}
        />

        {isLoadingBatchContent ? (
          <View className="py-20 items-center justify-center">
            <ActivityIndicator />
          </View>
        ) : errorBatchContent ? (
          <View className="pt-[5rem]">
            <NoResults
              icon={require("../../../assets/icons/3d/notes.webp")}
              title="Could not load notes"
              description="Something went wrong while loading notes."
            />
          </View>
        ) : hasNotes ? (
          <View className="px-5 pt-8 gap-y-4">
            {notesData.map((item) => (
              <NotesAccordion
                key={item.id}
                item={item}
                isOpen={openAccordionId === item.id}
                onToggle={() =>
                  setOpenAccordionId((current) =>
                    current === item.id ? null : item.id,
                  )
                }
                onOpenSheet={setSelectedSubject}
              />
            ))}
          </View>
        ) : (
          <View className="pt-[5rem]">
            <NoResults
              icon={require("../../../assets/icons/3d/notes.webp")}
              title="No results found"
              description="This batch doesn't have any notes."
              backButton
              backHref={{
                pathname: "/batches/details/[slug]",
                params: {
                  slug: batchSlug,
                },
              }}
            />
          </View>
        )}
      </ScrollView>

      <NotesAllView
        visible={!!selectedSubject}
        onClose={() => setSelectedSubject(null)}
        title={selectedSubject?.title ?? ""}
        icon="description"
        items={selectedSubject?.notes ?? null}
      />
    </View>
  );
};

export default Notes;
