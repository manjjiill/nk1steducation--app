import { apiFetch } from "../client";
import { Note } from "../batch/batch.type";
import type {
  OfflineNote,
  OfflineNoteDownloadDataResponse,
  OfflineNoteResponse,
  OfflineNotesResponse,
  OfflineNoteStatusResponse,
} from "./offlineNote.type";

export async function getMyOfflineNotes(): Promise<OfflineNote[]> {
  try {
    const response = await apiFetch<OfflineNotesResponse>("/v2/offline-notes", {
      method: "GET",
    });

    if (response.status !== "success") {
      return [];
    }

    return response.data?.offlineNotes ?? [];
  } catch (error) {
    console.log("GET MY OFFLINE NOTES ERROR:", error);
    return [];
  }
}

export async function saveNoteForOffline(
  noteId: string,
): Promise<OfflineNote | null> {
  try {
    if (!noteId) return null;

    const response = await apiFetch<OfflineNoteResponse>(
      `/v2/offline-notes/${encodeURIComponent(noteId)}`,
      {
        method: "POST",
      },
    );

    if (response.status !== "success") {
      return null;
    }

    return response.data?.offlineNote ?? null;
  } catch (error) {
    console.log("SAVE NOTE FOR OFFLINE ERROR:", error);
    throw error;
  }
}

export async function removeOfflineNote(noteId: string): Promise<boolean> {
  try {
    if (!noteId) return false;

    const response = await apiFetch<{ status: "success" | "fail"; data: null }>(
      `/v2/offline-notes/${encodeURIComponent(noteId)}`,
      {
        method: "DELETE",
      },
    );

    return response.status === "success";
  } catch (error) {
    console.log("REMOVE OFFLINE NOTE ERROR:", error);
    throw error;
  }
}

export async function checkOfflineNoteStatus(noteId: string): Promise<boolean> {
  try {
    if (!noteId) return false;

    const response = await apiFetch<OfflineNoteStatusResponse>(
      `/v2/offline-notes/${encodeURIComponent(noteId)}/status`,
      {
        method: "GET",
      },
    );

    if (response.status !== "success") {
      return false;
    }

    return Boolean(response.data?.isSaved);
  } catch (error) {
    console.log("CHECK OFFLINE NOTE STATUS ERROR:", error);
    return false;
  }
}

export async function getOfflineNoteDownloadData(
  noteId: string,
): Promise<Note | null> {
  try {
    if (!noteId) return null;

    const response = await apiFetch<OfflineNoteDownloadDataResponse>(
      `/v2/offline-notes/${encodeURIComponent(noteId)}/download-data`,
      {
        method: "GET",
      },
    );

    if (response.status !== "success") {
      return null;
    }

    return response.data?.note ?? null;
  } catch (error) {
    console.log("GET OFFLINE NOTE DOWNLOAD DATA ERROR:", error);
    throw error;
  }
}
