import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  checkOfflineNoteStatus,
  getMyOfflineNotes,
  getOfflineNoteDownloadData,
  removeOfflineNote,
  saveNoteForOffline,
} from "./offlineNote.api";
import { deleteOfflineNoteSecurely } from "../../offline/secureOfflineNote";
import type { OfflineNote } from "./offlineNote.type";

/** Take a removed note off the Saved Notes list at once, before the refetch. */
function dropFromSavedList(
  queryClient: ReturnType<typeof useQueryClient>,
  noteId: string,
) {
  queryClient.setQueryData<OfflineNote[]>(["offline-notes", "me"], (list) =>
    list?.filter((entry) => {
      const id =
        typeof (entry.note as unknown) === "string"
          ? (entry.note as unknown as string)
          : entry.note?._id;
      return id !== noteId;
    }),
  );
}

async function removeOfflineNoteAndLocalFile(noteId: string) {
  const removed = await removeOfflineNote(noteId);

  if (!removed) {
    throw new Error("The offline note could not be removed");
  }

  await deleteOfflineNoteSecurely(noteId);
  return true;
}

export function useMyOfflineNotes(enabled = true) {
  const offlineNotesQuery = useQuery({
    queryKey: ["offline-notes", "me"],
    queryFn: getMyOfflineNotes,
    enabled,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    retry: false,
    refetchOnWindowFocus: false,
    networkMode: "offlineFirst", // <-- Forces execution without internet
  });

  return {
    offlineNotes: offlineNotesQuery.data ?? [],
    isLoadingOfflineNotes: offlineNotesQuery.isLoading,
    isFetchingOfflineNotes: offlineNotesQuery.isFetching,
    errorOfflineNotes: offlineNotesQuery.error,
    refetchOfflineNotes: offlineNotesQuery.refetch,
  };
}

export function useOfflineNoteStatus(noteId?: string) {
  const offlineNoteStatusQuery = useQuery({
    queryKey: ["offline-notes", noteId, "status"],
    queryFn: () => checkOfflineNoteStatus(noteId as string),
    enabled: Boolean(noteId),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    isSavedOffline: Boolean(offlineNoteStatusQuery.data),
    isLoadingOfflineNoteStatus: offlineNoteStatusQuery.isLoading,
    isFetchingOfflineNoteStatus: offlineNoteStatusQuery.isFetching,
    errorOfflineNoteStatus: offlineNoteStatusQuery.error,
    refetchOfflineNoteStatus: offlineNoteStatusQuery.refetch,
  };
}

export function useOfflineNoteDownloadData() {
  const mutation = useMutation({
    mutationFn: getOfflineNoteDownloadData,
  });

  return {
    getDownloadData: mutation.mutateAsync,
    isGettingDownloadData: mutation.isPending,
    errorGettingDownloadData: mutation.error,
  };
}

export function useSaveNoteForOffline() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: saveNoteForOffline,
    onSuccess: (_, noteId) => {
      queryClient.invalidateQueries({
        queryKey: ["offline-notes", "me"],
      });

      queryClient.setQueryData(["offline-notes", noteId, "status"], true);
    },
  });

  return {
    saveOffline: mutation.mutateAsync,
    isSavingOffline: mutation.isPending,
    errorSavingOffline: mutation.error,
  };
}

export function useRemoveOfflineNote() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: removeOfflineNoteAndLocalFile,
    onSuccess: (_, noteId) => {
      dropFromSavedList(queryClient, noteId);
      queryClient.invalidateQueries({
        queryKey: ["offline-notes", "me"],
      });

      queryClient.setQueryData(["offline-notes", noteId, "status"], false);
    },
  });

  return {
    removeOffline: mutation.mutateAsync,
    isRemovingOffline: mutation.isPending,
    errorRemovingOffline: mutation.error,
  };
}

export function useToggleOfflineNote(noteId?: string) {
  const queryClient = useQueryClient();

  const { isSavedOffline, isLoadingOfflineNoteStatus } =
    useOfflineNoteStatus(noteId);

  const saveMutation = useMutation({
    mutationFn: saveNoteForOffline,
    onSuccess: (_, savedNoteId) => {
      queryClient.invalidateQueries({
        queryKey: ["offline-notes", "me"],
      });

      queryClient.setQueryData(["offline-notes", savedNoteId, "status"], true);
    },
  });

  const removeMutation = useMutation({
    mutationFn: removeOfflineNoteAndLocalFile,
    onSuccess: (_, removedNoteId) => {
      dropFromSavedList(queryClient, removedNoteId);
      queryClient.invalidateQueries({
        queryKey: ["offline-notes", "me"],
      });

      queryClient.setQueryData(
        ["offline-notes", removedNoteId, "status"],
        false,
      );
    },
  });

  const toggleOffline = async () => {
    if (!noteId) return;

    if (isSavedOffline) {
      await removeMutation.mutateAsync(noteId);
      return;
    }

    await saveMutation.mutateAsync(noteId);
  };

  return {
    isSavedOffline,
    isLoadingOfflineNoteStatus,

    toggleOffline,
    isTogglingOffline: saveMutation.isPending || removeMutation.isPending,
    errorTogglingOffline: saveMutation.error || removeMutation.error,

    saveOffline: saveMutation.mutateAsync,
    removeOffline: removeMutation.mutateAsync,
  };
}
