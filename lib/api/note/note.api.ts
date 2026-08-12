import { apiFetch } from "../client";
import type {
  Note,
  NotePdfUrlResponse,
  NotesResponse,
  TrackNoteViewResponse,
} from "./note.type";

// Track note view
export async function trackNoteView(noteId: string) {
  if (!noteId) {
    throw new Error("Missing noteId");
  }

  const response = await apiFetch<TrackNoteViewResponse>(
    `/notes/${noteId}/views`,
    {
      method: "POST",
      auth: true,
    },
  );

  if (response.status !== "success" || !response.data) {
    throw new Error("Failed to track note view"); // <-- Fixed
  }

  return response.data.noteView;
}

// Get signed/private note PDF URL
export async function getNotePdfUrl(noteId: string): Promise<string> {
  if (!noteId) {
    throw new Error("Missing noteId");
  }

  const response = await apiFetch<NotePdfUrlResponse>(
    `/v1/notes/file/${noteId}`,
    {
      method: "GET",
      auth: true,
    },
  );

  if (response.status !== "success" || !response.data) {
    throw new Error("Failed to fetch note PDF URL"); // <-- Fixed
  }

  return response.data.pdfUrl;
}

export async function getSubjectNotes(subjectId: string): Promise<Note[]> {
  try {
    const response = await apiFetch<NotesResponse>(
      `/v1/notes?subject=${subjectId}`,
      {
        method: "GET",
        optionalAuth: true,
      },
    );

    if (response.status !== "success") {
      return [];
    }

    return response.data?.notes ?? [];
  } catch {
    return [];
  }
}
