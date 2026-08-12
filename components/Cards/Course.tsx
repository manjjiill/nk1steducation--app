import { Pressable, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useCallback, useMemo } from "react";
import { H2 } from "../ui/Typography";
import type { CourseListItem } from "../../lib/api/course/course.type";
import { getCourseGradient } from "../../constants/gradients";
import { useScrollSafePress } from "@/hooks/useScrollSafePress";

type Props = {
  course: CourseListItem;
};

export function CourseCard({ course }: Props) {
  const router = useRouter();

  const gradient = useMemo(
    () => getCourseGradient(`${course._id}-${course.slug}`),
    [course._id, course.slug],
  );

  const navigateToCourse = useCallback(() => {
    router.push(`/courses/${course.slug}` as any);
  }, [course.slug, router]);

  const { onTouchStart, onTouchMove, onPress } =
    useScrollSafePress(navigateToCourse);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${course.name} course`}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onPress={onPress}
      className="w-full overflow-hidden rounded-2xl"
      style={({ pressed }) => ({
        opacity: pressed ? 0.94 : 1,

        transform: [
          {
            scale: pressed ? 0.985 : 1,
          },
        ],
      })}
    >
      <View className="aspect-video w-full overflow-hidden rounded-2xl border border-black/10">
        <LinearGradient
          colors={gradient.colors}
          start={gradient.start}
          end={gradient.end}
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {/* Decorative overlays */}
          <View
            className="absolute -right-14 -top-16 h-44 w-44 rounded-full"
            style={{
              backgroundColor: "rgba(255,255,255,0.10)",
            }}
          />

          <View
            className="absolute -bottom-20 -left-12 h-48 w-48 rounded-full"
            style={{
              backgroundColor: "rgba(0,0,0,0.08)",
            }}
          />

          <H2
            className="mx-auto w-[82%] text-center text-3xl font-editorialRegular text-white"
            style={{
              lineHeight: 40,

              textShadowColor: "rgba(0,0,0,0.28)",

              textShadowOffset: {
                width: 0,
                height: 2,
              },

              textShadowRadius: 4,
            }}
          >
            {course.name}
          </H2>
        </LinearGradient>
      </View>
    </Pressable>
  );
}
