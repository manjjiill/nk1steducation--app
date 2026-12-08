import type { EducationMedium, User } from "../auth/auth.type";

export type UpdateEnrollmentProfileInput = {
  phone: string;
  institutionName: string;
  educationMedium: EducationMedium;
};

export type UpdateEnrollmentProfileResponse = {
  status: "success" | "fail";

  message?: string;

  data?: {
    user?: User;
    enrollmentProfileComplete?: boolean;
  };
};

export type DeactivateMyAccountResponse = {
  status: "success" | "fail";
  message?: string;
  data?: {
    user?: User;
  };
};

export type DeleteMyAccountResponse = {
  status: "success" | "fail";
  message?: string;
};
