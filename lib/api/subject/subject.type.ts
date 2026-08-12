import type { Note } from "../note/note.type";
import type { RecordedClass } from "../batch/batch.type";

export type Subject = {
  _id: string;
  name: string;
  normalizedName?: string;

  parent: string | null;

  depth: number;
  sortOrder: number;

  course?: string | null;
  batch?: string | null;

  createdAt?: string;
  updatedAt?: string;
};

export type SubjectDetail = Subject & {
  notes: Note[];

  recordedClasses: RecordedClass[];

  totalNotes: number;

  totalRecordedClasses: number;
};

export type SingleSubjectResponse = {
  status: "success" | "fail";

  data: {
    subject: SubjectDetail | null;
  };
};
