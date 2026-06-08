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

export interface NotePdfUrlResponse {
  status: "success" | "fail";
  data: {
    pdfUrl: string;
    expiresIn: number;
  };
}
