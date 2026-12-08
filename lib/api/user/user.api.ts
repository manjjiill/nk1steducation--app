import { apiFetch } from "../client";

import type { User } from "../auth/auth.type";

import type {
  DeactivateMyAccountResponse,
  DeleteMyAccountResponse,
  UpdateEnrollmentProfileInput,
  UpdateEnrollmentProfileResponse,
} from "./user.type";

/**
 * Current user completes the required information
 * before enrolling in a batch or purchasing a combo.
 */
export async function updateEnrollmentProfile(
  input: UpdateEnrollmentProfileInput,
): Promise<User> {
  const response = await apiFetch<UpdateEnrollmentProfileResponse>(
    "/v1/users/me/enrollment-profile",
    {
      method: "PATCH",

      body: JSON.stringify(input),

      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  if (response.status !== "success") {
    throw new Error(
      response.message ?? "Failed to update enrollment information",
    );
  }

  const user = response.data?.user;

  if (!user) {
    throw new Error("Updated user was not found in the response");
  }

  return user;
}

/**
 * Current user deactivates their account.
 */
export async function deactivateMyAccount(): Promise<User> {
  const response = await apiFetch<DeactivateMyAccountResponse>(
    "/v1/users/me/deactivate",
    {
      method: "PATCH",
    },
  );

  if (response.status !== "success") {
    throw new Error(response.message ?? "Failed to deactivate your account");
  }

  const user = response.data?.user;

  if (!user) {
    throw new Error("Updated user was not found in the response");
  }

  return user;
}

/**
 * Current user permanently deletes their account.
 */
export async function deleteMyAccount(): Promise<void> {
  const response = await apiFetch<{
    status: "success" | "fail";
    message?: string;
  }>("/v1/users/delete-me", {
    method: "DELETE",
  });

  if (response.status !== "success") {
    throw new Error(response.message ?? "Failed to delete your account");
  }
}
