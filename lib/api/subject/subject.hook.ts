import { useQuery } from "@tanstack/react-query";
import { getSubjectById } from "./subject.api";

export function useSubjectById(subjectId?: string, enabled = true) {
  return useQuery({
    queryKey: ["subjects", "single", subjectId],

    queryFn: () => getSubjectById(subjectId!),

    enabled: enabled && !!subjectId,

    staleTime: 1000 * 60 * 5,

    retry: false,
    refetchOnWindowFocus: false,
  });
}
