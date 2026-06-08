export type ZoomLiveClassJoinData = {
  duration: number;
  liveClassId: string;
  liveType: "meeting" | "webinar";
  meetingNumber: string;
  password?: string;
  sdkKey: string;
  signature: string;
  startTime: string;
  title: string;
  tk?: string;
  userEmail?: string;
  userName: string;
};
