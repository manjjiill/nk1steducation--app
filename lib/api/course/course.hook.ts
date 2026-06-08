import { useQuery } from "@tanstack/react-query";
import { getCourseBySlug, getCourses, getPublicCourse } from "./course.api";

export function useCourses() {
  const {
    data: courses,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["courses", "list"],
    queryFn: getCourses,
    staleTime: 1000 * 60 * 60 * 24,
    gcTime: 1000 * 60 * 60 * 24,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    courses: courses ?? [],
    isLoadingCourses: isLoading,
    isFetchingCourses: isFetching,
    errorCourses: error,
    refetchCourses: refetch,
  };
}

export function useCourseDetail(slug?: string) {
  const {
    data: course,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["courses", "detail", slug],
    queryFn: () => getCourseBySlug(slug as string),
    enabled: Boolean(slug),
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    course,
    isLoadingCourse: isLoading,
    isFetchingCourse: isFetching,
    errorCourse: error,
    refetchCourse: refetch,
  };
}

export function usePublicCourse(slug?: string, enabled = true) {
  return useQuery({
    queryKey: ["course", "slug", slug],
    queryFn: () => getPublicCourse(slug!),
    enabled: enabled && !!slug,
    staleTime: 1000 * 60 * 5,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
