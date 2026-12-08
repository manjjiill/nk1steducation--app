import React from "react";
import { ImageBackground, Text, View } from "react-native";
import { FontAwesome6, MaterialIcons } from "@expo/vector-icons";
const bg = require("../../../../assets/images/podium-background.webp");

export type LeaderboardUser = {
  id: string;
  rank: number;
  name: string;
  score: number;
  timeTakenSeconds: number;
  photo?: string | null;
};

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
};

const Avatar = ({ name }: { name: string }) => {
  return (
    <View className="h-16 w-16 items-center justify-center rounded-xl border-4 border-white/20 bg-white/10">
      <Text className="text-xl font-saansSemiBold uppercase text-white">
        {name.charAt(0)}
      </Text>
    </View>
  );
};

const PodiumCard = ({
  item,
  isFirst,
}: {
  item: LeaderboardUser;
  isFirst: boolean;
}) => {
  return (
    <View className={`w-1/3 items-center ${isFirst ? "mb-12 scale-110" : ""}`}>
      {isFirst ? (
        <FontAwesome6 name="crown" size={32} color="#FACC15" />
      ) : (
        <>
          <Text className="text-2xl font-saansSemiBold text-white/90">
            {item.rank}
          </Text>
          <View className="mb-2 h-0 w-0 border-l-[5px] border-r-[5px] border-t-[8px] border-l-transparent border-r-transparent border-t-white/50" />
        </>
      )}

      <Avatar name={item.name} />

      <Text className="mt-3 text-center text-base font-editorialRegular tracking-tighter text-white drop-shadow-xs">
        {item.name}
      </Text>

      <View className="mt-2.5 flex-row items-center gap-x-2">
        <MaterialIcons name="assignment-turned-in" size={14} color="#fff" />
        <Text className="text-xs uppercase font-saansSemiBold tracking-tight text-white/80">
          {item.score} Marks
        </Text>
      </View>

      <View className="mt-1 flex-row items-center gap-x-2">
        <FontAwesome6 name="clock" size={12} color="#fff" />
        <Text className="text-xs uppercase font-saansSemiBold tracking-tighter text-white/80">
          {formatDuration(item.timeTakenSeconds)}
        </Text>
      </View>
    </View>
  );
};

const LeaderboardPodium = ({ users }: { users: LeaderboardUser[] }) => {
  const podium = users.slice(0, 3);

  if (!podium.length) return null;

  return (
    <ImageBackground
      source={bg}
      resizeMode="cover"
      className="min-h-[250px] justify-end overflow-hidden rounded-3xl bg-light-primary px-1 pb-[3.5rem] pt-[4rem]"
    >
      <View className="absolute inset-0 bg-black/20 rounded-3xl" />

      <View className="flex-row items-end justify-center relative z-10">
        {[podium[1], podium[0], podium[2]].map((item, index) => {
          if (!item) return <View key={index} className="w-1/3" />;

          return (
            <PodiumCard key={item.id} item={item} isFirst={item.rank === 1} />
          );
        })}
      </View>
    </ImageBackground>
  );
};

export default LeaderboardPodium;
