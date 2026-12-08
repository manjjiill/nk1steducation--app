import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiFetch } from "../client";
import type {
  OfflineNote,
  OfflineNoteResponse,
  OfflineNotesResponse,
  OfflineNoteStatusResponse,
} from "./offlineNote.type";
import { Note } from "../note/note.type";
import { getOfflineEncryptedNoteUri } from "../../offline/secureOfflineNote";

const OFFLINE_NOTES_CACHE_KEY = "@offline_notes_metadata_cache";

/*
 * A copy of the saved notes list on the phone, for opening Saved Notes
 * offline. It is updated when the list loads and whenever a note is saved
 * or removed, so a note saved just before going offline is listed.
 */
async function readCachedOfflineNotes(): Promise<OfflineNote[]> {
  try {
    const cached = await AsyncStorage.getItem(OFFLINE_NOTES_CACHE_KEY);
    const parsed = cached ? JSON.parse(cached) : [];
    return Array.isArray(parsed) ? (parsed as OfflineNote[]) : [];
  } catch {
    return [];
  }
}

async function writeCachedOfflineNotes(notes: OfflineNote[]) {
  try {
    await AsyncStorage.setItem(OFFLINE_NOTES_CACHE_KEY, JSON.stringify(notes));
  } catch {
    // Only the offline list is affected.
  }
}

function cachedNoteId(entry: OfflineNote) {
  const note = entry.note as unknown;
  return typeof note === "string" ? note : entry.note?._id;
}

/** After saving a note offline: list it in the phone's copy. */
export async function rememberOfflineNote(
  note: { _id: string; title?: string },
  entry?: OfflineNote | null,
) {
  const now = new Date().toISOString();
  const record: OfflineNote = {
    _id: entry?._id ?? `local-${note._id}`,
    user: entry?.user ?? "",
    // The server's copy may only hold the note id; keep the full note.
    note: (entry?.note && typeof entry.note === "object"
      ? { ...note, ...entry.note }
      : note) as OfflineNote["note"],
    savedAt: entry?.savedAt ?? now,
    createdAt: entry?.createdAt ?? now,
    updatedAt: entry?.updatedAt ?? now,
  };
  const others = (await readCachedOfflineNotes()).filter(
    (item) => cachedNoteId(item) !== note._id,
  );
  await writeCachedOfflineNotes([record, ...others]);
}

/** After removing a saved note: drop it from the phone's copy. */
export async function forgetOfflineNote(noteId: string) {
  const notes = await readCachedOfflineNotes();
  await writeCachedOfflineNotes(
    notes.filter((item) => cachedNoteId(item) !== noteId),
  );
}

export async function getMyOfflineNotes(): Promise<OfflineNote[]> {
  try {
    const response = await apiFetch<OfflineNotesResponse>("/v2/offline-notes", {
      method: "GET",
    });

    if (response.status === "success" && response.data?.offlineNotes) {
      await writeCachedOfflineNotes(response.data.offlineNotes);
      return response.data.offlineNotes;
    }

    return [];
  } catch {
    // Offline: the phone's copy, limited to notes whose file is on the phone.
    const cached = await readCachedOfflineNotes();
    const available = await Promise.all(
      cached.map(async (entry) => {
        const noteId = cachedNoteId(entry);
        if (!noteId || typeof entry.note !== "object") return null;
        const uri = await getOfflineEncryptedNoteUri(noteId).catch(() => null);
        return uri ? entry : null;
      }),
    );
    return available.filter((entry): entry is OfflineNote => entry !== null);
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

    if (response.status === "success") await forgetOfflineNote(noteId);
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
