import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiFetch } from "../client";
import type {
  OfflineNote,
  OfflineNoteResponse,
  OfflineNotesResponse,
  OfflineNoteStatusResponse,
} from "./offlineNote.type";
import { Note } from "../note/note.type";

const OFFLINE_NOTES_CACHE_KEY = "@offline_notes_metadata_cache";

export async function getMyOfflineNotes(): Promise<OfflineNote[]> {
  try {
    const response = await apiFetch<OfflineNotesResponse>("/v2/offline-notes", {
      method: "GET",
    });

    if (response.status === "success" && response.data?.offlineNotes) {
      await AsyncStorage.setItem(
        OFFLINE_NOTES_CACHE_KEY,
        JSON.stringify(response.data.offlineNotes),
      );
      return response.data.offlineNotes;
    }

    return [];
  } catch (error) {
    // ✅ FALLBACK: If network fails (offline), pull from the local cache
    try {
      const cachedData = await AsyncStorage.getItem(OFFLINE_NOTES_CACHE_KEY);
      if (cachedData) {
        return JSON.parse(cachedData) as OfflineNote[];
      }
    } catch (cacheError) {
      console.error("Cache read failed", cacheError);
    }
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
    return false;
  }
}

export async function getOfflineNoteDownloadData(noteId: string) {
  const res = await apiFetch<{
    status: string;

    data: {
      note: Note;
      downloadUrl: string;
      expiresIn: number;
    };
  }>(`/v2/offline-notes/${encodeURIComponent(noteId)}/download-data`);

  return {
    ...res.data.note,
    pdfUrl: res.data.downloadUrl,
  };
}
