import React from "react";
import { Text, View } from "react-native";
import { FontAwesome6, MaterialIcons } from "@expo/vector-icons";
import { LeaderboardUser } from "./LeaderboardPodium";

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
};

const LeaderboardCard = ({ item }: { item: LeaderboardUser }) => {
  return (
    <View className="relative overflow-hidden rounded-xl border border-black/10 bg-white">
      <View className="absolute right-[-5rem] top-1/2 h-[10rem] w-[10rem] -translate-y-1/2 items-start justify-center rounded-full bg-light-accent">
        <View className="ml-[1.25rem] h-[4rem] w-[4rem] items-center justify-center">
          <Text className="text-center text-2xl font-saansSemiBold text-white">
            {item.rank}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-x-4 pr-16 p-4">
        <View className="h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-black/10 bg-light-primary/10">
          <Text className="text-2xl font-saansSemiBold uppercase text-light-primary">
            {item.name.charAt(0)}
          </Text>
        </View>

        <View className="flex-1">
          <Text className="text-lg font-editorialRegular drop-shadow-xs tracking-tight text-light-primary">
            {item.name}
          </Text>

          <View className="mt-2 flex-row flex-wrap gap-x-3">
            <View className="flex-row items-center gap-x-2">
              <FontAwesome6 name="clock" size={10} color="#111827" />
              <Text className="text-xs uppercase font-saansSemiBold tracking-tight text-black/80">
                {formatDuration(item.timeTakenSeconds)}
              </Text>
            </View>

            <View className="flex-row items-center gap-x-2">
              <MaterialIcons
                name="assignment-turned-in"
                size={12}
                color="#111827"
              />
              <Text className="text-xs uppercase font-saansSemiBold tracking-tight text-black/80">
                {item.score} Marks
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

export default LeaderboardCard;
