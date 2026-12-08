import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  PermissionsAndroid,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import RemoteImage from "@/components/ui/RemoteImage";
import { useZoom } from "@zoom/meetingsdk-react-native";

import { LiveClass } from "../../../../lib/api/batch/batch.type";
import {
  getLiveClassJoinData,
  LiveClassJoinError,
} from "../../../../lib/api/liveClass/liveClass.api";

type Props = {
  data: LiveClass;
  /** The server says this class can no longer be joined; reload the screen. */
  onClassUnavailable?: () => void;
};

const ZOOM_READY_TIMEOUT_MS = 8000;
const ZOOM_READY_POLL_MS = 400;

const sleep = (milliseconds: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, milliseconds);
  });

/**
 * The Zoom SDK authorises itself in the background after the screen mounts
 * (on iOS `isInitialized` reports exactly that authorisation). Arriving from a
 * notification and tapping Join straight away can beat it, and a join attempted
 * before then is rejected. Wait briefly instead of failing; if the SDK never
 * reports ready the join is still attempted so its own error can surface.
 */
async function waitForZoomReady(
  isInitialized: () => Promise<boolean>,
): Promise<void> {
  const deadline = Date.now() + ZOOM_READY_TIMEOUT_MS;

  while (Date.now() < deadline) {
    try {
      if (await isInitialized()) {
        return;
      }
    } catch {
      // The native module could not answer yet; keep polling.
    }

    await sleep(ZOOM_READY_POLL_MS);
  }
}

/*
 * Every live class shows the same thumbnail. It is served by the website
 * (frontend/public/images), so it can be replaced without an app update.
 */
const LIVE_CLASS_THUMBNAIL_URL =
  "https://www.nk1steducation.com/images/live-class-thumbnail.jpg";

function getErrorMessage(error: unknown): string {
  /*
   * The iOS bridge rejects every failed join with the bare text "fail", which
   * means nothing to a student.
   */
  if (error instanceof Error && error.message.trim().toLowerCase() === "fail") {
    return "Zoom could not open the classroom. Please try again in a moment.";
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Unable to join the live class. Please try again.";
}

/**
 * Zoom's microphone foreground service requires RECORD_AUDIO permission.
 *
 * Although students join muted, Zoom still requires microphone permission
 * to initialize and maintain meeting audio correctly.
 */
async function requestZoomAudioPermission(): Promise<boolean> {
  if (Platform.OS !== "android") {
    return true;
  }

  const permission = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;

  const alreadyGranted = await PermissionsAndroid.check(permission);

  if (alreadyGranted) {
    return true;
  }

  const result = await PermissionsAndroid.request(permission, {
    title: "Live class audio",
    message:
      "NK Education needs microphone access to connect Zoom classroom audio. You will enter the classroom muted.",
    buttonPositive: "Allow",
    buttonNegative: "Cancel",
  });

  return result === PermissionsAndroid.RESULTS.GRANTED;
}

const ZoomLiveClass: React.FC<Props> = ({ data, onClassUnavailable }) => {
  const zoom = useZoom();

  const [isLiveStarted, setIsLiveStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [joinMessage, setJoinMessage] = useState("");

  const isMountedRef = useRef(true);
  const joinInProgressRef = useRef(false);

  const thumbnailUrl = LIVE_CLASS_THUMBNAIL_URL;
  const [thumbnailFailed, setThumbnailFailed] = useState(false);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!data.startTime) {
      setIsLiveStarted(false);
      setTimeLeft("");
      return;
    }

    const calculateTime = () => {
      const startTime = new Date(data.startTime).getTime();

      if (Number.isNaN(startTime)) {
        setIsLiveStarted(false);
        setTimeLeft("");
        return;
      }

      const distance = startTime - Date.now();

      if (distance <= 0) {
        setIsLiveStarted(true);
        setTimeLeft("");
        return;
      }

      const hours = Math.floor(distance / (1000 * 60 * 60));

      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));

      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
      setIsLiveStarted(false);
    };

    calculateTime();

    const timer = setInterval(calculateTime, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [data.startTime]);

  const showError = (message: string) => {
    if (!isMountedRef.current) {
      return;
    }

    setJoinMessage("");

    Alert.alert("Unable to join class", message);
  };

  const showPermissionSettingsAlert = () => {
    Alert.alert(
      "Microphone permission required",
      "Zoom needs microphone permission to connect classroom audio. You will enter the meeting muted.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Open Settings",
          onPress: () => {
            Linking.openSettings().catch((error) => {
              console.error("[ZoomLiveClass] Could not open settings:", error);
            });
          },
        },
      ],
    );
  };

  const handleJoinClass = async () => {
    if (joinInProgressRef.current) {
      return;
    }

    if (!data._id) {
      showError("The live class information is incomplete.");
      return;
    }

    if (!zoom) {
      showError(
        "The Zoom classroom is not ready. Close and reopen the app, then try again.",
      );
      return;
    }

    joinInProgressRef.current = true;
    setIsJoining(true);
    setJoinMessage("Preparing your classroom...");

    try {
      /*
       * Request the permission before retrieving meeting data so Android
       * allows Zoom's microphone foreground service to start while the app
       * is visible.
       */
      const hasAudioPermission = await requestZoomAudioPermission();

      if (!hasAudioPermission) {
        showPermissionSettingsAlert();
        return;
      }

      if (isMountedRef.current) {
        setJoinMessage("Getting meeting information...");
      }

      const joinData = await getLiveClassJoinData(data._id);

      const meetingNumber = String(joinData.meetingNumber ?? "").replace(
        /\D/g,
        "",
      );

      if (!meetingNumber) {
        throw new Error(
          "The Zoom meeting number is unavailable. Please try again shortly.",
        );
      }

      if (meetingNumber.length < 9 || meetingNumber.length > 11) {
        throw new Error(
          "The Zoom meeting number received from the server is invalid.",
        );
      }

      const userName = String(joinData.userName ?? "").trim() || "Student";

      const password = String(joinData.password ?? "").trim();

      const registrantToken = String(joinData.tk ?? "").trim();

      if (isMountedRef.current) {
        setJoinMessage("Connecting classroom audio...");
      }

      await waitForZoomReady(zoom.isInitialized);

      const result = await zoom.joinMeeting({
        userName,
        meetingNumber,
        password,
        noAudio: false,
        noVideo: true,
        userType: 1,
        /*
         * Registration-only classes reject anyone without their personal
         * registrant token. The native SDKs take it in `webinarToken`, for
         * meetings as well as webinars.
         */
        ...(registrantToken && { webinarToken: registrantToken }),
      });

      /*
       * Only a non-zero number is a failure. The iOS bridge reports success
       * with Objective-C `resolve(0)`, where 0 is a nil object, so JavaScript
       * receives null/undefined rather than the number 0 that Android sends.
       * A real iOS failure rejects the promise and is handled in `catch`.
       */
      if (typeof result === "number" && result !== 0) {
        throw new Error(
          `Zoom could not join the classroom (code ${result}). Please try again.`,
        );
      }

      if (isMountedRef.current) {
        setJoinMessage("Opening Zoom classroom...");
      }
    } catch (error) {
      console.error("[ZoomLiveClass] Failed to join:", error);

      showError(getErrorMessage(error));

      if (error instanceof LiveClassJoinError && error.isClassUnavailable) {
        onClassUnavailable?.();
      }
    } finally {
      joinInProgressRef.current = false;

      if (isMountedRef.current) {
        setIsJoining(false);
      }
    }
  };

  return (
    <View className="overflow-hidden rounded-2xl border border-black/10 bg-black">
      {/*
       * The thumbnail sits on its own, uncovered. It used to be the card's
       * background under a dark gradient, the title, timer and button, which
       * left almost none of it visible on a phone.
       */}
      <View style={{ width: "100%", aspectRatio: 16 / 9 }}>
        {thumbnailFailed ? (
          <LinearGradient
            colors={["#1e1b4b", "#312e81", "#4338ca"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
        ) : (
          <RemoteImage
            source={{ uri: thumbnailUrl }}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
            priority="high"
            accessibilityIgnoresInvertColors
            onError={() => setThumbnailFailed(true)}
          />
        )}

        <View
          className={[
            "absolute left-3 top-3 flex-row items-center",
            "gap-x-2 rounded-full px-3 py-1.5",
            isLiveStarted ? "bg-red-600" : "bg-black/60",
          ].join(" ")}
        >
          <View
            className={[
              "h-2 w-2 rounded-full",
              isLiveStarted ? "bg-white" : "bg-white/70",
            ].join(" ")}
          />

          <Text className="text-xs font-saansSemiBold uppercase tracking-wider text-white">
            {isLiveStarted ? "Live" : "Scheduled"}
          </Text>
        </View>
      </View>

      <View className="items-center px-6 pb-7 pt-5">
        <Text
          numberOfLines={2}
          className="text-center text-2xl font-editorialLight capitalize tracking-tight text-white"
        >
          {data.title || "Live Class"}
        </Text>

        {!isLiveStarted ? (
          <View className="mt-4 items-center">
            <Text className="mb-1 text-xs font-saansSemiBold uppercase tracking-widest text-white/70">
              Starts In
            </Text>

            <View className="rounded-lg border border-white/15 bg-white/10 px-5 py-2">
              <Text className="font-saansSemiBold text-lg text-white">
                {timeLeft || "00h 00m 00s"}
              </Text>
            </View>

            <Text className="mt-3 max-w-[280px] text-center text-sm font-saansMedium text-white/80">
              You can join when the scheduled class begins.
            </Text>
          </View>
        ) : (
          <>
            <Text
              className="mt-2 max-w-[290px] text-center text-sm font-saansSemiBold text-white"
              style={{
                textShadowColor: "rgba(0,0,0,0.7)",
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 4,
              }}
            >
              Tap below to join and connect classroom audio.
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                isJoining ? "Joining live class" : "Join live class"
              }
              accessibilityHint="Opens the Zoom classroom with audio"
              accessibilityState={{
                disabled: isJoining,
                busy: isJoining,
              }}
              disabled={isJoining}
              onPress={handleJoinClass}
              className={[
                "mt-5 min-w-[170px] rounded-full",
                "border border-white bg-white px-7 py-3",
                isJoining ? "opacity-75" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              style={({ pressed }) => ({
                transform: [
                  {
                    scale: pressed && !isJoining ? 0.98 : 1,
                  },
                ],
                backgroundColor: pressed && !isJoining ? "#F3F4F6" : "#FFFFFF",
              })}
            >
              <View className="flex-row items-center justify-center gap-x-2">
                {isJoining ? (
                  <ActivityIndicator size="small" color="#111827" />
                ) : (
                  <MaterialIcons name="headset" size={19} color="#111827" />
                )}

                <Text className="text-sm font-saansSemiBold uppercase tracking-tight text-light-primary">
                  {isJoining ? "Joining..." : "Join Class"}
                </Text>
              </View>
            </Pressable>

            {isJoining && joinMessage ? (
              <Text
                accessibilityLiveRegion="polite"
                className="mt-2 text-center text-xs font-saansMedium text-white/75"
              >
                {joinMessage}
              </Text>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
};

export default ZoomLiveClass;
