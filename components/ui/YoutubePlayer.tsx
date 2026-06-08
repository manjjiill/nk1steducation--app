import React, { useEffect, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { MaterialIcons } from "@expo/vector-icons";

type Props = {
  videoId: string;
  title?: string;
  height?: number;
  autoPlay?: boolean;
  muted?: boolean;
};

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

        const data = await response.json();

        if (data?.title) {
          setYoutubeTitle(data.title);
        }
      } catch (error) {
        console.log("FETCH YOUTUBE TITLE ERROR:", error);
      }
    };

    fetchYoutubeTitle();
  }, [title, videoId, youtubeUrl]);

  const openInYoutube = async () => {
    const appUrl = `youtube://www.youtube.com/watch?v=${videoId}`;
    const webUrl = youtubeUrl;

    try {
      const canOpenApp = await Linking.canOpenURL(appUrl);

      if (canOpenApp) {
        await Linking.openURL(appUrl);
        return;
      }

      await Linking.openURL(webUrl);
    } catch (error) {
      console.log("OPEN YOUTUBE ERROR:", error);
    }
  };

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />

        <link rel="stylesheet" href="https://cdn.plyr.io/3.7.8/plyr.css" />

        <style>
          html, body {
            margin: 0;
            padding: 0;
            background: #000;
            width: 100%;
            height: 100%;
            overflow: hidden;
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

        <script src="https://cdn.plyr.io/3.7.8/plyr.polyfilled.js"></script>

        <script>
          document.addEventListener("DOMContentLoaded", function () {
            const player = new Plyr("#player", {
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
                "fullscreen"
              ],
              youtube: {
                noCookie: false,
                rel: 0,
                showinfo: 0,
                iv_load_policy: 3,
                modestbranding: 1,
                playsinline: 1
              }
            });

            player.on("ready", function () {
              player.muted = ${muted ? "true" : "false"};
              player.volume = 1;

              ${
                autoPlay
                  ? `
                    player.play().catch(function(error) {
                      console.log("Autoplay with audio blocked:", error);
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
        <WebView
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
      </View>

      <View className="mt-4 rounded-2xl border border-black/[.06] bg-white px-4 py-4">
        <Text className="text-xl tracking-tight text-black/70">
          {youtubeTitle || "YouTube Video"}
        </Text>

        <Pressable
          onPress={openInYoutube}
          className="flex-row items-center mt-[2.5rem] justify-center gap-x-2 rounded-md bg-light-primary px-4 py-3.5"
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
