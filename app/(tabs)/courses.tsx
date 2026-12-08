import { View, ActivityIndicator } from "react-native";
import { PageBanner } from "../../components/ui/PageBanner";
import { CourseCard } from "../../components/Cards/Course";
import { useCourses } from "../../lib/api/course/course.hook";
import NoResults from "../../components/ui/NoResults";
import { PullToRefreshFlatList } from "@/components/ui/PullToRefresh";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Courses() {
  const insets = useSafeAreaInsets();
  const { courses, isLoadingCourses, errorCourses, refetchCourses } =
    useCourses();

  return (
    <View className="bg-white flex-1">
      <PullToRefreshFlatList
        data={courses}
        keyExtractor={(course) => course._id}
        renderItem={({ item: course }) => (
          <View className="mb-6 items-center">
            <View className="w-[90%]">
              <CourseCard course={course} />
            </View>
          </View>
        )}
        minimumRefreshDurationMs={1100}
        indicatorTopOffset={insets.top + 10}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 160,
          flexGrow: courses.length ? undefined : 1,
        }}
        ListHeaderComponent={
          <View>
            <PageBanner
              title="Courses"
              subtitle="Explore all available courses and start learning today"
              backHref={"/"}
            />

            {courses.length > 0 ? <View className="h-6" /> : null}
          </View>
        }
        ListEmptyComponent={
          isLoadingCourses ? (
            <View className="items-center justify-center py-16">
              <ActivityIndicator size="large" />
            </View>
          ) : errorCourses ? (
            <View className="py-16">
              <NoResults
                icon={require("../../assets/icons/3d/no-result.webp")}
                title="Could not load courses"
                description="Check your internet connection and try again."
                actionLabel="Try again"
                onAction={() => void refetchCourses()}
              />
            </View>
          ) : (
            <View className="py-16">
              <NoResults
                icon={require("../../assets/icons/3d/no-result.webp")}
                title="No courses found"
                description="There are no courses available right now. Please check again later."
              />
            </View>
          )
        }
      />
    </View>
  );
}
