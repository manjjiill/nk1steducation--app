import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getNotePdfUrl, getSubjectNotes, trackNoteView } from "./note.api";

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

export function useSubjectNotes(subjectId?: string) {
  return useQuery({
    queryKey: ["notes", "subject", subjectId],

    queryFn: () => getSubjectNotes(subjectId!),

    enabled: !!subjectId,

    staleTime: 1000 * 60 * 5,

    retry: false,
    refetchOnWindowFocus: false,
  });
}
