import React from "react";
import WebinarGirl from "../../../../assets/images/webinar-girl.svg";
import HappyStudents from "../../../../assets/images/happy-students.svg";
import Sad from "../../../../assets/images/sad.svg";
import { Text, View } from "react-native";
import { ExamAccessState } from "./Tabs";

type Props = {
  state: ExamAccessState;
};

const content = {
  can_give_exam: {
    title: "You can give this exam",
    description: "Start the exam when you are ready.",
  },
  already_gave_exam: {
    title: "Exam already submitted",
    description: "You have already completed this exam. View your report.",
  },
  exam_unavailable: {
    title: "Exam unavailable",
    description: "This exam is not available right now. Please check later.",
  },
} as const;

const ExamStateCard: React.FC<Props> = ({ state }) => {
  const item = content[state];

  return (
    <View className="rounded-2xl bg-light-primary/10 overflow-hidden">
      {state === "can_give_exam" && (
        <View className="w-full aspect-[16/9] items-center justify-center">
          <WebinarGirl
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid meet"
          />
        </View>
      )}

      {state === "already_gave_exam" && (
        <View className="w-full aspect-[16/9] items-center justify-center">
          <HappyStudents
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid meet"
          />
        </View>
      )}

      {state === "exam_unavailable" && (
        <View className="w-full aspect-[16/9] items-center justify-center">
          <Sad width="100%" height="100%" preserveAspectRatio="xMidYMid meet" />
        </View>
      )}

      <View className="px-5 py-6 items-center">
        <Text className="text-2xl font-editorialRegular tracking-tight text-light-primary text-center">
          {item.title}
        </Text>

        <Text className="mt-2 text-sm font-saansRegular text-gray-700 text-center leading-5">
          {item.description}
        </Text>
      </View>
    </View>
  );
};

export default ExamStateCard;
