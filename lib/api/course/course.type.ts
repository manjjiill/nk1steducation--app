import { Batch } from "../batch/batch.type";

export type CourseListItem = {
  _id: string;
  name: string;
  slug: string;
};

export type CourseSubject = {
  _id: string;
  name: string;
  course?: string;
};

export type CourseDetail = {
  _id: string;
  name: string;
  slug: string;
  title: string;
  description: string;
  category: string | null;
  subjects: CourseSubject[];
  batches: Batch[];
};

export type CoursesResponse = {
  status: "success" | "fail";
  dataCount: number;
  data: {
    courses: CourseListItem[];
  };
};

export type CourseDetailResponse = {
  status: "success" | "fail";
  data: {
    course: CourseDetail;
  };
};

export type PublicCourse = {
  _id: string;
  name: string;
  slug: string;
  title: string;
  category: string;
  batches: Batch[];
};

export type CoursePublicResponse = {
  status: "success" | "fail";
  data: {
    course: PublicCourse | null;
  };
};
