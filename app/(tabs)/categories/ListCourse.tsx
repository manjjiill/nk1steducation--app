import React from "react";
import NoResults from "@/components/ui/NoResults";
import { BatchCard } from "@/components/Cards/Batch";
import { CourseWithBatches } from "@/lib/api/category/category.type";
import { Text, View } from "react-native";

type Props = {
  courses: CourseWithBatches[];
};

const ListCourse: React.FC<Props> = ({ courses }) => {
  if (!courses.length) {
    return (
      <View className="px-4 mt-6">
        <NoResults
          icon={require("@/assets/icons/3d/no-result.webp")}
          title="No course found"
        />
      </View>
    );
  }

  return (
    <View className="mt-[2.5rem] px-4 gap-[7.5rem] pb-[7.5rem]">
      {courses.map((course) => {
        const courseInfo = {
          _id: course._id,
          name: course.name,
          slug: course.slug,
          title: course.title,
        };

        return (
          <View key={String(course._id)}>
            <Text className="!text-3xl tracking-tight text-dark-primary mb-[2.75rem] font-editorialMedium">
              {course.name}
            </Text>

            {course.batches?.length ? (
              <View className="gap-[5rem]">
                {course.batches.map((batch) => (
                  <BatchCard
                    key={String(batch._id)}
                    batch={{
                      ...batch,
                      course: courseInfo,
                    }}
                  />
                ))}
              </View>
            ) : (
              <NoResults
                icon={require("@/assets/icons/3d/no-result.webp")}
                title="No batches found"
                description="No batches found in this course."
              />
            )}
          </View>
        );
      })}
    </View>
  );
};

export default ListCourse;
