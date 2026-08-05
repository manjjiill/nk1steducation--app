import { apiFetch } from "../client";
import type {
  CourseDetail,
  CourseDetailResponse,
  CourseListItem,
  CoursePublicResponse,
  CoursesResponse,
  PublicCourse,
} from "./course.type";

export async function getCourses(): Promise<CourseListItem[]> {
  try {
    const response = await apiFetch<CoursesResponse>(
      "/v1/courses?fields=name,slug",
      {
        method: "GET",
        auth: false,
      },
    );

    if (response.status !== "success") {
      return [];
    }

    return response.data?.courses ?? [];
  } catch (error) {
    return [];
  }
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
      return null;
    }

    return response.data?.course ?? null;
  } catch (error) {
    return null;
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
      return null;
    }

    return response.data?.course ?? null;
  } catch (error) {
    return null;
  }
}
