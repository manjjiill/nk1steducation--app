import React, { useCallback, useMemo, useState } from "react";

import { ActivityIndicator, BackHandler, Platform, View } from "react-native";

import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@/lib/api/auth/auth.hook";
import ResumeLastPage from "@/components/Batch/ResumeLastPage";

import NoResults from "../../ui/NoResults";
import { PageBanner } from "../../ui/PageBanner";

import CategoryExplorer from "../../Category/CategoryExplorer";

import NoteCard from "./Card";
import NotesAllView from "./NotesAllView";

import { useBatchContent } from "../../../lib/api/batch/batch.hook";

import type { Category } from "../../../lib/api/category/category.type";
import type { Note } from "../../../lib/api/note/note.type";

import type { NotesSubjectSection } from "./NotesAccordion";
import { PullToRefreshFlatList } from "../../ui/PullToRefresh";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type CategorizedNote = Note & {
  categoryId: string;
};

const Notes = () => {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { slug } = useLocalSearchParams();

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;
  const userId = useAuth().user?._id;

  const {
    batchContent,
    isLoadingBatchContent,
    isRefetchingBatchContent,
    errorBatchContent,
    refetchBatchContent,
  } = useBatchContent(batchSlug, "notes");

  /**
   * Used by existing NotesAllView
   * bottom sheet.
   */
  const [selectedSubject, setSelectedSubject] =
    useState<NotesSubjectSection | null>(null);

  const [isViewingCategory, setIsViewingCategory] = useState(false);

  const [downloadingNoteIds, setDownloadingNoteIds] = useState<Set<string>>(
    () => new Set(),
  );

  const isDownloadActive = downloadingNoteIds.size > 0;

  const handleDownloadStateChange = useCallback(
    (noteId: string, isDownloading: boolean) => {
      setDownloadingNoteIds((current) => {
        const next = new Set(current);

        if (isDownloading) {
          next.add(noteId);
        } else {
          next.delete(noteId);
        }

        return next;
      });
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android" || !isDownloadActive) {
        return;
      }

      const backSubscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => true,
      );

      return () => {
        backSubscription.remove();
      };
    }, [isDownloadActive]),
  );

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
   * The endpoint already groups every note under its category. Preserve that
   * category ID because older records do not always include note.subject.
   */
  const notes = useMemo<CategorizedNote[]>(() => {
    return (
      batchContent?.notes?.flatMap((subject) => {
        if (!Array.isArray(subject.notes)) {
          return [];
        }

        const categoryId = String(subject._id);

        return subject.notes
          .filter((note): note is Note => Boolean(note?._id))
          .map((note) => ({
            ...note,
            categoryId,
          }));
      }) ?? []
    );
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
  const openPdf = (
    note: Note,
    pdfUrl: string,
    isOffline = false,
    offlineStream = false,
  ) => {
    router.push({
      pathname: "/pdf-viewer",

      params: {
        title: note.title,
        noteId: note._id,
        pdfUrl,
        // A saved copy opened from the phone; the viewer removes it after.
        ...(isOffline ? { isOffline: "true" } : {}),
        ...(offlineStream ? { offlineStream: "true" } : {}),
      },
    });
  };

  const getNoteCategoryId = (note: CategorizedNote) => note.categoryId;

  return (
    <View className="flex-1 bg-white">
      <PullToRefreshFlatList
        data={["notes"]}
        keyExtractor={(item) => item}
        minimumRefreshDurationMs={1100}
        indicatorTopOffset={insets.top + 10}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 120,
          flexGrow: 1,
        }}
        onRefresh={async () => {
          await refetchBatchContent();
        }}
        renderItem={() => (
          <>
            <PageBanner
              title="Notes"
              subtitle="Access study materials, PDFs, and revision notes"
              showBack={!isViewingCategory}
              backDisabled={isDownloadActive}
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
            ) : errorBatchContent && !batchContent ? (
              <View className="pt-[5rem]">
                <NoResults
                  icon={require("../../../assets/icons/3d/notes.webp")}
                  title="Could not load notes"
                  description="Check your connection and try loading the notes again."
                  actionLabel="Try Again"
                  isActionLoading={isRefetchingBatchContent}
                  onAction={() => void refetchBatchContent()}
                />
              </View>
            ) : hasNotes ? (
              <View className="px-5 pt-8">
                {/* Hidden inside a category, where it would sit above a list. */}
                {userId && batchSlug && !isViewingCategory ? (
                  <ResumeLastPage
                    userId={userId}
                    slug={batchSlug}
                    scope="notes"
                    className="mb-6"
                  />
                ) : null}

                <CategoryExplorer<CategorizedNote>
                  resetOnLeave
                  categories={noteCategories}
                  onFocusedViewChange={setIsViewingCategory}
                  backDisabled={isDownloadActive}
                  content={{
                    items: notes,

                    singularLabel: "Note",

                    pluralLabel: "Notes",

                    previewLimit: 3,

                    viewAllLabel: "View all notes",

                    getItemKey: (note) => note._id,

                    getCategoryId: getNoteCategoryId,

                    renderItem: (note) => (
                      <NoteCard
                        note={note}
                        onView={openPdf}
                        onDownloadStateChange={handleDownloadStateChange}
                      />
                    ),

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
          </>
        )}
      />

      {/* Existing View All Notes bottom sheet */}
      <NotesAllView
        visible={!!selectedSubject}
        onClose={() => setSelectedSubject(null)}
        title={selectedSubject?.title ?? ""}
        icon="description"
        items={selectedSubject?.notes ?? null}
        isDownloadActive={isDownloadActive}
        onDownloadStateChange={handleDownloadStateChange}
      />
    </View>
  );
};

export default Notes;
