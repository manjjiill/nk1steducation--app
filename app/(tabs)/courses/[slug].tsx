import NoResults from "../../../components/ui/NoResults";
import FolderCard from "../../../components/Cards/Folder";
import ContentCard from "../../../components/Cards/Content";
import RenderHTML from "react-native-render-html";
import {
  View,
  Pressable,
  ActivityIndicator,
  useWindowDimensions,
  Text,
} from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { useState } from "react";
import { PageBanner } from "../../../components/ui/PageBanner";
import { P } from "../../../components/ui/Typography";
import { BatchCard } from "../../../components/Cards/Batch";
import { getFolderColor } from "../../../utils";
import { useLocalSearchParams } from "expo-router";
import { useCourseDetail } from "../../../lib/api/course/course.hook";
import { RichText } from "../../../components/ui/RichText";

export default function CourseDetails() {
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<"subjects" | "batches">("batches");

  const { slug } = useLocalSearchParams<{ slug: string }>();

  const { course, isLoadingCourse } = useCourseDetail(slug);

  console.log(course, "hii");

  const isSubjects = tab === "subjects";

  if (isLoadingCourse) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator />
        <Text className="mt-3 font-saansMedium text-gray-500">
          Loading courses...
        </Text>
      </View>
    );
  }

  if (!course) {
    return (
      <View className="flex-1 bg-white items-center justify-center px-6">
        <NoResults
          icon={require("../../../assets/icons/3d/no-result.webp")}
          title="Course not found"
          description="The course you are looking for could not be found."
        />
      </View>
    );
  }

  const subjects = course.subjects ?? [];
  const batches = course.batches ?? [];

  return (
    <View className="bg-gray-50 flex-1">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-10"
      >
        <PageBanner
          title={course.name}
          subtitle="Explore course batches, subject and notes."
          backHref="/courses"
        />

        <View className="mx-5 mt-8 flex-row rounded-full bg-light-primary/10 p-1">
          <Pressable
            onPress={() => setTab("subjects")}
            className={`flex-1 rounded-full py-3 ${
              isSubjects ? "bg-light-primary" : ""
            }`}
          >
            <P
              className={`text-center font-saansSemiBold uppercase text-black/70 ${
                isSubjects ? "!text-white" : ""
              }`}
            >
              Subjects
            </P>
          </Pressable>

          <Pressable
            onPress={() => setTab("batches")}
            className={`flex-1 rounded-full py-3 ${
              !isSubjects ? "bg-light-primary" : ""
            }`}
          >
            <P
              className={`text-center font-saansSemiBold uppercase text-black/70 ${
                !isSubjects ? "!text-white" : ""
              }`}
            >
              Batches
            </P>
          </Pressable>
        </View>

        <View className="px-5 mt-[5rem]">
          {isSubjects ? (
            subjects.length > 0 ? (
              <View className="gap-y-4">
                {subjects.map((subject, index) => (
                  <FolderCard
                    key={subject._id}
                    title={subject.name}
                    color={getFolderColor(index)}
                  />
                ))}
              </View>
            ) : (
              <View className="py-12">
                <NoResults
                  icon={require("../../../assets/icons/3d/no-result.webp")}
                  title="No subjects found"
                  description="There are no subjects available for this course yet."
                />
              </View>
            )
          ) : batches.length > 0 ? (
            <View className="gap-y-[5rem]">
              {batches.map((batch) => (
                <BatchCard
                  key={batch._id}
                  batch={batch}
                  course={{
                    name: course.name,
                    slug: course.slug,
                  }}
                />
              ))}
            </View>
          ) : (
            <View className="py-12">
              <NoResults
                icon={require("../../../assets/icons/3d/no-result.webp")}
                title="No course found"
                description="There are no course found."
              />
            </View>
          )}
        </View>

        <View className="px-5 mt-[2.5rem] pb-[8rem]">
          <ContentCard title="Course Overview">
            <RichText
              html={course.description || "<p>No description available.</p>"}
            />
          </ContentCard>
        </View>
      </ScrollView>
    </View>
  );
}
