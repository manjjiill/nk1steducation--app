import { Pressable, View } from "react-native";

import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { H2, P } from "../ui/Typography";

import { useScrollSafePress } from "@/hooks/useScrollSafePress";

import type { Category } from "../../lib/api/category/category.type";
import RemoteImage from "../ui/RemoteImage";

type CategoryCardProps = {
  category: Category;
};

type CategoryCourse = NonNullable<Category["courses"]>[number];

function CourseChip({ course }: { course: CategoryCourse }) {
  const coursePress = useScrollSafePress((event) => {
    /*
     * Prevent the parent category card from
     * receiving the course press.
     */
    event.stopPropagation();

    router.push(`/courses/${course.slug}` as any);
  });

  return (
    <Pressable
      onTouchStart={coursePress.onTouchStart}
      onTouchMove={coursePress.onTouchMove}
      onPress={coursePress.onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${course.name}`}
      className="rounded-full border border-black/20 px-3.5 py-1"
      style={({ pressed }) => ({
        opacity: pressed && !coursePress.didMove.current ? 0.7 : 1,
      })}
    >
      <P className="text-xs font-saansMedium uppercase text-black/80">
        {course.name}
      </P>
    </Pressable>
  );
}

export function CategoryCard({ category }: CategoryCardProps) {
  const courses = category.courses ?? [];

  const categoryPress = useScrollSafePress(() => {
    router.push(`/categories/${category.slug}` as any);
  });

  return (
    <Pressable
      onTouchStart={categoryPress.onTouchStart}
      onTouchMove={categoryPress.onTouchMove}
      onPress={categoryPress.onPress}
      accessibilityRole="button"
      accessibilityLabel={`Explore ${category.name} category`}
      className="relative overflow-hidden rounded-xl border border-black/50 bg-white p-5 shadow-sm"
      style={({ pressed }) => ({
        opacity: pressed && !categoryPress.didMove.current ? 0.96 : 1,

        transform: [
          {
            scale: pressed && !categoryPress.didMove.current ? 0.99 : 1,
          },
        ],
      })}
    >
      <View
        pointerEvents="none"
        style={{
          backgroundColor: category.color || "#F2F2F2",

          position: "absolute",
          borderRadius: 9999,

          width: 250,
          height: "auto",

          aspectRatio: 1,

          top: "50%",
          right: "-45%",

          transform: [
            {
              translateY: -110,
            },
          ],
        }}
      />

      <View className="relative z-10 min-h-[12rem] w-[60%] justify-between">
        <View>
          <H2
            numberOfLines={1}
            className="text-[22px] font-editorialRegular leading-7 text-black/80"
          >
            {category.name}
          </H2>

          {courses.length > 0 && (
            <View className="mb-10 mt-4 flex-row flex-wrap gap-1.5 gap-y-3.5">
              {courses.map((course) => (
                <CourseChip key={course._id} course={course} />
              ))}
            </View>
          )}
        </View>

        <View className="flex-row items-center gap-2">
          <P className="font-saansMedium text-base capitalize text-black/80">
            Explore Category
          </P>

          <View className="h-8 w-12 items-center justify-center rounded-full bg-light-primary">
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </View>
        </View>
      </View>

      <View className="absolute right-6 top-1/2 z-10 mt-4 -translate-y-1/2">
        {category.icon ? (
          <RemoteImage
            source={{
              uri: category.icon,
            }}
            className="h-20 w-20"
            resizeMode="contain"
            resizeMethod="resize"
          />
        ) : null}
      </View>
    </Pressable>
  );
}
