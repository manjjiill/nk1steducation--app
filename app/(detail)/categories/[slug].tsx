import NoResults from "@/components/ui/NoResults";
import { PageBanner } from "@/components/ui/PageBanner";
import TabItems from "@/components/ui/TabItems";
import { useSingleCategory } from "@/lib/api/category/category.hook";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import ListCourse from "./ListCourse";
import { usePublicCourse } from "@/lib/api/course/course.hook";
import RemoteImage from "../../../components/ui/RemoteImage";

const SingleCategory = () => {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { width } = useWindowDimensions();

  const [bannerHeight, setBannerHeight] = useState<number | null>(null);
  const [activeCourseSlug, setActiveCourseSlug] = useState("all_courses");

  useEffect(() => {
    setActiveCourseSlug("all_courses");
  }, [slug]);

  const isAllCourses = activeCourseSlug === "all_courses";

  const {
    category,
    courses,
    isLoadingCategory,
    errorCategory,
    refetchCategory,
  } = useSingleCategory(slug);
  const { data: courseData, isLoading: isLoadingPublicCourse } =
    usePublicCourse(activeCourseSlug, !isAllCourses);

  const tabItems = useMemo(() => {
    return [
      {
        id: "all_courses",
        label: "All",
      },
      ...courses.map((course) => ({
        id: String(course.slug),
        label: course.name,
      })),
    ];
  }, [courses]);

  useEffect(() => {
    if (!category?.banner) return;

    Image.getSize(
      category.banner,
      (imageWidth, imageHeight) => {
        const calculatedHeight = width * (imageHeight / imageWidth);
        setBannerHeight(calculatedHeight);
      },
      () => {
        setBannerHeight(192);
      },
    );
  }, [category?.banner, width]);

  if (isLoadingCategory) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!category && errorCategory) {
    return (
      <View className="flex-1 bg-white items-center justify-center px-6">
        <NoResults
          icon={require("../../../assets/icons/3d/no-result.webp")}
          title="Could not load this page"
          description="Check your internet connection and try again."
          actionLabel="Try again"
          onAction={() => void refetchCategory()}
        />
      </View>
    );
  }

  if (!category) {
    return (
      <View className="flex-1 bg-white items-center justify-center px-6">
        <NoResults
          icon={require("../../../assets/icons/3d/no-result.webp")}
          title="Course not found"
          description="The category you are looking for could not be found."
        />
      </View>
    );
  }

  return (
    <View className="bg-gray-50 flex-1">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-10"
      >
        <PageBanner
          title={category.name}
          subtitle={category.title}
          backHref="/"
        />

        {category.banner && bannerHeight ? (
          <RemoteImage
            source={{ uri: category.banner }}
            style={{
              width: "100%",
              height: bannerHeight,
            }}
            resizeMode="contain"
          />
        ) : null}

        <View className="mt-6 px-4">
          <TabItems
            items={tabItems}
            activeId={activeCourseSlug}
            onChange={setActiveCourseSlug}
          />
        </View>

        {isLoadingPublicCourse ? (
          <View className="mt-8 items-center justify-center">
            <ActivityIndicator size="small" />
          </View>
        ) : isAllCourses ? (
          <ListCourse courses={courses} />
        ) : courseData ? (
          <ListCourse
            courses={[
              {
                ...courseData,
                batches: courseData.batches ?? [],
              },
            ]}
          />
        ) : (
          <View className="mt-8 px-4">
            <NoResults
              icon={require("../../../assets/icons/3d/no-result.webp")}
              title="No batches found"
              description="No batches found in this course. Change your tab to explore other available batches."
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
};

export default SingleCategory;
