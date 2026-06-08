import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ImageBackground,
  Pressable,
  Text,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useZoom } from "@zoom/meetingsdk-react-native";
import { LiveClass } from "../../../../lib/api/batch/batch.type";
import { getYoutubeVideoId } from "../../../../utils";
import { getLiveClassJoinData } from "../../../../lib/api/liveClass/liveClass.api";

type Props = {
  data: LiveClass;
};

function getYoutubeThumbnail(url?: string) {
  const videoId = getYoutubeVideoId(url);

  if (!videoId) return null;

  return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
}

const ZoomLiveClass: React.FC<Props> = ({ data }) => {
  const zoom = useZoom();

  const [isLiveStarted, setIsLiveStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState("");
  const [isJoining, setIsJoining] = useState(false);

  const thumbnailUrl = useMemo(
    () => getYoutubeThumbnail(data.youtubeUrl),
    [data.youtubeUrl],
  );

  useEffect(() => {
    if (!data.startTime) return;

    const calculateTime = () => {
      const now = new Date().getTime();
      const start = new Date(data.startTime).getTime();
      const distance = start - now;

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

    return () => clearInterval(timer);
  }, [data.startTime]);

  const handleJoinClass = async () => {
    try {
      setIsJoining(true);

      const joinData = await getLiveClassJoinData(data._id);

      console.log("ZOOM JOIN DATA:", joinData);

      if (!joinData?.meetingNumber) {
        console.log("Invalid Zoom join data:", joinData);
        return;
      }

      const meetingNumber = String(joinData.meetingNumber).replace(/\s/g, "");

      console.log("JOINING ZOOM MEETING:", {
        meetingNumber,
        userName: joinData.userName,
        hasPassword: Boolean(joinData.password),
      });

      await zoom.joinMeeting({
        userName: joinData.userName || "Student",
        meetingNumber,
        password: joinData.password || "",
        userType: 1,

        // Viewer-style live class
        noAudio: true,
        noVideo: true,
      } as any);

      console.log("ZOOM JOIN CALLED");
    } catch (error) {
      console.log("JOIN ZOOM MEETING ERROR:", error);
    } finally {
      // Important:
      // Zoom opens its own native screen.
      // Do not keep React stuck on "Joining live class..."
      setIsJoining(false);
    }
  };

  return (
    <View className="overflow-hidden rounded-2xl border border-black/10 bg-black">
      <ImageBackground
        source={thumbnailUrl ? { uri: thumbnailUrl } : undefined}
        className="h-[220px] w-full items-center justify-center"
        resizeMode="cover"
      >
        <View className="absolute inset-0 bg-black/50" />

        <View className="absolute left-2 top-2 flex-row items-center gap-x-2 rounded-full bg-red-600 px-3 py-1.5">
          <View className="h-2 w-2 rounded-full bg-white" />

          <Text className="text-xs font-saansSemiBold uppercase tracking-wider text-white">
            Live
          </Text>
        </View>

        <View className="z-10 items-center px-6">
          <View className="mb-4 h-12 w-12 items-center justify-center rounded-full bg-light-primary">
            <MaterialIcons
              name={isLiveStarted ? "live-tv" : "timer"}
              size={26}
              color="#fff"
            />
          </View>

          <Text
            numberOfLines={2}
            className="text-center text-xl font-saansSemiBold tracking-tight text-white"
          >
            {data.title || "Live Class"}
          </Text>

          {!isLiveStarted ? (
            <View className="mt-5 items-center">
              <Text className="mb-1 text-xs font-saansSemiBold uppercase tracking-widest text-white/70">
                Starts In
              </Text>

              <View className="rounded-lg border border-white/15 bg-white/10 px-5 py-2">
                <Text className="font-saansSemiBold text-lg text-white">
                  {timeLeft || "00h 00m 00s"}
                </Text>
              </View>

              <Text className="mt-4 max-w-[280px] text-center text-sm font-saansMedium text-white/85">
                Please wait for the scheduled live class time.
              </Text>
            </View>
          ) : (
            <>
              <Text className="mt-3 max-w-[280px] text-center text-sm font-saansMedium text-white/85">
                Your live class will open in the Zoom classroom screen.
              </Text>

              <Pressable
                disabled={isJoining}
                onPress={handleJoinClass}
                className="mt-6 rounded-full border border-white px-7 py-3 disabled:opacity-70"
              >
                {isJoining ? (
                  <View className="flex-row items-center gap-x-2">
                    <ActivityIndicator color="#fff" />

                    <Text className="text-sm font-saansSemiBold uppercase tracking-tight text-white">
                      Joining...
                    </Text>
                  </View>
                ) : (
                  <Text className="text-sm font-saansSemiBold uppercase tracking-tight text-white">
                    Join Class
                  </Text>
                )}
              </Pressable>
            </>
          )}
        </View>
      </ImageBackground>
    </View>
  );
};

export default ZoomLiveClass;
