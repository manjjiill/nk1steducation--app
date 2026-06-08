import React from "react";
import { Image, Text, View, ImageSourcePropType } from "react-native";

interface Props {
  participants: Participant[];
  totalParticipants: number;
}

export type Participant = {
  id: string;
  avatar: ImageSourcePropType;
};

export default function ParticipantsStack({
  participants,
  totalParticipants,
}: Props) {
  const visibleParticipants = participants.slice(0, 3);

  const extraCount = Math.max(
    totalParticipants - visibleParticipants.length,
    0,
  );

  return (
    <View className="flex-row items-center">
      {visibleParticipants.map((participant, index) => (
        <View
          key={participant.id}
          className="w-[38px] h-[38px] rounded-full overflow-hidden bg-[#DDD] border border-black/50"
          style={{ marginLeft: index === 0 ? 0 : -10 }}
        >
          <Image
            source={participant.avatar}
            className="w-full h-full"
            resizeMode="cover"
          />
        </View>
      ))}

      {extraCount > 0 ? (
        <View
          className="w-[38px] h-[38px] rounded-full items-center justify-center bg-[#111]"
          style={{
            marginLeft: visibleParticipants.length ? -10 : 0,
          }}
        >
          <Text className="text-white text-[10px] font-bold">
            +{extraCount}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
