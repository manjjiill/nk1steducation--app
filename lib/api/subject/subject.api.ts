import { apiFetch } from "../client";

import type { SingleSubjectResponse, SubjectDetail } from "./subject.type";

export async function getSubjectById(
  subjectId: string,
): Promise<SubjectDetail | null> {
  try {
    const response = await apiFetch<SingleSubjectResponse>(
      `/v1/subjects/${subjectId}/single-subject`,
      {
        method: "GET",
        optionalAuth: true,
      },
    );

    if (response.status !== "success") {
      return null;
    }

    return response.data?.subject ?? null;
  } catch {
    return null;
  }
}
