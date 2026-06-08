export type Notice = {
  _id: string;
  batch: string;
  title: string;
  content: string;
  imageUrl?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type NoticeListResponse = {
  success: boolean;
  message: string;
  data: Notice[];
  total: number;
};

export type NoticeSingleResponse = {
  success: boolean;
  message: string;
  data: Notice;
};
