export type NotificationEvent =
  | "ANNOUNCEMENT"
  | "NOTICE"
  | "LIVE_CLASS"
  | "RECORDED_CLASS"
  | "EXAM"
  | "NOTE"
  | "PURCHASE"
  | "DISCUSSION";

export type DevicePlatform = "ios" | "android";

/*
 * The server fan-out stores `data: { ...extras, type: event }`, so every
 * notification — whether it arrives as a push payload or is read back from the
 * inbox — carries its event in `data.type`.
 */
export type NotificationData = Record<string, string> & {
  type?: NotificationEvent | string;
  link?: string;
  imageUrl?: string;
  /** Present on push payloads so a tap can be tied back to its inbox row. */
  notificationId?: string;
  batchId?: string;
  liveClassId?: string;
  recordedClassId?: string;
  noticeId?: string;
};

export type InboxNotification = {
  _id: string;
  title: string;
  body: string;
  imageUrl?: string | null;
  richContent?: { image?: string | null };
  data: NotificationData;
  event: NotificationEvent;
  /** Batch ObjectId, present when the notification targeted a single batch. */
  batch?: string;
  isRead: boolean;
  readAt: string | null;
  receivedAt: string;
};

export type NotificationListResponse = {
  success: boolean;
  message: string;
  data: InboxNotification[];
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
};

export type NotificationListResult = {
  notifications: InboxNotification[];
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
};

export type UnreadCountResponse = {
  success: boolean;
  message: string;
  data: {
    unreadCount: number;
  };
};

export type NotificationActionResponse = {
  success: boolean;
  message: string;
};

export type GetNotificationsParams = {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
};

export type RegisterDeviceInput = {
  token: string;
  platform: DevicePlatform;
};
