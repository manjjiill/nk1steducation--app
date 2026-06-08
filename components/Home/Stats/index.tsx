import React from "react";
import { Image, Pressable, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "../../../lib/api/auth/auth.hook";
import { H2, H3, P } from "../../ui/Typography";
import { Button } from "../../ui/Button";

const STATS = [
  {
    number: "10K+",
    name: "Students",
    color: "#F4E8FF",
    icon: require("../../../assets/images/stats/happy-student.webp"),
  },
  {
    number: "50+",
    name: "Courses",
    color: "#E8F7FF",
    icon: require("../../../assets/images/stats/mock-test.webp"),
  },
  {
    number: "100+",
    name: "Teachers",
    color: "#FFF4E2",
    icon: require("../../../assets/images/stats/video-lecture.webp"),
  },
  {
    number: "95%",
    name: "Success Rate",
    color: "#EFFFF0",
    icon: require("../../../assets/images/stats/practice-paper.webp"),
  },
];

export default function Stats() {
  const { user } = useAuth();

  return (
    <View className="w-[90%] self-center">
      <View className="items-center mb-8">
        <H2 className="text-center font-editorialRegular">
          A Platform Trusted by Students
        </H2>

        <P className="mt-3 text-center text-black/70">
          Nk 1st Education aims to transform not just through words, but provide
          results with numbers!
        </P>
      </View>

      <View className="flex-row flex-wrap gap-4">
        {STATS.map((item, index) => (
          <Pressable
            key={index}
            className="w-[47.5%] aspect-square rounded-xl px-4 pt-[3.5rem] pb-[3.5rem] items-center justify-center overflow-hidden"
            style={{ backgroundColor: item.color }}
          >
            <View className="items-center z-10 translate-y-[-1.5rem]">
              <H3 className="text-[2.5rem] leading-[3rem] font-editorialRegular text-center tracking-tighter">
                {item.number}
              </H3>

              <P className="text-center text-base font-saansRegular tracking-tight text-black/70">
                {item.name}
              </P>
            </View>

            <Image
              source={item.icon}
              className="absolute bottom-[0rem] w-[110%] h-[70%]"
              resizeMode="contain"
            />
          </Pressable>
        ))}
      </View>

      <View className="items-center pt-[2.5rem] mb-[5rem]">
        <Button
          title={user ? "Explore Courses" : "Get Started"}
          className="px-8"
          onPress={() => router.push(user ? "/courses" : "/register")}
        />
      </View>
    </View>
  );
}
