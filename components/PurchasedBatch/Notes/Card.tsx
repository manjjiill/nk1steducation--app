import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import {
  canStreamOfflineNote,
  prepareOfflineNoteForViewing,
  saveEncryptedOfflineNote,
} from "../../../lib/offline/secureOfflineNote";
import {
  useOfflineNoteStatus,
  useRemoveOfflineNote,
} from "../../../lib/api/offlineNote/offlineNote.hook";
import { useTrackNoteView } from "../../../lib/api/note/note.hook";
import Toast from "react-native-toast-message";
import {
  getOfflineNoteDownloadData,
  rememberOfflineNote,
  saveNoteForOffline,
} from "@/lib/api/offlineNote/offlineNote.api";
import { useQueryClient } from "@tanstack/react-query";
import { startOpeningNotePdf } from "@/lib/pdf/openNotePdf";
import {
  startOfflineDownload,
  useOfflineDownload,
} from "@/lib/offline/offlineDownloads";
import { showErrorToast } from "../../../utils/showErrorToast";
import { Note } from "@/lib/api/note/note.type";

const PRIMARY_COLOR = "#5B48DF";
const ICON_RING_SIZE = 48;
const ICON_RING_STROKE_WIDTH = 3.5;
const ICON_RING_RADIUS = (ICON_RING_SIZE - ICON_RING_STROKE_WIDTH) / 2;
const ICON_RING_CIRCUMFERENCE = 2 * Math.PI * ICON_RING_RADIUS;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type DownloadAnimationPhase = "idle" | "downloading" | "success";

type Props = {
  note: Note;
  /** `isOffline` is true when `pdfUrl` is a saved copy on the phone. */
  /**
   * `isOffline`: a saved copy on the phone. `offlineStream`: read it page by
   * page (then `pdfUrl` is empty).
   */
  onView?: (
    note: Note,
    pdfUrl: string,
    isOffline?: boolean,
    offlineStream?: boolean,
  ) => void;
  /** No longer used: saving keeps going when the page is left. */
  onDownloadStateChange?: (noteId: string, isDownloading: boolean) => void;
};

function DownloadProgressRing({
  phase,
  value,
}: {
  phase: DownloadAnimationPhase;
  /** 0 to 1, the real progress of the download. */
  value: number;
}) {
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  // The ring follows the real progress.
  useEffect(() => {
    if (phase !== "downloading") return;
    progress.value = withTiming(Math.max(0.03, value), {
      duration: 260,
      easing: Easing.out(Easing.cubic),
    });
  }, [phase, progress, value]);

  useEffect(() => {
    if (phase === "downloading") {
      cancelAnimation(opacity);
      opacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 180 }),
          withTiming(0.62, { duration: 850 }),
          withTiming(1, { duration: 850 }),
        ),
        -1,
        false,
      );
      return;
    }

    if (phase === "success") {
      cancelAnimation(progress);
      cancelAnimation(opacity);
      opacity.value = 1;
      progress.value = withTiming(1, {
        duration: 420,
        easing: Easing.out(Easing.cubic),
      });
      return;
    }

    cancelAnimation(progress);
    cancelAnimation(opacity);
    opacity.value = withTiming(0, { duration: 180 });
    progress.value = 0;
  }, [opacity, phase, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: ICON_RING_CIRCUMFERENCE * (1 - progress.value),
  }));

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFillObject, animatedStyle]}
    >
      <Svg
        width={ICON_RING_SIZE}
        height={ICON_RING_SIZE}
        viewBox={`0 0 ${ICON_RING_SIZE} ${ICON_RING_SIZE}`}
      >
        <AnimatedCircle
          cx={ICON_RING_SIZE / 2}
          cy={ICON_RING_SIZE / 2}
          r={ICON_RING_RADIUS}
          fill="none"
          stroke={PRIMARY_COLOR}
          strokeWidth={ICON_RING_STROKE_WIDTH}
          strokeLinecap="round"
          strokeDasharray={`${ICON_RING_CIRCUMFERENCE} ${ICON_RING_CIRCUMFERENCE}`}
          rotation={-90}
          origin={`${ICON_RING_SIZE / 2}, ${ICON_RING_SIZE / 2}`}
          animatedProps={animatedProps}
        />
      </Svg>
    </Animated.View>
  );
}

function AnimatedNoteStatusIcon({
  isSaved,
  downloadPhase,
  downloadProgress,
}: {
  isSaved: boolean;
  downloadPhase: DownloadAnimationPhase;
  downloadProgress: number;
}) {
  const savedProgress = useSharedValue(isSaved ? 1 : 0);

  useEffect(() => {
    savedProgress.value = withSpring(isSaved ? 1 : 0, {
      damping: 14,
      stiffness: 190,
      mass: 0.7,
    });
  }, [isSaved, savedProgress]);

  const backgroundStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      savedProgress.value,
      [0, 1],
      ["#F0EEFF", PRIMARY_COLOR],
    ),
    transform: [
      {
        scale: interpolate(savedProgress.value, [0, 0.5, 1], [1, 0.88, 1]),
      },
    ],
  }));

  const noteStyle = useAnimatedStyle(() => ({
    opacity: 1 - savedProgress.value,
    transform: [
      {
        scale: interpolate(savedProgress.value, [0, 1], [1, 0.45]),
      },
    ],
  }));

  const tickStyle = useAnimatedStyle(() => ({
    opacity: savedProgress.value,
    transform: [
      {
        scale: interpolate(savedProgress.value, [0, 1], [0.45, 1]),
      },
    ],
  }));

  return (
    <View style={styles.iconRingContainer}>
      <Animated.View
        style={[styles.iconBackground, backgroundStyle]}
        className="items-center justify-center rounded-full"
      >
        <Animated.View style={[styles.statusIcon, noteStyle]}>
          <MaterialIcons name="description" size={23} color="#111827" />
        </Animated.View>

        <Animated.View style={[styles.statusIcon, tickStyle]}>
          <MaterialIcons name="check" size={24} color="#fff" />
        </Animated.View>
      </Animated.View>

      <DownloadProgressRing phase={downloadPhase} value={downloadProgress} />
    </View>
  );
}

const NoteCard: React.FC<Props> = ({ note, onView }) => {
  const [isRemovingPdf, setIsRemovingPdf] = useState(false);
  const [isFetchingView, setIsFetchingView] = useState(false);

  // Saving runs in the app-wide download manager, so it keeps going when
  // this card is left and shows its progress again on return.
  const download = useOfflineDownload(note._id);
  const downloadPhase: DownloadAnimationPhase =
    download?.phase === "running"
      ? "downloading"
      : download?.phase === "done"
        ? "success"
        : "idle";
  const downloadProgress = download?.progress ?? 0;
  const downloadPercent = Math.floor(downloadProgress * 100);
  const queryClient = useQueryClient();

  const hasTrackedViewRef = useRef(false);
  const lastViewPressRef = useRef(0);
  const offlineOperationRef = useRef(false);

  const { isSavedOffline, isLoadingOfflineNoteStatus } = useOfflineNoteStatus(
    note._id,
  );
  const { removeOffline, isRemovingOffline } = useRemoveOfflineNote();

  const trackNoteViewMutation = useTrackNoteView();

  const isDownloading = downloadPhase === "downloading";
  const isOfflineLoading =
    isLoadingOfflineNoteStatus ||
    isRemovingOffline ||
    isRemovingPdf ||
    isDownloading;

  const isViewLoading = isFetchingView;

  const isCardDisabled =
    isOfflineLoading || isViewLoading || downloadPhase === "success";

  const showSavedIcon = isSavedOffline || downloadPhase === "success";

  const handleOfflinePress = async () => {
    if (offlineOperationRef.current || isDownloading) return;

    if (isSavedOffline) {
      offlineOperationRef.current = true;
      setIsRemovingPdf(true);
      try {
        await removeOffline(note._id);
        Toast.show({ type: "success", text1: "Removed offline" });
      } catch (error) {
        showErrorToast(error, "Offline action failed");
      } finally {
        offlineOperationRef.current = false;
        setIsRemovingPdf(false);
      }
      return;
    }

    // Not awaited by the screen: the student can leave while it runs.
    startOfflineDownload(note._id, async (report) => {
      const downloadableNote = await getOfflineNoteDownloadData(note._id);

      if (!downloadableNote?.pdfUrl) {
        throw new Error("PDF URL not returned from offline download API");
      }

      await saveEncryptedOfflineNote(downloadableNote, { onProgress: report });

      const savedEntry = await saveNoteForOffline(note._id);
      // So Saved Notes lists it even if opened offline before refreshing.
      await rememberOfflineNote(note, savedEntry);

      queryClient.setQueryData(["offline-notes", note._id, "status"], true);
      void queryClient.invalidateQueries({ queryKey: ["offline-notes", "me"] });
    })
      .then(() => {
        Toast.show({
          type: "success",
          text1: "Saved offline",
          text2: note.title,
        });
      })
      .catch((error) => {
        showErrorToast(error, "Could not save the note offline");
      });
  };

  // Counted in the background: opening the note does not wait for it, and
  // works when it fails (for example with no connection).
  const trackView = () => {
    if (hasTrackedViewRef.current) return;

    hasTrackedViewRef.current = true;

    trackNoteViewMutation.mutateAsync({ noteId: note._id }).catch(() => {
      hasTrackedViewRef.current = false;
    });
  };

  const handleViewPress = async () => {
    // The viewer opens at once now, so a double tap must not open it twice.
    const now = Date.now();
    if (now - lastViewPressRef.current < 1000) return;
    lastViewPressRef.current = now;

    try {
      setIsFetchingView(true);

      /*
       * A note saved for offline use opens from the phone. It used to ask
       * the server for a link every time, so a note marked "Available
       * Offline" would not open without a connection from this screen.
       */
      if (isSavedOffline) {
        try {
          // Newer saved notes are read page by page, with nothing decrypted
          // up front.
          if (canStreamOfflineNote(note._id)) {
            trackView();
            onView?.(note, "", true, true);
            return;
          }

          const savedPdfUri = await prepareOfflineNoteForViewing(note._id);

          trackView();
          onView?.(note, savedPdfUri, true);
          return;
        } catch (error) {
          // The saved copy could not be read; fall back to the online link.
          console.warn("Could not open the saved note", error);
        }
      }

      // The viewer opens at once. The link and the first downloads start
      // now, so they are already on their way while the screen slides in.
      startOpeningNotePdf(note._id);
      trackView();
      onView?.(note, "");
    } catch (error) {
      showErrorToast(error, "Failed to open PDF");
    } finally {
      setIsFetchingView(false);
    }
  };

  return (
    <View className="rounded-xl border border-black/[.05] bg-white px-4 py-4">
      {/* ... Header stays the same ... */}
      <View className="flex-row items-center gap-x-4">
        <AnimatedNoteStatusIcon
          isSaved={showSavedIcon}
          downloadPhase={downloadPhase}
          downloadProgress={downloadProgress}
        />

        <View className="flex-1">
          <Text className="text-base font-saansMedium tracking-tight text-light-primary">
            {note.title}
          </Text>
          <Text className="mt-1 text-xs font-saansMedium uppercase tracking-tight text-gray-700">
            {showSavedIcon ? "Available Offline" : "PDF Note"}
          </Text>
        </View>
      </View>

      <View className="mt-4 flex-row gap-x-3 border-t border-black/10 pt-4">
        <Pressable
          disabled={isCardDisabled}
          onPress={handleOfflinePress}
          accessibilityValue={
            isDownloading
              ? { min: 0, max: 100, now: downloadPercent }
              : undefined
          }
          className={`flex-1 flex-row items-center justify-center gap-x-2 overflow-hidden rounded-lg border px-2 py-2 ${
            showSavedIcon
              ? "bg-light-primary border-light-primary"
              : "bg-black/[0.05] border-black/10"
          } ${isCardDisabled && !isDownloading ? "opacity-70" : "opacity-100"}`}
        >
          {isDownloading ? (
            // The progress bar: fills the button as the note is saved.
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: 0,
                width: `${Math.max(3, downloadPercent)}%`,
                backgroundColor: "rgba(87,73,218,0.16)",
              }}
            />
          ) : null}
          {downloadPhase === "success" ? (
            <MaterialIcons name="check" size={18} color="#fff" />
          ) : isOfflineLoading ? (
            <ActivityIndicator
              size="small"
              color={showSavedIcon ? "#fff" : "#111827"}
            />
          ) : (
            <MaterialIcons
              name={showSavedIcon ? "offline-pin" : "download"}
              size={18}
              color={showSavedIcon ? "#fff" : "#111827"}
            />
          )}
          <Text
            className={`text-xs font-saansMedium uppercase shadow-xs ${showSavedIcon ? "text-white" : "text-black"}`}
          >
            {downloadPhase === "success"
              ? "Saved Offline"
              : isDownloading
                ? downloadProgress < 0.9
                  ? `Downloading ${downloadPercent}%`
                  : `Saving ${downloadPercent}%`
                : isOfflineLoading
                  ? isSavedOffline
                    ? "Removing..."
                    : "Loading..."
                  : isSavedOffline
                    ? "Remove Offline"
                    : "Save Offline"}
          </Text>
        </Pressable>

        <Pressable
          disabled={isCardDisabled}
          onPress={handleViewPress}
          className={`flex-1 flex-row items-center justify-center gap-x-2 rounded-lg bg-light-primary px-3 py-3 ${
            isCardDisabled ? "opacity-70" : "opacity-100"
          }`}
        >
          {isViewLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <MaterialIcons name="visibility" size={18} color="#fff" />
          )}
          <Text className="text-xs font-saansMedium uppercase text-white shadow-xs">
            {isViewLoading ? "Loading..." : "View"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  iconRingContainer: {
    width: ICON_RING_SIZE,
    height: ICON_RING_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBackground: {
    width: 40,
    height: 40,
  },
  statusIcon: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
});

export default NoteCard;
