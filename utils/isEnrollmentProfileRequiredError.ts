export function isEnrollmentProfileRequiredError(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const apiError = error as {
    code?: string;
    message?: string;

    response?: {
      data?: {
        code?: string;
        message?: string;

        error?: {
          code?: string;
          message?: string;
        };
      };
    };
  };

  const code =
    apiError.code ??
    apiError.response?.data?.code ??
    apiError.response?.data?.error?.code;

  if (code === "ENROLLMENT_PROFILE_REQUIRED") {
    return true;
  }

  const message =
    apiError.message ??
    apiError.response?.data?.message ??
    apiError.response?.data?.error?.message ??
    "";

  return /enrollment information|enrollment profile|institution.*phone/i.test(
    message,
  );
}
