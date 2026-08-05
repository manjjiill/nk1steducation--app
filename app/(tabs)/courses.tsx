import { View, ScrollView, ActivityIndicator } from "react-native";
import { PageBanner } from "../../components/ui/PageBanner";
import { CourseCard } from "../../components/Cards/Course";
import { useCourses } from "../../lib/api/course/course.hook";
import NoResults from "../../components/ui/NoResults";
import { PullToRefresh } from "@/components/ui/PullToRefresh";

export default function Courses() {
  const { courses, isLoadingCourses, refetchCourses } = useCourses();

  const handleRefresh = async () => {
    await refetchCourses?.();
  };

  return (
    <View className="bg-white flex-1">
      <PullToRefresh
        onRefresh={handleRefresh}
        contentContainerClassName="pb-10 flex-grow"
      >
        <PageBanner
          title="Courses"
          subtitle="Explore all available courses and start learning today"
          backHref={"/"}
        />

        {isLoadingCourses ? (
          <View className="items-center justify-center py-16">
            <ActivityIndicator size="large" />
          </View>
        ) : courses.length === 0 ? (
          <View className="py-16">
            <NoResults
              icon={require("../../assets/icons/3d/no-result.webp")}
              title="No courses found"
              description="There are no courses available right now. Please check again later."
            />
          </View>
        ) : (
          <View className="items-center mt-6 gap-6 pb-[7.5rem]">
            {courses.map((course) => (
              <View key={course._id} className="w-[90%]">
                <CourseCard course={course} />
              </View>
            ))}
          </View>
        )}
      </PullToRefresh>
    </View>
  );
}
