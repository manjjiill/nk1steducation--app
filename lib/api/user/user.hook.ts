import AsyncStorage from "@react-native-async-storage/async-storage";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  deactivateMyAccount,
  deleteMyAccount,
  updateEnrollmentProfile,
} from "./user.api";

import type { User } from "../auth/auth.type";

import type { UpdateEnrollmentProfileInput } from "./user.type";
import {
  clearPersistedAuth,
  OFFLINE_USER_CACHE_KEY,
} from "../auth/auth-storage";

/**
 * Current user completes the required information
 * before purchasing or enrolling.
 */
export function useEnrollmentProfile() {
  const queryClient = useQueryClient();

  const mutation = useMutation<User, Error, UpdateEnrollmentProfileInput>({
    mutationFn: updateEnrollmentProfile,

    onSuccess: async (updatedUser) => {
      /*
       * Keep useAuth() synchronized immediately.
       */
      queryClient.setQueryData(["currentUser"], updatedUser);

      /*
       * Keep the offline profile synchronized.
       */
      await AsyncStorage.setItem(
        OFFLINE_USER_CACHE_KEY,
        JSON.stringify(updatedUser),
      );
    },
  });

  return {
    updateEnrollmentProfile: mutation.mutateAsync,

    isUpdatingEnrollmentProfile: mutation.isPending,

    enrollmentProfileError: mutation.error,

    resetEnrollmentProfile: mutation.reset,
  };
}

/**
 * Current user deactivates their account.
 */
export function useDeactivateMyAccount() {
  const queryClient = useQueryClient();

  const mutation = useMutation<User, Error, void>({
    mutationFn: deactivateMyAccount,

    onSuccess: async () => {
      await clearPersistedAuth();

      queryClient.setQueryData(["currentUser"], null);

      queryClient.removeQueries({
        queryKey: ["userBatches"],
      });

      queryClient.removeQueries({
        queryKey: ["purchases"],
      });

      queryClient.removeQueries({
        queryKey: ["batchAccess"],
      });
    },
  });

  return {
    deactivateAccount: mutation.mutateAsync,

    isDeactivatingAccount: mutation.isPending,

    deactivateAccountError: mutation.error,

    resetDeactivateAccount: mutation.reset,
  };
}

/**
 * Current user permanently deletes their account.
 */
export function useDeleteMyAccount() {
  const queryClient = useQueryClient();

  const mutation = useMutation<void, Error, void>({
    mutationFn: deleteMyAccount,

    onSuccess: async () => {
      await clearPersistedAuth();

      queryClient.clear();
    },
  });

  return {
    deleteAccount: mutation.mutateAsync,
    isDeletingAccount: mutation.isPending,
    deleteAccountError: mutation.error,
    resetDeleteAccount: mutation.reset,
  };
}
