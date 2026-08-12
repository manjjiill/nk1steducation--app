import NoResults from "../../../components/ui/NoResults";
import ContentCard from "../../../components/Cards/Content";
import CategoryExplorer from "../../../components/Category/CategoryExplorer";

import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { ScrollView } from "react-native-gesture-handler";

import { useLocalSearchParams, useRouter } from "expo-router";

import { MaterialIcons } from "@expo/vector-icons";

import { useState } from "react";

import { PageBanner } from "../../../components/ui/PageBanner";
import { P } from "../../../components/ui/Typography";
import { BatchCard } from "../../../components/Cards/Batch";
import { RichText } from "../../../components/ui/RichText";

import { useCourseDetail } from "../../../lib/api/course/course.hook";
import { useSubjectById } from "@/lib/api/subject/subject.hook";

import type { Category } from "../../../lib/api/category/category.type";
import NotesAccordion, { NotesSubjectSection } from "@/components/PurchasedBatch/Notes/NotesAccordion";
import NotesAllView from "@/components/PurchasedBatch/Notes/NotesAllView";

export default function CourseDetails() {
  const router = useRouter();

  const [tab, setTab] = useState<"subjects" | "batches">("batches");

  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(
    null,
  );

  /**
   * Controls accordion for the currently
   * selected course subject.
   */
  const [isNotesOpen, setIsNotesOpen] = useState(true);

  /**
   * Used by existing NotesAllView
   * for "View all notes".
   */
  const [selectedNotesSection, setSelectedNotesSection] =
    useState<NotesSubjectSection | null>(null);

  const { slug } = useLocalSearchParams<{
    slug: string;
  }>();

  const { course, isLoadingCourse } = useCourseDetail(slug);

  const { data: selectedSubject, isLoading: isLoadingSubject } = useSubjectById(
    selectedSubjectId ?? undefined,
    Boolean(selectedSubjectId),
  );

  const isSubjects = tab === "subjects";

  /**
   * Open any subject/category.
   */
  const openSubject = (category: Category) => {
    setSelectedSubjectId(category._id);

    setSelectedNotesSection(null);

    setIsNotesOpen(true);
  };

  /**
   * Return to subject folders.
   */
  const closeSubject = () => {
    setSelectedSubjectId(null);

    setSelectedNotesSection(null);

    setIsNotesOpen(true);
  };

  const changeTab = (nextTab: "subjects" | "batches") => {
    setTab(nextTab);

    setSelectedSubjectId(null);

    setSelectedNotesSection(null);

    setIsNotesOpen(true);
  };

  if (isLoadingCourse) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator />

        <Text className="mt-3 font-saansMedium text-gray-500">
          Loading course...
        </Text>
      </View>
    );
  }

  if (!course) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-6">
        <NoResults
          icon={require("../../../assets/icons/3d/no-result.webp")}
          title="Course not found"
          description="The course you are looking for could not be found."
        />
      </View>
    );
  }

  const subjects = course.subjects ?? [];

  const batches = course.batches ?? [];

  /**
   * Convert single subject API response
   * into the exact same shape used
   * by batch NotesAccordion.
   */
  const selectedSubjectNotes: NotesSubjectSection | null = selectedSubject
    ? {
        id: selectedSubject._id,

        title: selectedSubject.name,

        notes: selectedSubject.notes ?? [],
      }
    : null;

  return (
    <View className="flex-1 bg-gray-50">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-10"
      >
        <PageBanner
          title={course.name}
          subtitle="Explore course batches, subjects and notes."
          backHref="/courses"
        />

        {/* TABS */}
        <View className="mx-5 mt-8 flex-row rounded-full bg-light-primary/10 p-1">
          <Pressable
            onPress={() => changeTab("subjects")}
            className={`flex-1 rounded-full py-3 ${
              isSubjects ? "bg-light-primary" : ""
            }`}
          >
            <P
              className={`text-center font-saansSemiBold uppercase text-black/70 ${
                isSubjects ? "!text-white" : ""
              }`}
            >
              Subjects
            </P>
          </Pressable>

          <Pressable
            onPress={() => changeTab("batches")}
            className={`flex-1 rounded-full py-3 ${
              !isSubjects ? "bg-light-primary" : ""
            }`}
          >
            <P
              className={`text-center font-saansSemiBold uppercase text-black/70 ${
                !isSubjects ? "!text-white" : ""
              }`}
            >
              Batches
            </P>
          </Pressable>
        </View>

        <View className="mt-10 px-5">
          {isSubjects ? (
            /**
             * ====================================
             * SELECTED COURSE SUBJECT
             * ====================================
             */
            selectedSubjectId ? (
              <View>
                {/* Back to subject folders */}
                <Pressable
                  onPress={closeSubject}
                  className="mb-6 flex-row items-center gap-x-2 self-start"
                >
                  <MaterialIcons name="arrow-back" size={20} color="#111827" />

                  <Text className="font-saansSemiBold text-sm uppercase tracking-tight text-light-primary">
                    Subjects
                  </Text>
                </Pressable>

                {isLoadingSubject ? (
                  <View className="items-center justify-center py-16">
                    <ActivityIndicator />

                    <Text className="mt-3 font-saansMedium text-gray-500">
                      Loading notes...
                    </Text>
                  </View>
                ) : selectedSubjectNotes ? (
                  selectedSubjectNotes.notes.length > 0 ? (
                    /**
                     * Same component used by
                     * batch notes.
                     */
                    <NotesAccordion
                      item={selectedSubjectNotes}
                      isOpen={isNotesOpen}
                      onToggle={() => setIsNotesOpen((current) => !current)}
                      onOpenSheet={setSelectedNotesSection}
                    />
                  ) : (
                    <View className="py-12">
                      <NoResults
                        icon={require("../../../assets/icons/3d/notes.webp")}
                        title="No notes found"
                        description="There are no notes available in this subject yet."
                      />
                    </View>
                  )
                ) : (
                  <View className="py-12">
                    <NoResults
                      icon={require("../../../assets/icons/3d/no-result.webp")}
                      title="Subject not found"
                      description="This subject could not be loaded."
                    />
                  </View>
                )}
              </View>
            ) : subjects.length > 0 ? (
              /**
               * ====================================
               * SUBJECT FOLDERS
               * ====================================
               */
              <CategoryExplorer
                categories={subjects}
                leafLabel="Subject"
                onPressLeafCategory={openSubject}
              />
            ) : (
              <View className="py-12">
                <NoResults
                  icon={require("../../../assets/icons/3d/no-result.webp")}
                  title="No subjects found"
                  description="There are no subjects available for this course yet."
                />
              </View>
            )
          ) : batches.length > 0 ? (
            /**
             * ====================================
             * BATCHES
             * ====================================
             */
            <View className="gap-y-[5rem]">
              {batches.map((batch) => (
                <BatchCard
                  key={batch._id}
                  batch={batch}
                  course={{
                    name: course.name,

                    slug: course.slug,
                  }}
                />
              ))}
            </View>
          ) : (
            <View className="py-12">
              <NoResults
                icon={require("../../../assets/icons/3d/no-result.webp")}
                title="No batches found"
                description="There are no batches available for this course yet."
              />
            </View>
          )}
        </View>

        {!selectedSubjectId && (
          <View className="mt-10 px-5 pb-[8rem]">
            <ContentCard title="Course Overview">
              <RichText
                html={course.description || "<p>No description available.</p>"}
              />
            </ContentCard>
          </View>
        )}
      </ScrollView>

      {/* SAME VIEW-ALL SHEET AS BATCH NOTES */}
      <NotesAllView
        visible={!!selectedNotesSection}
        onClose={() => setSelectedNotesSection(null)}
        title={selectedNotesSection?.title ?? ""}
        icon="description"
        items={selectedNotesSection?.notes ?? null}
      />
    </View>
  );
}
