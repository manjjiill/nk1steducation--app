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
  /** The student's personal registrant token; empty without registration. */
  tk?: string;
  joinUrl?: string;
  requiresRegistration?: boolean;
  userEmail?: string;
  userName: string;
};
