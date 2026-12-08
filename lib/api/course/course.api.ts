import { apiFetch, isNotFoundError } from "../client";
import type {
  CourseDetail,
  CourseDetailResponse,
  CourseListItem,
  CoursePublicResponse,
  CoursesResponse,
  PublicCourse,
} from "./course.type";

/*
 * These throw when the request fails. They used to return an empty list or
 * null instead, which was then cached for up to a day, so one timeout on a
 * slow connection showed "No courses found" until the app was restarted.
 */
export async function getCourses(): Promise<CourseListItem[]> {
  const response = await apiFetch<CoursesResponse>(
    "/v1/courses?fields=name,slug",
    {
      method: "GET",
      auth: false,
    },
  );

  if (response.status !== "success") {
    throw new Error("Unable to load courses");
  }

  return response.data?.courses ?? [];
}

export async function getCourseBySlug(
  slug: string,
): Promise<CourseDetail | null> {
  try {
    const response = await apiFetch<CourseDetailResponse>(
      `/v1/courses/${slug}?view=public`,
      {
        method: "GET",
        optionalAuth: true,
      },
    );

    if (response.status !== "success") {
      throw new Error("Unable to load this course");
    }

    return response.data?.course ?? null;
  } catch (error) {
    if (isNotFoundError(error)) {
      return null;
    }

    throw error;
  }
}

export async function getPublicCourse(
  slug: string,
): Promise<PublicCourse | null> {
  try {
    const response = await apiFetch<CoursePublicResponse>(
      `/v1/courses/${slug}?view=public`,
      {
        method: "GET",
        auth: false,
      },
    );

    if (response.status !== "success") {
      throw new Error("Unable to load this course");
    }

    return response.data?.course ?? null;
  } catch (error) {
    if (isNotFoundError(error)) {
      return null;
    }

    throw error;
  }
}
