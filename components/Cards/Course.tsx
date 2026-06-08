import { View, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { H2 } from "../ui/Typography";
import { useMemo } from "react";
import { getRandomGradient } from "../../constants/gradients";
import { CourseListItem } from "../../lib/api/course/course.type";

type Props = {
  course: CourseListItem;
};

export function CourseCard({ course }: Props) {
  const router = useRouter();

  const gradient = useMemo(() => getRandomGradient(), []);

  return (
    <Pressable
      onPress={() => router.push(`/courses/${course.slug}` as any)}
      className="w-full rounded-xl"
    >
      <View className="aspect-video w-full overflow-hidden rounded-xl border border-black/60">
        <LinearGradient
          colors={gradient.colors}
          start={gradient.start}
          end={gradient.end}
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <H2 className="w-[80%] mx-auto leading-[1.35] text-center font-editorialRegular text-3xl text-black/90">
            {course.name}
          </H2>
        </LinearGradient>
      </View>
    </Pressable>
  );
}
