import { Note } from "../batch/batch.type";

export type OfflineNote = {
  _id: string;
  user: string;
  note: Note;
  savedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type OfflineNotesResponse = {
  status: "success" | "fail";
  results: number;
  data: {
    offlineNotes: OfflineNote[];
  };
};

export type OfflineNoteResponse = {
  status: "success" | "fail";
  data: {
    offlineNote: OfflineNote;
  };
};

export type OfflineNoteStatusResponse = {
  status: "success" | "fail";
  data: {
    isSaved: boolean;
  };
};

export type OfflineNoteDownloadDataResponse = {
  status: "success" | "fail";
  data: {
    note: Note;
  };
};
