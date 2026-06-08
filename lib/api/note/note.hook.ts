import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getNotePdfUrl, trackNoteView } from "./note.api";

export function useTrackNoteView() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ noteId }: { noteId: string }) => trackNoteView(noteId),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ["noteViews", variables.noteId],
      });
    },
  });
}

export function useNotePdfUrl() {
  return useMutation({
    mutationFn: ({ noteId }: { noteId: string }) => getNotePdfUrl(noteId),
  });
}
