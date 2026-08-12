export interface TrackNoteViewResponse {
  status: "success" | "fail";
  data: {
    noteView: {
      _id: string;
      note: string;
      user: string;
      viewCount: number;
      lastViewedAt: string;
      createdAt: string;
      updatedAt: string;
    };
  };
}

export type Note = {
  _id: string;
  title: string;

  description?: string;

  /**
   * Optional because the protected/viewable PDF URL
   * is fetched separately using useNotePdfUrl().
   */
  pdfUrl?: string;

  subject?:
    | string
    | {
        _id: string;
        name?: string;
      }
    | null;

  course?: string | null;
  batch?: string | null;

  createdAt?: string;
  updatedAt?: string;
};

export type NotePdfUrlResponse = {
  status: "success" | "fail";

  data: {
    pdfUrl: string;
  };
};
