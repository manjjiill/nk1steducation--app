import { Directory, File, type FileHandle, Paths } from "expo-file-system";
import * as FileSystem from "expo-file-system/legacy";
import * as SecureStore from "expo-secure-store";
import ReactNativeBlobUtil from "react-native-blob-util";
import Aes from "react-native-aes-crypto";

/**
 * This utility intentionally accepts only the data required to download a
 * note, so it can be used by batch and course notes alike.
 */
export type OfflineDownloadNote = {
  _id: string;
  pdfUrl: string;
};

type ChunkedNoteMetadata = {
  version: 2;
  algorithm: "aes-256-cbc";
  originalSize: number;
  chunkSize: number;
  chunkCount: number;
  integrity: string;
};

const OFFLINE_NOTES_DIR = "offline-notes";
const TEMP_NOTES_DIR = "temp-notes";
const TEMP_DOWNLOAD_DIR = "temp-downloads";
const KEY_PREFIX = "offline_note_key_";

const FORMAT_MAGIC = "NKNOTE2\n";
const FORMAT_VERSION = 2;
const ALGORITHM = "aes-256-cbc" as const;
const ENCRYPTION_CHUNK_SIZE = 192 * 1024;
const IV_HEX_LENGTH = 32;
const UINT32_SIZE = 4;
const MAX_METADATA_BYTES = 4096;
const MAX_ENCRYPTED_CHUNK_CHARACTERS = 400_000;
const LEGACY_SAFE_FILE_SIZE = 12 * 1024 * 1024;
const STORAGE_SAFETY_MARGIN = 8 * 1024 * 1024;

const noteOperations = new Map<string, Promise<unknown>>();

function assertValidNoteId(noteId: string) {
  if (!noteId || !/^[A-Za-z0-9_-]+$/.test(noteId)) {
    throw new Error("Invalid offline note ID");
  }
}

function getSecureDownloadUrl(rawUrl: string) {
  let url: URL;

  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("The server returned an invalid PDF download URL");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("The server returned an unsupported PDF download URL");
  }

  const isLocalDevelopmentHost =
    url.hostname === "localhost" ||
    url.hostname === "10.0.2.2" ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(url.hostname);

  if (url.protocol === "http:" && !isLocalDevelopmentHost) {
    url.protocol = "https:";
  }

  return url.toString();
}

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

function getEncryptedStagingFile(noteId: string) {
  return new File(getOfflineDirectory(), `${noteId}.partial`);
}

function getLegacyBackupFile(noteId: string) {
  return new File(getOfflineDirectory(), `${noteId}.legacy-backup`);
}

function getTempPdfFile(noteId: string) {
  return new File(getTempDirectory(), `${noteId}.pdf`);
}

function getTempDownloadFile(noteId: string) {
  return new File(getTempDownloadDirectory(), `${noteId}-download.pdf`);
}

function getTempChunkFile(noteId: string) {
  return new File(getTempDownloadDirectory(), `${noteId}-chunk.bin`);
}

function getNoteKeyName(noteId: string) {
  return `${KEY_PREFIX}${noteId}`;
}

function toNativeFilePath(file: File) {
  const withoutScheme = file.uri.replace(/^file:\/\//, "");

  try {
    return decodeURIComponent(withoutScheme);
  } catch {
    return withoutScheme;
  }
}

function deleteFileIfPresent(file: File) {
  if (file.exists) {
    file.delete();
  }
}

function safelyDeleteFile(file: File) {
  try {
    deleteFileIfPresent(file);
  } catch (error) {
    console.warn("Unable to clean up an offline-note temporary file", error);
  }
}

function asciiToBytes(value: string) {
  const bytes = new Uint8Array(value.length);

  for (let index = 0; index < value.length; index += 1) {
    bytes[index] = value.charCodeAt(index);
  }

  return bytes;
}

function bytesToAscii(bytes: Uint8Array) {
  const characters = new Array<string>(bytes.length);

  for (let index = 0; index < bytes.length; index += 1) {
    characters[index] = String.fromCharCode(bytes[index]);
  }

  return characters.join("");
}

function uint32ToBytes(value: number) {
  if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff) {
    throw new Error("Invalid encrypted note block size");
  }

  const bytes = new Uint8Array(UINT32_SIZE);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, value, false);
  return bytes;
}

function bytesToUint32(bytes: Uint8Array) {
  if (bytes.length !== UINT32_SIZE) {
    throw new Error("The offline note is corrupted");
  }

  return new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  ).getUint32(0, false);
}

function readExactBytes(handle: FileHandle, length: number) {
  const result = new Uint8Array(length);
  let written = 0;

  while (written < length) {
    const chunk = handle.readBytes(length - written);

    if (chunk.length === 0) {
      throw new Error("The offline note is incomplete or corrupted");
    }

    result.set(chunk, written);
    written += chunk.length;
  }

  return result;
}

function constantTimeEqual(left: string, right: string) {
  let difference = left.length ^ right.length;
  const maximumLength = Math.max(left.length, right.length);

  for (let index = 0; index < maximumLength; index += 1) {
    difference |=
      (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }

  return difference === 0;
}

function yieldToUI() {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
}

async function runExclusiveNoteOperation<T>(
  noteId: string,
  operation: () => Promise<T>,
) {
  assertValidNoteId(noteId);

  const previousOperation = noteOperations.get(noteId) ?? Promise.resolve();
  const currentOperation = previousOperation
    .catch(() => undefined)
    .then(operation);

  noteOperations.set(noteId, currentOperation);

  try {
    return await currentOperation;
  } finally {
    if (noteOperations.get(noteId) === currentOperation) {
      noteOperations.delete(noteId);
    }
  }
}

function ensureDirectories() {
  const directories = [
    getOfflineDirectory(),
    getTempDirectory(),
    getTempDownloadDirectory(),
  ];

  directories.forEach((directory) => {
    if (!directory.exists) {
      directory.create({
        intermediates: true,
        idempotent: true,
      });
    }
  });
}

function recoverInterruptedMigration(noteId: string) {
  const encryptedFile = getEncryptedNoteFile(noteId);
  const backupFile = getLegacyBackupFile(noteId);

  if (!encryptedFile.exists && backupFile.exists) {
    backupFile.move(encryptedFile);
    return;
  }

  if (encryptedFile.exists && backupFile.exists) {
    safelyDeleteFile(backupFile);
  }
}

async function getOrCreateNoteKey(noteId: string) {
  const keyName = getNoteKeyName(noteId);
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
  await SecureStore.deleteItemAsync(getNoteKeyName(noteId));
}

async function createIntegrityValue(file: File, key: string) {
  const digest = await ReactNativeBlobUtil.fs.hash(
    toNativeFilePath(file),
    "sha256",
  );
  const integrityKey = await Aes.sha256(`offline-note-integrity:${key}`);
  return Aes.hmac256(digest, integrityKey);
}

function ensureEnoughStorage(requiredBytes: number) {
  const availableBytes = Paths.availableDiskSpace;

  if (
    Number.isFinite(availableBytes) &&
    availableBytes < requiredBytes + STORAGE_SAFETY_MARGIN
  ) {
    throw new Error("Not enough device storage for this offline PDF");
  }
}

function validatePdfFile(file: File) {
  const fileSize = file.size ?? 0;

  if (!file.exists || fileSize <= 0) {
    throw new Error("The downloaded PDF is empty");
  }

  const handle = file.open();

  try {
    const header = handle.readBytes(Math.min(fileSize, 1024));

    if (!bytesToAscii(header).includes("%PDF-")) {
      throw new Error("The downloaded file is not a valid PDF");
    }
  } finally {
    handle.close();
  }
}

function parseChunkedMetadata(rawMetadata: string): ChunkedNoteMetadata {
  let metadata: Partial<ChunkedNoteMetadata>;

  try {
    metadata = JSON.parse(rawMetadata) as Partial<ChunkedNoteMetadata>;
  } catch {
    throw new Error("The offline note metadata is corrupted");
  }

  const isValid =
    metadata.version === FORMAT_VERSION &&
    metadata.algorithm === ALGORITHM &&
    metadata.chunkSize === ENCRYPTION_CHUNK_SIZE &&
    Number.isSafeInteger(metadata.originalSize) &&
    Number(metadata.originalSize) > 0 &&
    Number.isSafeInteger(metadata.chunkCount) &&
    Number(metadata.chunkCount) ===
      Math.ceil(Number(metadata.originalSize) / ENCRYPTION_CHUNK_SIZE) &&
    typeof metadata.integrity === "string" &&
    metadata.integrity.length > 0;

  if (!isValid) {
    throw new Error("The offline note metadata is invalid");
  }

  return metadata as ChunkedNoteMetadata;
}

async function encryptFileInChunks(
  noteId: string,
  sourceFile: File,
  destinationFile: File,
  key: string,
  onProgress?: (fraction: number) => void,
) {
  const originalSize = sourceFile.size ?? 0;

  if (originalSize <= 0) {
    throw new Error("Cannot encrypt an empty PDF");
  }

  const estimatedEncryptedSize = Math.ceil(originalSize * 1.85);
  ensureEnoughStorage(estimatedEncryptedSize);

  const metadata: ChunkedNoteMetadata = {
    version: FORMAT_VERSION,
    algorithm: ALGORITHM,
    originalSize,
    chunkSize: ENCRYPTION_CHUNK_SIZE,
    chunkCount: Math.ceil(originalSize / ENCRYPTION_CHUNK_SIZE),
    integrity: await createIntegrityValue(sourceFile, key),
  };

  const metadataBytes = asciiToBytes(JSON.stringify(metadata));

  if (metadataBytes.length > MAX_METADATA_BYTES) {
    throw new Error("Offline note metadata is too large");
  }

  const chunkFile = getTempChunkFile(noteId);
  deleteFileIfPresent(destinationFile);
  safelyDeleteFile(chunkFile);
  destinationFile.create({ overwrite: true, intermediates: true });

  const sourceHandle = sourceFile.open();
  const destinationHandle = destinationFile.open();

  try {
    destinationHandle.writeBytes(asciiToBytes(FORMAT_MAGIC));
    destinationHandle.writeBytes(uint32ToBytes(metadataBytes.length));
    destinationHandle.writeBytes(metadataBytes);

    for (
      let chunkIndex = 0;
      chunkIndex < metadata.chunkCount;
      chunkIndex += 1
    ) {
      const sourceBytes = sourceHandle.readBytes(ENCRYPTION_CHUNK_SIZE);

      if (sourceBytes.length === 0) {
        throw new Error("The downloaded PDF changed while it was being saved");
      }

      chunkFile.write(sourceBytes);

      const plaintextBase64 = await chunkFile.base64();
      const iv = await Aes.randomKey(16);
      const encryptedChunk = await Aes.encrypt(
        plaintextBase64,
        key,
        iv,
        ALGORITHM,
      );

      if (
        iv.length !== IV_HEX_LENGTH ||
        encryptedChunk.length <= 0 ||
        encryptedChunk.length > MAX_ENCRYPTED_CHUNK_CHARACTERS
      ) {
        throw new Error("Could not safely encrypt the offline PDF");
      }

      destinationHandle.writeBytes(asciiToBytes(iv));
      destinationHandle.writeBytes(uint32ToBytes(encryptedChunk.length));
      destinationHandle.writeBytes(asciiToBytes(encryptedChunk));

      safelyDeleteFile(chunkFile);
      onProgress?.((chunkIndex + 1) / metadata.chunkCount);
      await yieldToUI();
    }

    if (sourceHandle.offset !== originalSize) {
      throw new Error("The downloaded PDF could not be read completely");
    }
  } finally {
    sourceHandle.close();
    destinationHandle.close();
    safelyDeleteFile(chunkFile);
  }
}

function isChunkedEncryptedFile(file: File) {
  if (!file.exists || (file.size ?? 0) < FORMAT_MAGIC.length) {
    return false;
  }

  const handle = file.open();

  try {
    return bytesToAscii(handle.readBytes(FORMAT_MAGIC.length)) === FORMAT_MAGIC;
  } finally {
    handle.close();
  }
}

/** Progress (0 to 1) and cancelling while a saved note is decrypted. */
export type PrepareOfflineNoteOptions = {
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
};

/** Thrown when opening a saved note is cancelled. */
export class OfflineNoteCancelledError extends Error {
  constructor() {
    super("Opening the saved note was cancelled");
    this.name = "OfflineNoteCancelledError";
  }
}

export function isOfflineNoteCancelled(error: unknown) {
  return error instanceof OfflineNoteCancelledError;
}

function throwIfCancelled(signal?: AbortSignal) {
  if (signal?.aborted) throw new OfflineNoteCancelledError();
}

async function decryptChunkedFile(
  encryptedFile: File,
  tempPdfFile: File,
  key: string,
  { onProgress, signal }: PrepareOfflineNoteOptions = {},
) {
  const encryptedHandle = encryptedFile.open();
  let outputStream: Awaited<
    ReturnType<typeof ReactNativeBlobUtil.fs.writeStream>
  > | null = null;
  let outputClosed = false;

  try {
    const magic = bytesToAscii(
      readExactBytes(encryptedHandle, FORMAT_MAGIC.length),
    );

    if (magic !== FORMAT_MAGIC) {
      throw new Error("Unsupported offline note format");
    }

    const metadataLength = bytesToUint32(
      readExactBytes(encryptedHandle, UINT32_SIZE),
    );

    if (metadataLength <= 0 || metadataLength > MAX_METADATA_BYTES) {
      throw new Error("The offline note metadata is invalid");
    }

    const metadata = parseChunkedMetadata(
      bytesToAscii(readExactBytes(encryptedHandle, metadataLength)),
    );

    ensureEnoughStorage(metadata.originalSize);
    deleteFileIfPresent(tempPdfFile);

    outputStream = await ReactNativeBlobUtil.fs.writeStream(
      toNativeFilePath(tempPdfFile),
      "base64",
      false,
    );

    for (
      let chunkIndex = 0;
      chunkIndex < metadata.chunkCount;
      chunkIndex += 1
    ) {
      throwIfCancelled(signal);
      const iv = bytesToAscii(readExactBytes(encryptedHandle, IV_HEX_LENGTH));
      const encryptedChunkLength = bytesToUint32(
        readExactBytes(encryptedHandle, UINT32_SIZE),
      );

      if (
        !/^[a-fA-F0-9]{32}$/.test(iv) ||
        encryptedChunkLength <= 0 ||
        encryptedChunkLength > MAX_ENCRYPTED_CHUNK_CHARACTERS
      ) {
        throw new Error("The offline note contains an invalid encrypted block");
      }

      const encryptedChunk = bytesToAscii(
        readExactBytes(encryptedHandle, encryptedChunkLength),
      );
      const decryptedBase64 = await Aes.decrypt(
        encryptedChunk,
        key,
        iv,
        metadata.algorithm,
      );

      if (!decryptedBase64) {
        throw new Error("Could not decrypt an offline PDF block");
      }

      await outputStream.write(decryptedBase64);
      // The last 5% is the integrity check below.
      onProgress?.(((chunkIndex + 1) / metadata.chunkCount) * 0.95);
      await yieldToUI();
    }

    if (encryptedHandle.offset !== encryptedHandle.size) {
      throw new Error("The offline note contains unexpected trailing data");
    }

    await outputStream.close();
    outputClosed = true;

    if ((tempPdfFile.size ?? 0) !== metadata.originalSize) {
      throw new Error("The decrypted offline PDF is incomplete");
    }

    throwIfCancelled(signal);
    const integrity = await createIntegrityValue(tempPdfFile, key);

    if (!constantTimeEqual(integrity, metadata.integrity)) {
      throw new Error("The offline PDF failed its integrity check");
    }

    validatePdfFile(tempPdfFile);
  } catch (error) {
    safelyDeleteFile(tempPdfFile);
    throw error;
  } finally {
    encryptedHandle.close();

    if (outputStream && !outputClosed) {
      await outputStream.close().catch(() => undefined);
    }
  }
}

async function decryptLegacyFile(
  encryptedFile: File,
  tempPdfFile: File,
  key: string,
) {
  if ((encryptedFile.size ?? 0) > LEGACY_SAFE_FILE_SIZE) {
    throw new Error(
      "This saved note uses an older format and is too large to open safely. Remove it and save it offline again.",
    );
  }

  const raw = await encryptedFile.text();
  let payload: { iv?: unknown; data?: unknown };

  try {
    payload = JSON.parse(raw) as { iv?: unknown; data?: unknown };
  } catch {
    throw new Error("The saved offline note is corrupted");
  }

  if (
    typeof payload.iv !== "string" ||
    !/^[a-fA-F0-9]{32}$/.test(payload.iv) ||
    typeof payload.data !== "string" ||
    payload.data.length === 0
  ) {
    throw new Error("The saved offline note is invalid");
  }

  const decryptedBase64 = await Aes.decrypt(
    payload.data,
    key,
    payload.iv,
    ALGORITHM,
  );

  ensureEnoughStorage(Math.ceil(decryptedBase64.length * 0.75));
  deleteFileIfPresent(tempPdfFile);
  tempPdfFile.write(decryptedBase64, { encoding: "base64" });
  validatePdfFile(tempPdfFile);
}

async function migrateLegacyFile(
  noteId: string,
  encryptedFile: File,
  tempPdfFile: File,
  key: string,
) {
  const stagingFile = getEncryptedStagingFile(noteId);
  const backupFile = getLegacyBackupFile(noteId);

  try {
    await encryptFileInChunks(noteId, tempPdfFile, stagingFile, key);
    safelyDeleteFile(backupFile);
    encryptedFile.move(backupFile);

    try {
      stagingFile.move(getEncryptedNoteFile(noteId));
      safelyDeleteFile(backupFile);
    } catch (migrationError) {
      safelyDeleteFile(getEncryptedNoteFile(noteId));

      if (backupFile.exists) {
        backupFile.move(getEncryptedNoteFile(noteId));
      }

      throw migrationError;
    }
  } catch (error) {
    // Opening succeeded, so a best-effort migration must not block the user.
    console.warn("Unable to migrate a legacy offline note", error);
    safelyDeleteFile(stagingFile);
  }
}

/** Share of the progress bar used by the download; the rest is encrypting. */
const DOWNLOAD_SHARE = 0.9;

export async function saveEncryptedOfflineNote(
  note: OfflineDownloadNote,
  { onProgress }: { onProgress?: (fraction: number) => void } = {},
) {
  if (!note?._id) {
    throw new Error("Note ID not found");
  }

  if (!note?.pdfUrl) {
    throw new Error("PDF URL not found");
  }

  return runExclusiveNoteOperation(note._id, async () => {
    ensureDirectories();
    recoverInterruptedMigration(note._id);

    const encryptedFile = getEncryptedNoteFile(note._id);
    const existingKey = await SecureStore.getItemAsync(
      getNoteKeyName(note._id),
    );

    if (encryptedFile.exists && (encryptedFile.size ?? 0) > 0 && existingKey) {
      return encryptedFile.uri;
    }

    safelyDeleteFile(encryptedFile);

    const stagingFile = getEncryptedStagingFile(note._id);
    const tempDownloadFile = getTempDownloadFile(note._id);
    const tempChunkFile = getTempChunkFile(note._id);

    safelyDeleteFile(stagingFile);
    safelyDeleteFile(tempDownloadFile);
    safelyDeleteFile(tempChunkFile);

    try {
      const downloadUrl = getSecureDownloadUrl(note.pdfUrl);
      let lastPercent = -1;
      /*
       * A background session on iOS: the download carries on while the app
       * is in the background, and encrypting finishes once it is back.
       */
      const download = FileSystem.createDownloadResumable(
        downloadUrl,
        tempDownloadFile.uri,
        { sessionType: FileSystem.FileSystemSessionType.BACKGROUND },
        ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
          if (totalBytesExpectedToWrite <= 0) return;
          const fraction = totalBytesWritten / totalBytesExpectedToWrite;
          const percent = Math.floor(fraction * DOWNLOAD_SHARE * 100);
          // Only when the shown number changes.
          if (percent !== lastPercent) {
            lastPercent = percent;
            onProgress?.(fraction * DOWNLOAD_SHARE);
          }
        },
      );
      const downloadResult = await download.downloadAsync();

      if (!downloadResult) {
        throw new Error("The download was stopped");
      }

      if (downloadResult.status < 200 || downloadResult.status >= 300) {
        throw new Error(
          `Failed to download PDF. Status: ${downloadResult.status}`,
        );
      }

      validatePdfFile(tempDownloadFile);

      const key = await getOrCreateNoteKey(note._id);
      await encryptFileInChunks(
        note._id,
        tempDownloadFile,
        stagingFile,
        key,
        (fraction) =>
          onProgress?.(DOWNLOAD_SHARE + fraction * (1 - DOWNLOAD_SHARE)),
      );

      stagingFile.move(encryptedFile);
      onProgress?.(1);
      return encryptedFile.uri;
    } catch (error) {
      safelyDeleteFile(stagingFile);
      throw error;
    } finally {
      safelyDeleteFile(tempDownloadFile);
      safelyDeleteFile(tempChunkFile);
    }
  });
}

export async function getOfflineEncryptedNoteUri(noteId: string) {
  assertValidNoteId(noteId);

  const encryptedFile = getEncryptedNoteFile(noteId);
  const key = await SecureStore.getItemAsync(getNoteKeyName(noteId));

  return encryptedFile.exists && (encryptedFile.size ?? 0) > 0 && key
    ? encryptedFile.uri
    : null;
}

export async function prepareOfflineNoteForViewing(
  noteId: string,
  options: PrepareOfflineNoteOptions = {},
) {
  const { onProgress, signal } = options;

  return runExclusiveNoteOperation(noteId, async () => {
    throwIfCancelled(signal);
    ensureDirectories();
    recoverInterruptedMigration(noteId);

    const encryptedFile = getEncryptedNoteFile(noteId);

    if (!encryptedFile.exists || (encryptedFile.size ?? 0) <= 0) {
      throw new Error("Offline note not found");
    }

    const key = await SecureStore.getItemAsync(getNoteKeyName(noteId));

    if (!key) {
      throw new Error(
        "Offline note key not found. Remove the note and save it again.",
      );
    }

    const tempPdfFile = getTempPdfFile(noteId);

    if (isChunkedEncryptedFile(encryptedFile)) {
      await decryptChunkedFile(encryptedFile, tempPdfFile, key, options);
    } else {
      // The older format decrypts in one step, so it has no finer progress.
      onProgress?.(0.1);
      await decryptLegacyFile(encryptedFile, tempPdfFile, key);
      onProgress?.(0.8);
      // Not interrupted: it rewrites the saved file in the newer format.
      await migrateLegacyFile(noteId, encryptedFile, tempPdfFile, key);
    }

    if (signal?.aborted) {
      safelyDeleteFile(tempPdfFile);
      throw new OfflineNoteCancelledError();
    }

    onProgress?.(1);
    return tempPdfFile.uri;
  });
}

export async function deleteOfflineNoteSecurely(noteId: string) {
  return runExclusiveNoteOperation(noteId, async () => {
    ensureDirectories();

    deleteFileIfPresent(getEncryptedNoteFile(noteId));
    deleteFileIfPresent(getEncryptedStagingFile(noteId));
    deleteFileIfPresent(getLegacyBackupFile(noteId));
    deleteFileIfPresent(getTempPdfFile(noteId));
    deleteFileIfPresent(getTempDownloadFile(noteId));
    deleteFileIfPresent(getTempChunkFile(noteId));
    await deleteNoteKey(noteId);
  });
}

export async function deleteTempOfflinePdf(noteId: string) {
  assertValidNoteId(noteId);
  safelyDeleteFile(getTempPdfFile(noteId));
}

/* ---------------------------------------------------------------------- */
/* Streaming: decrypt only the parts of a saved note that are being read.  */
/* ---------------------------------------------------------------------- */

export type OfflineNoteStream = {
  /** Size of the decrypted PDF in bytes. */
  length: number;
  /** Bytes per encrypted block; ranges are read in whole blocks. */
  chunkSize: number;
  /**
   * The decrypted bytes from `begin` (a multiple of `chunkSize`) up to `end`,
   * rounded out to whole blocks, as base64.
   */
  readRange: (begin: number, end: number) => Promise<string>;
  close: () => void;
};

/**
 * Opens a saved note for page-by-page reading. Nothing is decrypted up
 * front and no decrypted copy is written to disk: each block is decrypted
 * in memory when the viewer asks for it. Returns null for notes saved in
 * the older single-block format, which must be opened the old way.
 */
export async function openOfflineNoteStream(
  noteId: string,
): Promise<OfflineNoteStream | null> {
  return runExclusiveNoteOperation(noteId, async () => {
    ensureDirectories();
    recoverInterruptedMigration(noteId);

    const encryptedFile = getEncryptedNoteFile(noteId);

    if (!encryptedFile.exists || (encryptedFile.size ?? 0) <= 0) {
      throw new Error("Offline note not found");
    }

    if (!isChunkedEncryptedFile(encryptedFile)) return null;

    const key = await SecureStore.getItemAsync(getNoteKeyName(noteId));

    if (!key) {
      throw new Error(
        "Offline note key not found. Remove the note and save it again.",
      );
    }

    const handle = encryptedFile.open();

    try {
      const magic = bytesToAscii(readExactBytes(handle, FORMAT_MAGIC.length));
      if (magic !== FORMAT_MAGIC) {
        throw new Error("Unsupported offline note format");
      }

      const metadataLength = bytesToUint32(readExactBytes(handle, UINT32_SIZE));
      if (metadataLength <= 0 || metadataLength > MAX_METADATA_BYTES) {
        throw new Error("The offline note metadata is invalid");
      }

      const metadata = parseChunkedMetadata(
        bytesToAscii(readExactBytes(handle, metadataLength)),
      );

      // Where each block starts. Only the small block headers are read.
      const blocks: { iv: string; offset: number; length: number }[] = [];

      for (let index = 0; index < metadata.chunkCount; index += 1) {
        const iv = bytesToAscii(readExactBytes(handle, IV_HEX_LENGTH));
        const length = bytesToUint32(readExactBytes(handle, UINT32_SIZE));

        if (
          !/^[a-fA-F0-9]{32}$/.test(iv) ||
          length <= 0 ||
          length > MAX_ENCRYPTED_CHUNK_CHARACTERS
        ) {
          throw new Error(
            "The offline note contains an invalid encrypted block",
          );
        }

        const offset = handle.offset ?? 0;
        blocks.push({ iv, offset, length });
        handle.offset = offset + length;
      }

      if (handle.offset !== handle.size) {
        throw new Error("The offline note contains unexpected trailing data");
      }

      // One read at a time: the blocks share this file handle.
      let queue: Promise<unknown> = Promise.resolve();
      let closed = false;

      const readBlock = async (index: number) => {
        const block = blocks[index];
        handle.offset = block.offset;
        const encrypted = bytesToAscii(readExactBytes(handle, block.length));
        const decrypted = await Aes.decrypt(
          encrypted,
          key,
          block.iv,
          metadata.algorithm,
        );

        if (!decrypted) {
          throw new Error("Could not decrypt an offline PDF block");
        }

        return decrypted;
      };

      const readRange = (begin: number, end: number) => {
        const task = queue.then(async () => {
          if (closed) throw new Error("The offline note was closed");

          const first = Math.floor(begin / metadata.chunkSize);
          const last = Math.min(
            metadata.chunkCount - 1,
            Math.floor((Math.max(end, begin + 1) - 1) / metadata.chunkSize),
          );
          let base64 = "";

          // Whole blocks are a multiple of 3 bytes, so their base64 joins.
          for (let index = first; index <= last; index += 1) {
            base64 += await readBlock(index);
          }

          return base64;
        });

        queue = task.catch(() => undefined);
        return task;
      };

      return {
        length: metadata.originalSize,
        chunkSize: metadata.chunkSize,
        readRange,
        close: () => {
          if (closed) return;
          closed = true;
          void queue.finally(() => handle.close());
        },
      };
    } catch (error) {
      handle.close();
      throw error;
    }
  });
}

/** Whether a saved note can be read page by page (the newer format). */
export function canStreamOfflineNote(noteId: string) {
  assertValidNoteId(noteId);
  return isChunkedEncryptedFile(getEncryptedNoteFile(noteId));
}
