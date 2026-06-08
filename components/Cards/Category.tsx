import { Image, Pressable, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { H2, P } from "../ui/Typography";
import { Category } from "../../lib/api/category/category.type";

type CategoryCardProps = {
  category: Category;
};

export function CategoryCard({ category }: CategoryCardProps) {
  const courses = category.courses ?? [];

  return (
    <Pressable
      onPress={() => router.push(`/categories/${category.slug}` as any)}
      className="relative overflow-hidden rounded-xl border border-black/50 bg-white p-5 shadow-sm"
    >
      <View
        pointerEvents="none"
        style={{
          backgroundColor: category.color || "#F2F2F2",
          position: "absolute",
          borderRadius: 9999,
          width: 250,
          height: "auto",
          aspectRatio: 1 / 1,
          top: "50%",
          right: "-45%",
          transform: [{ translateY: -110 }],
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
            <View className="mt-4 mb-10 flex-row flex-wrap gap-1.5 gap-y-3.5">
              {courses.map((course) => (
                <Pressable
                  key={course._id}
                  onPress={(event) => {
                    event.stopPropagation();
                    router.push(`/courses/${course.slug}` as any);
                  }}
                  className="rounded-full border border-black/20 px-3.5 py-1"
                >
                  <P className="text-xs uppercase font-saansMedium text-black/80">
                    {course.name}
                  </P>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View className="flex-row items-center gap-2">
          <P className="font-saansMedium capitalize text-base text-black/80">
            Explore Category
          </P>

          <View className="h-8 w-12 items-center justify-center rounded-full bg-light-primary">
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </View>
        </View>
      </View>

      <View className="absolute right-[1.5rem] top-1/2 z-10 -translate-y-1/2 mt-[1rem]">
        {category.icon ? (
          <Image
            source={{ uri: category.icon }}
            className="h-[5rem] w-[5rem]"
            resizeMode="contain"
          />
        ) : null}
      </View>
    </Pressable>
  );
}
