import { Directory, File, Paths } from "expo-file-system";
import * as FileSystem from "expo-file-system/legacy";
import * as SecureStore from "expo-secure-store";
import Aes from "react-native-aes-crypto";

/**
 * Do NOT import Note from batch.type.
 *
 * This utility does not care whether the note belongs
 * to a course or a batch.
 *
 * It only needs:
 * - note ID
 * - downloadable signed PDF URL
 */
export type OfflineDownloadNote = {
  _id: string;
  pdfUrl: string;
};

const OFFLINE_NOTES_DIR = "offline-notes";
const TEMP_NOTES_DIR = "temp-notes";
const TEMP_DOWNLOAD_DIR = "temp-downloads";

const KEY_PREFIX = "offline_note_key_";

function getOfflineDirectory() {
  return new Directory(Paths.document, OFFLINE_NOTES_DIR);
}

function getTempDirectory() {
  return new Directory(Paths.cache, TEMP_NOTES_DIR);
}

function getTempDownloadDirectory() {
  return new Directory(Paths.cache, TEMP_DOWNLOAD_DIR);
}

function getEncryptedNoteFile(noteId: string) {
  return new File(getOfflineDirectory(), `${noteId}.note`);
}

function getTempPdfFile(noteId: string) {
  return new File(getTempDirectory(), `${noteId}.pdf`);
}

function getTempDownloadFile(noteId: string) {
  return new File(getTempDownloadDirectory(), `${noteId}-download.pdf`);
}

async function ensureDirectories() {
  const offlineDir = getOfflineDirectory();

  const tempDir = getTempDirectory();

  const tempDownloadDir = getTempDownloadDirectory();

  if (!offlineDir.exists) {
    offlineDir.create({
      intermediates: true,
      idempotent: true,
    });
  }

  if (!tempDir.exists) {
    tempDir.create({
      intermediates: true,
      idempotent: true,
    });
  }

  if (!tempDownloadDir.exists) {
    tempDownloadDir.create({
      intermediates: true,
      idempotent: true,
    });
  }
}

async function getOrCreateNoteKey(noteId: string) {
  const keyName = `${KEY_PREFIX}${noteId}`;

  const existingKey = await SecureStore.getItemAsync(keyName);

  if (existingKey) {
    return existingKey;
  }

  const newKey = await Aes.randomKey(32);

  await SecureStore.setItemAsync(keyName, newKey, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });

  return newKey;
}

async function deleteNoteKey(noteId: string) {
  await SecureStore.deleteItemAsync(`${KEY_PREFIX}${noteId}`);
}

export async function saveEncryptedOfflineNote(note: OfflineDownloadNote) {
  if (!note?._id) {
    throw new Error("Note ID not found");
  }

  if (!note?.pdfUrl) {
    throw new Error("PDF URL not found");
  }

  await ensureDirectories();

  const encryptedFile = getEncryptedNoteFile(note._id);

  /**
   * Already downloaded.
   */
  if (encryptedFile.exists) {
    return encryptedFile.uri;
  }

  const tempDownloadFile = getTempDownloadFile(note._id);

  if (tempDownloadFile.exists) {
    tempDownloadFile.delete();
  }

  console.log("DOWNLOADING SIGNED PDF:", note.pdfUrl);

  const downloadResult = await FileSystem.downloadAsync(
    note.pdfUrl,
    tempDownloadFile.uri,
  );

  console.log("PDF DOWNLOAD RESULT:", downloadResult);

  if (downloadResult.status !== 200) {
    throw new Error(`Failed to download PDF. Status: ${downloadResult.status}`);
  }

  if (!tempDownloadFile.exists) {
    throw new Error("Failed to save downloaded PDF");
  }

  const base64Pdf = await tempDownloadFile.base64();

  const key = await getOrCreateNoteKey(note._id);

  const iv = await Aes.randomKey(16);

  const encrypted = await Aes.encrypt(base64Pdf, key, iv, "aes-256-cbc");

  encryptedFile.write(
    JSON.stringify({
      iv,
      data: encrypted,
    }),
  );

  if (tempDownloadFile.exists) {
    tempDownloadFile.delete();
  }

  return encryptedFile.uri;
}

export async function getOfflineEncryptedNoteUri(noteId: string) {
  const encryptedFile = getEncryptedNoteFile(noteId);

  return encryptedFile.exists ? encryptedFile.uri : null;
}

export async function prepareOfflineNoteForViewing(noteId: string) {
  await ensureDirectories();

  const encryptedFile = getEncryptedNoteFile(noteId);

  if (!encryptedFile.exists) {
    throw new Error("Offline note not found");
  }

  const raw = await encryptedFile.text();

  const payload = JSON.parse(raw) as {
    iv: string;
    data: string;
  };

  const key = await SecureStore.getItemAsync(`${KEY_PREFIX}${noteId}`);

  if (!key) {
    throw new Error("Offline note key not found");
  }

  const decryptedBase64 = await Aes.decrypt(
    payload.data,
    key,
    payload.iv,
    "aes-256-cbc",
  );

  const tempPdfFile = getTempPdfFile(noteId);

  if (tempPdfFile.exists) {
    tempPdfFile.delete();
  }

  tempPdfFile.write(decryptedBase64, {
    encoding: "base64",
  });

  return tempPdfFile.uri;
}

export async function deleteOfflineNoteSecurely(noteId: string) {
  const encryptedFile = getEncryptedNoteFile(noteId);

  const tempPdfFile = getTempPdfFile(noteId);

  const tempDownloadFile = getTempDownloadFile(noteId);

  if (encryptedFile.exists) {
    encryptedFile.delete();
  }

  if (tempPdfFile.exists) {
    tempPdfFile.delete();
  }

  if (tempDownloadFile.exists) {
    tempDownloadFile.delete();
  }

  await deleteNoteKey(noteId);
}

export async function deleteTempOfflinePdf(noteId: string) {
  const tempPdfFile = getTempPdfFile(noteId);

  if (tempPdfFile.exists) {
    tempPdfFile.delete();
  }
}
