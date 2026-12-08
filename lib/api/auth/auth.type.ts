export type EducationMedium = "NEPALI" | "ENGLISH";

export interface User {
  _id: string;
  email: string;
  name: string;

  phone?: string;
  institutionName?: string;
  educationMedium?: EducationMedium;

  role: string;
  photo?: string;
  isActive: boolean;
  purchasedBatches?: string[];
  /** The last book delivery address, to fill in the next book checkout. */
  savedDelivery?: {
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    note?: string;
    location?: { lat: number; lng: number };
  } | null;
  createdAt: string;
  updatedAt: string;
}

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = {
  name: string;
  email: string;
  phone: string;
  password: string;
  passwordConfirmation: string;
};

export type ResetPasswordInput = {
  password: string;
  passwordConfirmation: string;
  resetPasswordToken?: string;
  currentPassword?: string;
};

export type AuthResponse = {
  status: "success" | "fail";
  data?: {
    user: User;
    accessToken: string;
    refreshToken: string;
  };
};

export type UpdateProfileInput = {
  name?: string;
  phone?: string;
};

export type UpdateProfileFormDataInput = FormData;

export type UpdatePasswordInput = {
  currentPassword: string;
  password: string;
  passwordConfirmation: string;
};

export type UserResponse = {
  status: "success" | "fail";
  data?: {
    user?: User;
  };
};

export type ForgotPasswordInput = {
  email: string;
};

export type ForgotPasswordResponse = {
  status: "success" | "fail";
  message: string;
};

export type GoogleLoginInput = {
  idToken: string;
};
