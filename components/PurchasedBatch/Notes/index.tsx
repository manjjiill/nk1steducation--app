import React, { useCallback, useMemo, useState } from "react";

import { ActivityIndicator, ScrollView, View } from "react-native";

import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import NoResults from "../../ui/NoResults";
import { PageBanner } from "../../ui/PageBanner";

import CategoryExplorer from "../../Category/CategoryExplorer";

import NoteCard from "./Card";
import NotesAllView from "./NotesAllView";

import { useBatchContent } from "../../../lib/api/batch/batch.hook";

import type { Category } from "../../../lib/api/category/category.type";
import type { Note } from "../../../lib/api/note/note.type";

import type { NotesSubjectSection } from "./NotesAccordion";

const Notes = () => {
  const router = useRouter();

  const { slug } = useLocalSearchParams();

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const { batchContent, isLoadingBatchContent, errorBatchContent } =
    useBatchContent(batchSlug, "notes");

  /**
   * Used by existing NotesAllView
   * bottom sheet.
   */
  const [selectedSubject, setSelectedSubject] =
    useState<NotesSubjectSection | null>(null);

  useFocusEffect(
    useCallback(() => {
      return () => {
        setSelectedSubject(null);
      };
    }, []),
  );

  /**
   * ==========================================
   * CATEGORY TREE
   * ==========================================
   *
   * IMPORTANT:
   *
   * Preserve:
   * - parent
   * - depth
   * - sortOrder
   *
   * Do NOT convert these into only:
   *
   * { id, title, notes }
   *
   * otherwise hierarchy is lost.
   */
  const noteCategories = useMemo<Category[]>(() => {
    return (
      batchContent?.notes?.map((subject) => ({
        _id: String(subject._id),

        name: subject.name,

        normalizedName: subject.normalizedName,

        parent: subject.parent ? String(subject.parent) : null,

        depth: subject.depth ?? 0,

        sortOrder: subject.sortOrder ?? 0,

        course: subject.course ? String(subject.course) : null,

        batch: subject.batch ? String(subject.batch) : null,

        createdAt: subject.createdAt,

        updatedAt: subject.updatedAt,
      })) ?? []
    );
  }, [batchContent?.notes]);

  /**
   * ==========================================
   * ALL NOTES
   * ==========================================
   *
   * CategoryExplorer will group these
   * back into their subjects using note.subject.
   */
  const notes = useMemo<Note[]>(() => {
    return batchContent?.notes?.flatMap((subject) => subject.notes ?? []) ?? [];
  }, [batchContent?.notes]);

  const hasNotes = notes.length > 0;

  /**
   * Existing tracked PDF behavior.
   *
   * NoteCard:
   * - gets signed PDF URL
   * - tracks view
   * - handles offline download
   *
   * We only navigate here.
   */
  const openPdf = (note: Note, pdfUrl: string) => {
    router.push({
      pathname: "/pdf-viewer",

      params: {
        title: note.title,
        pdfUrl,
      },
    });
  };

  /**
   * Resolve category ID from Note.
   *
   * Supports:
   *
   * subject: "123"
   *
   * AND
   *
   * subject: {
   *   _id: "123",
   *   name: "Science"
   * }
   */
  const getNoteCategoryId = (note: Note) => {
    if (!note.subject) {
      return null;
    }

    if (typeof note.subject === "string") {
      return note.subject;
    }

    return note.subject._id;
  };

  return (
    <View className="flex-1 bg-white">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 120,
        }}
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
          <View className="items-center justify-center py-20">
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
          <View className="px-5 pt-8">
            <CategoryExplorer<Note>
              categories={noteCategories}
              content={{
                items: notes,

                singularLabel: "Note",

                pluralLabel: "Notes",

                previewLimit: 3,

                viewAllLabel: "View all notes",

                getItemKey: (note) => note._id,

                getCategoryId: getNoteCategoryId,

                renderItem: (note) => <NoteCard note={note} onView={openPdf} />,

                onViewAll: (category, categoryNotes) => {
                  setSelectedSubject({
                    id: category._id,

                    title: category.name,

                    notes: categoryNotes,
                  });
                },
              }}
            />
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

      {/* Existing View All Notes bottom sheet */}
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
