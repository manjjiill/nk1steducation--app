import React from "react";
import { Image, View, Text } from "react-native";
import { P } from "../../ui/Typography";

const PILL_COLORS = ["#7c3aed", "#ec4899", "#22c55e", "#f59e0b", "#3b82f6"];

type PillProps = {
  title: string;
  color: string;
  rotate?: string;
  x?: number;
  y?: number;
};

const CTACard = () => {
  const Pill = ({ title, color, rotate = "0deg", x = 0, y = 0 }: PillProps) => {
    return (
      <View
        style={{
          position: "absolute",
          backgroundColor: color,
          borderRadius: 999,
          paddingHorizontal: 25,
          paddingVertical: 10,
          transform: [{ translateX: x }, { translateY: y }, { rotate }],
        }}
      >
        <Text className="text-white text-2xl font-saansMedium tracking-tighter">
          {title}
        </Text>
      </View>
    );
  };

  return (
    <View className="w-full mb-[7.5rem]">
      <View className="flex flex-col mb-[2.5rem]">
        <P className="!text-[2.5rem] !text-center !leading-[1.25] !font-editorialLight ">
          The Future of
        </P>
        <P className="!text-[2.5rem] !text-light-primary !text-center !leading-[1.25] !font-editorialRegular">
          Nepal's Education
        </P>
      </View>

      <View className="w-full h-[4rem] relative">
        <Pill
          title="Entrance"
          color={PILL_COLORS[0]}
          rotate="10deg"
          x={35}
          y={0}
        />
        <Pill
          title="Exams"
          color={PILL_COLORS[1]}
          rotate="10deg"
          x={250}
          y={5}
        />
      </View>

      <View className="w-full h-[5rem] relative -mb-[3rem] z-10">
        <Pill
          title="Live Classes"
          color={PILL_COLORS[2]}
          rotate="6deg"
          x={-25}
          y={6}
        />
        <Pill
          title="Notes"
          color={PILL_COLORS[3]}
          rotate="-10deg"
          x={170}
          y={10}
        />
        <Pill
          title="Batches"
          color={PILL_COLORS[4]}
          rotate="-20deg"
          x={310}
          y={10}
        />
      </View>

      <View className="w-full h-auto aspect-square overflow-hidden">
        <Image
          source={require("../../../assets/images/narendra.webp")}
          className="w-full h-full"
          resizeMode="cover"
        />
      </View>
    </View>
  );
};

export default CTACard;
