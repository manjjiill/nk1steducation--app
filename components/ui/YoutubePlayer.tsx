import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { WebView } from "react-native-webview";
import { MaterialIcons } from "@expo/vector-icons";

type Props = {
  videoId: string;
  title?: string;
  height?: number;
  autoPlay?: boolean;
  muted?: boolean;
};

/** Where the position reached in a video is remembered. */
function positionKey(videoId: string) {
  return `video-position:${videoId}`;
}

/** If the player has not started by then, offer a retry instead of a black box. */
const PLAYER_READY_TIMEOUT_MS = 25000;

type PlayerMessage =
  | { type: "ready" }
  | { type: "error" }
  | { type: "time"; time: number; duration: number };

export default function YoutubePlayer({
  videoId,
  title,
  height = 220,
  autoPlay = true,
  muted = false,
}: Props) {
  const origin = "https://www.nk1steducation.com";
  const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`;

  const [youtubeTitle, setYoutubeTitle] = useState(title ?? "");

  /*
   * The second the video was left at. `null` until it has been read, because
   * the player page is built with it and must not be built twice.
   */
  const [startAt, setStartAt] = useState<number | null>(null);
  const [playerState, setPlayerState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  // Increased by "Try again" to load the player from scratch.
  const [reloadCount, setReloadCount] = useState(0);

  const lastSavedTimeRef = useRef(0);

  useEffect(() => {
    let isActive = true;

    setStartAt(null);

    AsyncStorage.getItem(positionKey(videoId))
      .then((saved) => {
        const seconds = Number(saved);

        if (isActive) {
          setStartAt(Number.isFinite(seconds) && seconds > 5 ? seconds : 0);
        }
      })
      .catch(() => {
        if (isActive) setStartAt(0);
      });

    return () => {
      isActive = false;
    };
  }, [videoId, reloadCount]);

  useEffect(() => {
    if (playerState !== "loading" || startAt === null) return;

    const timeout = setTimeout(
      () => setPlayerState("error"),
      PLAYER_READY_TIMEOUT_MS,
    );

    return () => clearTimeout(timeout);
  }, [playerState, startAt, reloadCount]);

  const handlePlayerMessage = (raw: string) => {
    let message: PlayerMessage;

    try {
      message = JSON.parse(raw) as PlayerMessage;
    } catch {
      return;
    }

    if (message.type === "ready") {
      setPlayerState("ready");
      return;
    }

    if (message.type === "error") {
      setPlayerState("error");
      return;
    }

    if (message.type !== "time") return;

    const { time, duration } = message;

    if (!Number.isFinite(time) || !Number.isFinite(duration) || duration <= 0) {
      return;
    }

    // Finished (or nearly): next time it starts from the beginning.
    if (duration - time < 15) {
      lastSavedTimeRef.current = 0;
      AsyncStorage.removeItem(positionKey(videoId)).catch(() => {});
      return;
    }

    if (Math.abs(time - lastSavedTimeRef.current) < 5) return;

    lastSavedTimeRef.current = time;
    AsyncStorage.setItem(positionKey(videoId), String(Math.floor(time))).catch(
      () => {},
    );
  };

  const retry = () => {
    setPlayerState("loading");
    setReloadCount((count) => count + 1);
  };

  useEffect(() => {
    setYoutubeTitle(title ?? "");
  }, [title]);

  useEffect(() => {
    if (title || !videoId) return;

    const fetchYoutubeTitle = async () => {
      try {
        const response = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(
            youtubeUrl,
          )}&format=json`,
        );

        if (!response.ok) return;

        const data = await response.json();

        if (data?.title) {
          setYoutubeTitle(data.title);
        }
      } catch (error) {
        console.warn("Failed to load YouTube title:", error);
      }
    };

    void fetchYoutubeTitle();
  }, [title, videoId, youtubeUrl]);

  const openInYoutube = async () => {
    const appUrl = `youtube://www.youtube.com/watch?v=${videoId}`;

    try {
      await Linking.openURL(appUrl);
    } catch {
      try {
        await Linking.openURL(youtubeUrl);
      } catch (error) {
        console.warn("Unable to open YouTube:", error);
        Alert.alert(
          "Unable to open YouTube",
          "Please try again to open this video.",
        );
      }
    }
  };

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0"
        />

        <link
          rel="stylesheet"
          href="https://cdn.plyr.io/3.7.8/plyr.css"
        />

        <style>
          html,
          body {
            margin: 0;
            padding: 0;
            width: 100%;
            height: 100%;
            overflow: hidden;
            background: #000;
          }

          .player-wrapper {
            width: 100%;
            height: 100vh;
            background: #000;
          }

          .plyr,
          .plyr__video-embed,
          .plyr__video-embed iframe {
            width: 100%;
            height: 100%;
          }

          .custom-seek-button {
            position: relative;
            display: inline-flex !important;
            align-items: center;
            justify-content: center;
            flex: 0 0 34px;
            width: 34px;
            height: 34px;
            min-width: 34px;
            min-height: 34px;
            margin: 0;
            padding: 0 !important;
            border: 0;
            border-radius: 4px;
            color: #fff;
            background: transparent;
            cursor: pointer;
            line-height: 1;
          }

          .custom-seek-button:hover,
          .custom-seek-button:focus-visible {
            background: var(
              --plyr-video-control-background-hover,
              #00b3ff
            );
          }

          .custom-seek-icon {
            position: absolute;
            top: 50%;
            left: 50%;
            width: 26px;
            height: 26px;
            display: block;
            transform: translate(-50%, -50%);
            fill: currentColor;
            pointer-events: none;
          }

          .custom-seek-number {
            position: absolute;
            top: 50%;
            left: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            transform: translate(-50%, -42%);
            color: #fff;
            font-family: Arial, sans-serif;
            font-size: 8px;
            font-weight: 700;
            line-height: 1;
            pointer-events: none;
          }
        </style>
      </head>

      <body>
        <div class="player-wrapper">
          <div
            id="player"
            data-plyr-provider="youtube"
            data-plyr-embed-id="${videoId}"
          ></div>
        </div>

        <script>
          function tellApp(message) {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify(message));
            }
          }
        </script>

        <script
          src="https://cdn.plyr.io/3.7.8/plyr.polyfilled.js"
          onerror="tellApp({ type: 'error' })"
        ></script>

        <script>
          document.addEventListener("DOMContentLoaded", function () {
            if (typeof Plyr === "undefined") {
              tellApp({ type: "error" });
              return;
            }

            window.player = new Plyr("#player", {
              autoplay: ${autoPlay ? "true" : "false"},
              muted: ${muted ? "true" : "false"},
              volume: 1,

              controls: [
                "play-large",
                "play",
                "progress",
                "current-time",
                "mute",
                "volume",
                "settings",
                "fullscreen"
              ],

              settings: ["speed"],
              speed: {
                selected: 1,
                options: [0.75, 1, 1.25, 1.5, 1.75, 2]
              },

              youtube: {
                noCookie: false,
                rel: 0,
                showinfo: 0,
                iv_load_policy: 3,
                modestbranding: 1,
                playsinline: 1
              }
            });

            function seekBy(seconds) {
              if (!window.player) return;

              const currentTime =
                Number(window.player.currentTime) || 0;

              const duration =
                Number(window.player.duration) || 0;

              let nextTime = Math.max(
                0,
                currentTime + seconds
              );

              if (duration > 0) {
                nextTime = Math.min(nextTime, duration);
              }

              window.player.currentTime = nextTime;
            }

            function createSeekButton(direction) {
              const isBackward =
                direction === "backward";

              const button =
                document.createElement("button");

              button.type = "button";
              button.className =
                "plyr__control custom-seek-button";

              button.setAttribute(
                "data-custom-seek",
                direction
              );

              button.setAttribute(
                "aria-label",
                isBackward
                  ? "Go back 5 seconds"
                  : "Go forward 5 seconds"
              );

              button.innerHTML = isBackward
                ? \`
                  <svg
                    class="custom-seek-icon"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 5V2L7.5 6.5 12 11V7C15.31 7 18 9.69 18 13C18 16.31 15.31 19 12 19C9.48 19 7.32 17.44 6.43 15.23L4.58 16C5.77 18.94 8.64 21 12 21C16.42 21 20 17.42 20 13C20 8.58 16.42 5 12 5Z"
                    />
                  </svg>

                  <span class="custom-seek-number">5</span>
                \`
                : \`
                  <svg
                    class="custom-seek-icon"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 5V2L16.5 6.5 12 11V7C8.69 7 6 9.69 6 13C6 16.31 8.69 19 12 19C14.52 19 16.68 17.44 17.57 15.23L19.42 16C18.23 18.94 15.36 21 12 21C7.58 21 4 17.42 4 13C4 8.58 7.58 5 12 5Z"
                    />
                  </svg>

                  <span class="custom-seek-number">5</span>
                \`;

              button.addEventListener(
                "click",
                function (event) {
                  event.preventDefault();
                  event.stopPropagation();

                  seekBy(isBackward ? -5 : 5);
                }
              );

              return button;
            }

            function addCustomSeekControls() {
              const controls =
                document.querySelector(
                  ".plyr__controls"
                );

              const playButton =
                controls?.querySelector(
                  '[data-plyr="play"]'
                );

              if (!controls || !playButton) {
                return;
              }

              controls
                .querySelectorAll(
                  "[data-custom-seek]"
                )
                .forEach(function (element) {
                  element.remove();
                });

              const backwardButton =
                createSeekButton("backward");

              const forwardButton =
                createSeekButton("forward");

              controls.insertBefore(
                backwardButton,
                playButton
              );

              playButton.insertAdjacentElement(
                "afterend",
                forwardButton
              );
            }

            var resumeAt = ${Math.floor(startAt ?? 0)};
            var hasResumed = resumeAt <= 0;

            // YouTube only accepts a seek once playback has begun.
            window.player.on("playing", function () {
              if (hasResumed) return;

              hasResumed = true;
              window.player.currentTime = resumeAt;
            });

            // Report the position so the app can remember it.
            window.player.on("timeupdate", function () {
              if (!hasResumed) return;

              tellApp({
                type: "time",
                time: window.player.currentTime,
                duration: window.player.duration
              });
            });

            window.player.on("error", function () {
              tellApp({ type: "error" });
            });

            window.player.on("ready", function () {
              tellApp({ type: "ready" });

              window.player.muted =
                ${muted ? "true" : "false"};

              window.player.volume = 1;

              addCustomSeekControls();

              ${
                autoPlay
                  ? `
                    window.player
                      .play()
                      .catch(function (error) {
                        console.log(
                          "Autoplay blocked:",
                          error
                        );
                      });
                  `
                  : ""
              }
            });
          });
        </script>
      </body>
    </html>
  `;

  return (
    <View>
      <View
        style={{
          width: "100%",
          height,
          overflow: "hidden",
          borderRadius: 16,
          backgroundColor: "#000",
        }}
      >
        {startAt !== null && playerState !== "error" ? (
        <WebView
          // A new key after "Try again" loads the player from scratch.
          key={reloadCount}
          onMessage={(event) => handlePlayerMessage(event.nativeEvent.data)}
          onError={() => setPlayerState("error")}
          source={{
            html,
            baseUrl: origin,
          }}
          javaScriptEnabled
          domStorageEnabled
          allowsFullscreenVideo
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          scrollEnabled={false}
          originWhitelist={["*"]}
          style={{
            flex: 1,
            backgroundColor: "#000",
          }}
        />
        ) : null}

        {playerState === "loading" ? (
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center bg-black"
          >
            <ActivityIndicator color="#fff" />

            <Text className="mt-3 text-sm font-saansMedium text-white/80">
              Loading video...
            </Text>
          </View>
        ) : null}

        {playerState === "error" ? (
          <View className="absolute inset-0 items-center justify-center bg-black px-6">
            <MaterialIcons name="wifi-off" size={32} color="#fff" />

            <Text className="mt-3 text-center text-sm font-saansMedium text-white">
              The video could not be loaded. Check your internet connection.
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Try again"
              onPress={retry}
              className="mt-4 rounded-full bg-white px-5 py-2.5 active:opacity-75"
            >
              <Text className="font-saansSemiBold text-sm text-black">
                Try again
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <View className="mt-4 rounded-2xl border border-black/[.06] bg-white px-4 py-4">
        <Text className="text-xl tracking-tight text-black/70">
          {youtubeTitle || "YouTube Video"}
        </Text>

        <Pressable
          onPress={openInYoutube}
          className="mt-[2.5rem] flex-row items-center justify-center gap-x-2 rounded-md bg-light-primary px-4 py-3.5"
        >
          <MaterialIcons name="open-in-new" size={18} color="#fff" />

          <Text className="text-sm font-saansSemiBold uppercase tracking-tight text-white">
            Play on YouTube
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
