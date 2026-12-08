import { BackButton } from "@/components/ui/StickyBackButton";
import React, { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Pdf from "react-native-pdf";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useTrackBatchItem } from "@/lib/batch/lastPage";
import { goBackOr } from "@/lib/navigation/goBack";
import { MaterialIcons } from "@expo/vector-icons";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import * as FileSystem from "expo-file-system/legacy";
import {
  deleteTempOfflinePdf,
  openOfflineNoteStream,
} from "../lib/offline/secureOfflineNote";
import StreamingPdfView from "@/components/Pdf/StreamingPdfView";
import type { PdfByteSource } from "@/lib/pdf/pdfSource";
import { openNotePdf, takeStartedNotePdf } from "@/lib/pdf/openNotePdf";
import { pdfLastPageKey } from "@/lib/pdf/lastPage";

/*
 * The percentage shown while a PDF opens. Kept outside the component so it
 * carries on from the same number when the loading screen is swapped for
 * the next stage's, instead of starting again.
 */
const shownProgress = { key: "", value: 0 };
// How far the bar is when the link and the file's size are known.
const OPENING_PROGRESS = 0.12;

function resetShownProgress(key: string) {
  shownProgress.key = key;
  shownProgress.value = 0;
}

/**
 * `progress` is 0..1, or null when there is nothing to measure. The bar
 * never stands still: between real updates it keeps creeping a little
 * towards the next one, so a slow connection does not look like a stall.
 */
function LoadingPdf({
  progress,
  progressKey,
}: {
  progress: number | null;
  /** Loading screens with the same key share one continuous bar. */
  progressKey?: string;
}) {
  const [shown, setShown] = useState(() => {
    const carried =
      progressKey && shownProgress.key === progressKey
        ? shownProgress.value
        : 0;
    return Math.max(carried, progress ?? 0);
  });
  const targetRef = useRef(progress ?? 0);
  targetRef.current = progress ?? 0;
  const measured = progress !== null;

  useEffect(() => {
    if (!measured) return;
    const timer = setInterval(() => {
      setShown((current) => {
        const target = targetRef.current;
        // Creeps towards a point a little past the real progress.
        const ceiling = Math.min(0.97, target + 0.2);
        const value = Math.max(
          current,
          target,
          current + (ceiling - current) * 0.05,
        );
        if (progressKey && shownProgress.key === progressKey) {
          shownProgress.value = value;
        }
        return value;
      });
    }, 120);
    return () => clearInterval(timer);
  }, [measured, progressKey]);

  const percent = Math.round(shown * 100);

  return (
    <View className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator />

      <Text className="mt-3 text-sm font-saansMedium text-gray-500">
        Opening PDF...{measured ? ` ${percent}%` : ""}
      </Text>

      {measured ? (
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: percent }}
          className="mt-3 h-1 w-40 overflow-hidden rounded-full bg-black/[.06]"
        >
          <View
            className="h-full rounded-full bg-light-primary"
            style={{ width: `${Math.max(3, percent)}%` }}
          />
        </View>
      ) : null}
    </View>
  );
}

/** The original viewer: downloads (or decrypts) the whole PDF first. */
const ClassicPdfViewer = ({ resolvedPdfUrl }: { resolvedPdfUrl?: string }) => {
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const title = Array.isArray(params.title) ? params.title[0] : params.title;

  // The viewer may have fetched the link itself (see PdfViewer).
  const pdfUrl =
    resolvedPdfUrl ||
    (Array.isArray(params.pdfUrl) ? params.pdfUrl[0] : params.pdfUrl);

  const noteId = Array.isArray(params.noteId)
    ? params.noteId[0]
    : params.noteId;

  const isOffline = Array.isArray(params.isOffline)
    ? params.isOffline[0] === "true"
    : params.isOffline === "true";

  const shouldPrepareAndroidPdf =
    Platform.OS === "android" &&
    !isOffline &&
    /^https?:\/\//i.test(pdfUrl ?? "");

  const [totalPages, setTotalPages] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasError, setHasError] = useState(false);
  const [sourceUri, setSourceUri] = useState<string | null>(() =>
    shouldPrepareAndroidPdf ? null : pdfUrl || null,
  );
  const [isPreparingPdf, setIsPreparingPdf] = useState(shouldPrepareAndroidPdf);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  // Increased by "Try again" to run the load once more.
  const [retryCount, setRetryCount] = useState(0);

  /*
   * The page this note was left on. `null` until it has been read, so the
   * PDF is first rendered on the right page instead of jumping to it.
   */
  const [initialPage, setInitialPage] = useState<number | null>(
    noteId ? null : 1,
  );
  // Null until the viewer reports a page, so a PDF that never opened does
  // not overwrite the remembered page.
  const latestPageRef = useRef<number | null>(null);
  const savePageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!noteId) {
      setInitialPage(1);
      return;
    }

    let isActive = true;

    AsyncStorage.getItem(pdfLastPageKey(noteId))
      .then((saved) => {
        const page = Number(saved);

        if (isActive) {
          setInitialPage(Number.isInteger(page) && page > 1 ? page : 1);
        }
      })
      .catch(() => {
        if (isActive) setInitialPage(1);
      });

    return () => {
      isActive = false;

      // Leaving the note: store the page reached, without waiting.
      if (savePageTimerRef.current) {
        clearTimeout(savePageTimerRef.current);
        savePageTimerRef.current = null;
      }

      if (latestPageRef.current !== null) {
        AsyncStorage.setItem(
          pdfLastPageKey(noteId),
          String(latestPageRef.current),
        ).catch(() => {});
      }
    };
  }, [isOffline, noteId]);

  const rememberPage = (page: number) => {
    latestPageRef.current = page;

    if (!noteId || savePageTimerRef.current) return;

    // Scrolling fires this for every page; write at most once a second.
    savePageTimerRef.current = setTimeout(() => {
      savePageTimerRef.current = null;

      if (latestPageRef.current !== null) {
        AsyncStorage.setItem(
          pdfLastPageKey(noteId),
          String(latestPageRef.current),
        ).catch(() => {});
      }
    }, 1000);
  };

  useEffect(() => {
    let isActive = true;
    let downloadedUri: string | null = null;

    setHasError(false);
    setTotalPages(null);
    setCurrentPage(1);

    if (!pdfUrl) {
      setSourceUri(null);
      setIsPreparingPdf(false);

      return () => {
        isActive = false;
      };
    }

    if (!shouldPrepareAndroidPdf) {
      setSourceUri(pdfUrl);
      setIsPreparingPdf(false);

      return () => {
        isActive = false;
      };
    }

    const cacheDirectory = FileSystem.cacheDirectory;

    if (!cacheDirectory) {
      setSourceUri(null);
      setIsPreparingPdf(false);
      setHasError(true);

      return () => {
        isActive = false;
      };
    }

    const safeNoteId = noteId?.replace(/[^A-Za-z0-9_-]/g, "") || "note";
    const destinationUri = `${cacheDirectory}nkeducation-pdf-${safeNoteId}-${Date.now()}-${Math.random().toString(36).slice(2)}.pdf`;

    setSourceUri(null);
    setIsPreparingPdf(true);
    setDownloadProgress(null);

    let lastReportedPercent = -1;

    const download = FileSystem.createDownloadResumable(
      pdfUrl,
      destinationUri,
      {},
      ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
        if (!isActive || totalBytesExpectedToWrite <= 0) return;

        const percent = Math.floor(
          (totalBytesWritten / totalBytesExpectedToWrite) * 100,
        );

        // Only when the shown number changes, not for every chunk.
        if (percent !== lastReportedPercent) {
          lastReportedPercent = percent;
          setDownloadProgress(percent / 100);
        }
      },
    );

    void (async () => {
      try {
        const result = await download.downloadAsync();

        if (!result) {
          throw new Error("The PDF download was cancelled");
        }

        if (result.status < 200 || result.status >= 300) {
          throw new Error(`Failed to download PDF. Status: ${result.status}`);
        }

        downloadedUri = result.uri;

        if (!isActive) {
          await FileSystem.deleteAsync(result.uri, { idempotent: true });
          return;
        }

        setSourceUri(result.uri);
      } catch (error) {
        console.error("[PDF Viewer] Android PDF preparation failed", error);

        if (isActive) {
          setHasError(true);
        }
      } finally {
        if (isActive) {
          setIsPreparingPdf(false);
        }
      }
    })();

    return () => {
      isActive = false;

      // Stop a download still running; its partial file is removed too.
      download.cancelAsync().catch(() => {});
      FileSystem.deleteAsync(destinationUri, { idempotent: true }).catch(
        () => {},
      );

      if (downloadedUri) {
        FileSystem.deleteAsync(downloadedUri, { idempotent: true }).catch(
          () => {},
        );
      }
    };
  }, [isOffline, noteId, pdfUrl, shouldPrepareAndroidPdf, retryCount]);

  useEffect(() => {
    return () => {
      if (isOffline && noteId) {
        deleteTempOfflinePdf(noteId).catch(() => {});
      }
    };
  }, [isOffline, noteId]);

  if (!pdfUrl) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="px-4 py-3">
          <BackButton onPress={() => goBackOr()} />
        </View>

        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-base font-saansMedium text-light-primary">
            PDF not found.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={
        isLandscape
          ? ["left", "right", "bottom"]
          : ["top", "left", "right", "bottom"]
      }
      className="flex-1 bg-white"
    >
      {isLandscape ? (
        <BackButton
          onPress={() => goBackOr()}
          className="absolute z-10"
          style={{
            left: insets.left + 12,
            top: "50%",
            marginTop: -18,
            elevation: 4,
          }}
        />
      ) : (
        <View className="flex-row items-center gap-x-3 border-b border-black/10 px-4 py-3">
          <BackButton onPress={() => goBackOr()} />

          <View className="flex-1">
            <Text
              numberOfLines={1}
              className="text-base font-saansMedium text-light-primary"
            >
              {title || "PDF"}
            </Text>

            <Text className="mt-0.5 text-xs font-saansMedium text-gray-500">
              {isOffline ? "Offline PDF Note" : "PDF Note"}
              {totalPages ? ` • Page ${currentPage} of ${totalPages}` : ""}
            </Text>
          </View>
        </View>
      )}

      {hasError ? (
        <View className="flex-1 items-center justify-center px-6">
          <MaterialIcons name="error-outline" size={40} color="#111827" />

          <Text className="mt-4 text-center text-base font-saansMedium text-light-primary">
            Could not open this PDF.
          </Text>

          <Text className="mt-2 text-center text-sm font-saansMedium text-gray-500">
            {isOffline
              ? "The saved file may be missing or damaged. Remove it and save it again."
              : "Check your internet connection and try again."}
          </Text>

          {!isOffline ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Try again"
              onPress={() => {
                setHasError(false);
                setRetryCount((count) => count + 1);
              }}
              className="mt-6 rounded-full bg-light-primary px-6 py-3 active:opacity-75"
            >
              <Text className="font-saansSemiBold text-sm text-white">
                Try again
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : isPreparingPdf || !sourceUri || initialPage === null ? (
        <LoadingPdf progress={downloadProgress} />
      ) : (
        <Pdf
          // A new key after "Try again" makes the viewer load from scratch.
          key={retryCount}
          page={initialPage}
          source={{
            uri: sourceUri,
            cache: !isOffline && !shouldPrepareAndroidPdf,
          }}
          trustAllCerts={false}
          enablePaging={false}
          horizontal={false}
          onLoadComplete={(numberOfPages) => {
            setTotalPages(numberOfPages);
          }}
          onPageChanged={(page) => {
            setCurrentPage(page);
            rememberPage(page);
          }}
          onError={(error) => {
            console.error("[PDF Viewer] PDF render failed", error);
            setHasError(true);
          }}
          renderActivityIndicator={(progress) => (
            <LoadingPdf progress={progress} />
          )}
          style={{
            flex: 1,
            width: "100%",
            height: "100%",
            backgroundColor: "#fff",
          }}
        />
      )}
    </SafeAreaView>
  );
};

/* ---------------------------------------------------------------------- */
/* Streaming: only the pages being read are loaded.                        */
/* ---------------------------------------------------------------------- */

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function PdfHeader({ title, subtitle }: { title?: string; subtitle: string }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  if (width > height) {
    return (
      <BackButton
        onPress={() => goBackOr()}
        className="absolute z-10"
        style={{
          left: insets.left + 12,
          top: "50%",
          marginTop: -18,
          elevation: 4,
        }}
      />
    );
  }

  return (
    <View className="flex-row items-center gap-x-3 border-b border-black/10 px-4 py-3">
      <BackButton onPress={() => goBackOr()} />
      <View className="flex-1">
        <Text
          numberOfLines={1}
          className="text-base font-saansMedium text-light-primary"
        >
          {title || "PDF"}
        </Text>
        <Text className="mt-0.5 text-xs font-saansMedium text-gray-500">
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

function StreamingPdfScreen({
  source,
  title,
  noteId,
  isOffline,
  progressKey,
  onRetry,
}: {
  source: PdfByteSource;
  title?: string;
  noteId?: string;
  isOffline: boolean;
  progressKey?: string;
  onRetry: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const [initialPage, setInitialPage] = useState<number | null>(
    noteId ? null : 1,
  );
  const [totalPages, setTotalPages] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isShowingFirstPage, setIsShowingFirstPage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Online notes: how much of what the first page needs has arrived.
  const [loadProgress, setLoadProgress] = useState<number | null>(
    source.subscribeProgress ? 0 : null,
  );
  const latestPageRef = useRef<number | null>(null);
  const mountedAt = useRef(Date.now());
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /*
   * The page this note was left on. A note on the server opens there; a
   * saved offline copy always opens on page 1 and does not change it.
   */
  useEffect(() => {
    if (!noteId) return;
    let active = true;
    const load = isOffline
      ? Promise.resolve(null)
      : AsyncStorage.getItem(pdfLastPageKey(noteId));
    load
      .then((saved) => {
        const page = Number(saved);
        const start = Number.isInteger(page) && page > 1 ? page : 1;
        if (__DEV__) console.log(`[PDF stream] opening on page ${start}`);
        if (active) setInitialPage(start);
      })
      .catch(() => active && setInitialPage(1));

    return () => {
      active = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (latestPageRef.current !== null) {
        if (__DEV__) {
          console.log(
            `[PDF stream] closed on page ${latestPageRef.current} (saved)`,
          );
        }
        AsyncStorage.setItem(
          pdfLastPageKey(noteId),
          String(latestPageRef.current),
        ).catch(() => {});
      }
    };
  }, [isOffline, noteId]);

  /*
   * Only a page the reader scrolled to is remembered. Opening a note and
   * closing it again, or the layout settling while it loads, never changes
   * where it opens next time.
   */
  const rememberPage = (page: number) => {
    if (!noteId || isOffline) return;
    latestPageRef.current = page;
    if (saveTimerRef.current) return;
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      if (latestPageRef.current !== null) {
        AsyncStorage.setItem(
          pdfLastPageKey(noteId),
          String(latestPageRef.current),
        ).catch(() => {});
      }
    }, 1000);
  };

  useEffect(() => {
    if (!source.subscribeProgress || isShowingFirstPage) return;
    let shown = -1;
    return source.subscribeProgress((fraction) => {
      // Only when the whole percent changes, to keep renders few.
      const percent = Math.floor(fraction * 100);
      if (percent === shown) return;
      shown = percent;
      setLoadProgress(fraction);
    });
  }, [isShowingFirstPage, source]);

  const label = isOffline ? "Offline PDF Note" : "PDF Note";

  return (
    <SafeAreaView
      edges={
        isLandscape
          ? ["left", "right", "bottom"]
          : ["top", "left", "right", "bottom"]
      }
      className="flex-1 bg-white"
    >
      <PdfHeader
        title={title}
        subtitle={
          totalPages ? `${label} • Page ${currentPage} of ${totalPages}` : label
        }
      />

      {error ? (
        <View className="flex-1 items-center justify-center px-6">
          <MaterialIcons name="error-outline" size={40} color="#111827" />
          <Text className="mt-4 text-center text-base font-saansMedium text-light-primary">
            Could not open this PDF.
          </Text>
          <Text className="mt-2 text-center text-sm font-saansMedium text-gray-500">
            {isOffline
              ? "The saved file may be missing or damaged. Remove it and save it again."
              : "Check your internet connection and try again."}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Try again"
            onPress={onRetry}
            className="mt-6 rounded-full bg-light-primary px-6 py-3 active:opacity-75"
          >
            <Text className="font-saansSemiBold text-sm text-white">
              Try again
            </Text>
          </Pressable>
        </View>
      ) : initialPage === null ? (
        <LoadingPdf
          progress={loadProgress === null ? null : OPENING_PROGRESS}
          progressKey={progressKey}
        />
      ) : (
        <View className="flex-1">
          <StreamingPdfView
            source={source}
            initialPage={initialPage}
            onLoaded={(pages) => {
              if (__DEV__) {
                console.log(
                  `[PDF stream] PDF.js ready: ${pages} pages at ${Date.now() - mountedAt.current}ms`,
                );
              }
              setTotalPages(pages);
            }}
            onFirstPage={() => {
              if (__DEV__) {
                console.log(
                  `[PDF stream] first page shown at ${Date.now() - mountedAt.current}ms`,
                );
              }
              setIsShowingFirstPage(true);
            }}
            onPageChanged={(page, byReader) => {
              setCurrentPage(page);
              if (byReader) rememberPage(page);
            }}
            onError={(message) => {
              console.error("[PDF Viewer] Streaming failed", message);
              setError(message);
            }}
          />
          {!isShowingFirstPage ? (
            <View className="absolute inset-0">
              <LoadingPdf
                progress={
                  loadProgress === null
                    ? null
                    : OPENING_PROGRESS + (1 - OPENING_PROGRESS) * loadProgress
                }
                progressKey={progressKey}
              />
            </View>
          ) : null}
        </View>
      )}
    </SafeAreaView>
  );
}

type Mode =
  | { status: "opening" }
  | { status: "stream"; source: PdfByteSource }
  | { status: "classic"; url?: string }
  | { status: "failed" };

/**
 * Streams when it can: a note on the server that supports partial
 * downloads, or a saved note in the block format. Anything else, or a
 * stream that cannot be opened online, uses the classic viewer.
 *
 * A note on the server needs no link to come here: the screen opens at
 * once and gets the link itself, or picks up the opening that started when
 * "View" was tapped.
 */
const PdfViewer = () => {
  const params = useLocalSearchParams();
  const title = firstParam(params.title);
  const pdfUrl = firstParam(params.pdfUrl);
  const noteId = firstParam(params.noteId);
  const isOffline = firstParam(params.isOffline) === "true";
  const isOfflineStream =
    isOffline && firstParam(params.offlineStream) === "true";
  const hasLink = /^https?:\/\//i.test(pdfUrl ?? "");

  // Remembered as the batch's last page; a saved offline copy is not.
  useTrackBatchItem("pdf", noteId, title, !isOffline);

  const canStream =
    (isOfflineStream && Boolean(noteId)) ||
    (!isOffline && (Boolean(noteId) || hasLink));

  const [mode, setMode] = useState<Mode>(
    canStream ? { status: "opening" } : { status: "classic" },
  );
  const [attempt, setAttempt] = useState(0);
  // One continuous loading bar for this note, from tap to first page.
  const progressKey = `${noteId ?? pdfUrl ?? ""}:${attempt}`;
  useState(() => resetShownProgress(progressKey));

  useEffect(() => {
    if (!canStream) return;
    let active = true;
    let opened: PdfByteSource | null = null;
    setMode({ status: "opening" });
    if (attempt > 0) resetShownProgress(`${noteId ?? pdfUrl ?? ""}:${attempt}`);

    const openedAt = Date.now();
    void (async () => {
      try {
        let source: PdfByteSource | null;
        let url: string | undefined;
        if (isOfflineStream && noteId) {
          source = await openOfflineNoteStream(noteId);
        } else {
          // A link passed in is used once; "Try again" gets a new one,
          // since links expire.
          const result = await ((attempt === 0
            ? takeStartedNotePdf(noteId)
            : null) ??
            openNotePdf(noteId, attempt === 0 && hasLink ? pdfUrl : undefined));
          source = result.source;
          url = result.url;
        }
        opened = source;
        if (__DEV__) {
          console.log(
            `[PDF stream] mode: ${source ? "stream" : "classic"} after ${Date.now() - openedAt}ms`,
          );
        }
        if (!active) {
          source?.close();
          return;
        }
        // Offline notes in the old format are opened from Saved Notes the
        // old way, so a missing stream there means a damaged file.
        setMode(
          source
            ? { status: "stream", source }
            : isOfflineStream
              ? { status: "failed" }
              : { status: "classic", url },
        );
      } catch (error) {
        console.error("[PDF Viewer] Could not open", error);
        if (active) setMode({ status: "failed" });
      }
    })();

    return () => {
      active = false;
      opened?.close();
    };
  }, [attempt, canStream, hasLink, isOfflineStream, noteId, pdfUrl]);

  if (mode.status === "classic") {
    return <ClassicPdfViewer resolvedPdfUrl={mode.url} />;
  }

  if (mode.status === "stream") {
    return (
      <StreamingPdfScreen
        key={attempt}
        source={mode.source}
        title={title}
        noteId={noteId}
        isOffline={isOffline}
        progressKey={progressKey}
        onRetry={() => setAttempt((count) => count + 1)}
      />
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <PdfHeader
        title={title}
        subtitle={isOffline ? "Offline PDF Note" : "PDF Note"}
      />
      {mode.status === "failed" ? (
        <View className="flex-1 items-center justify-center px-6">
          <MaterialIcons name="error-outline" size={40} color="#111827" />
          <Text className="mt-4 text-center text-base font-saansMedium text-light-primary">
            Could not open this PDF.
          </Text>
          <Text className="mt-2 text-center text-sm font-saansMedium text-gray-500">
            {isOffline
              ? "The saved file may be missing or damaged. Remove it and save it again."
              : "Check your internet connection and try again."}
          </Text>
          {!isOffline ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Try again"
              onPress={() => setAttempt((count) => count + 1)}
              className="mt-6 rounded-full bg-light-primary px-6 py-3 active:opacity-75"
            >
              <Text className="font-saansSemiBold text-sm text-white">
                Try again
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        // Getting the link and the first bytes: the bar's first stretch.
        <LoadingPdf
          progress={isOffline ? null : OPENING_PROGRESS}
          progressKey={progressKey}
        />
      )}
    </SafeAreaView>
  );
};

export default PdfViewer;
