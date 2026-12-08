import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  forgotPassword,
  getCurrentUser,
  login,
  loginWithGoogle,
  logout,
  register,
  resetPassword,
  updatePassword,
  updateProfile,
} from "./auth.api";
import type {
  ForgotPasswordInput,
  GoogleLoginInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdatePasswordInput,
  UpdateProfileInput,
  User,
} from "./auth.type";
import { pushSessionGate } from "../../notifications/sessionGate";

type UseAuthOptions = {
  enabled?: boolean;
};

export function useAuth(options?: UseAuthOptions) {
  const queryClient = useQueryClient();

  const {
    data: user,
    isLoading: isLoadingUser,
    isFetching: isFetchingUser,
    refetch: refetchUser,
  } = useQuery<User | null>({
    queryKey: ["currentUser"],
    queryFn: ({ signal }) => getCurrentUser(signal),
    enabled: options?.enabled ?? true,
    retry: false,
    staleTime: 1000 * 60,
    refetchOnMount: true,
    refetchOnReconnect: "always",
    refetchOnWindowFocus: true,
    networkMode: "offlineFirst",
  });

  const loginMutation = useMutation<User, Error, LoginInput>({
    mutationFn: login,
    onSuccess: (user) => {
      queryClient.setQueryData(["currentUser"], user);
    },
  });

  const googleLoginMutation = useMutation<User, Error, GoogleLoginInput>({
    mutationFn: loginWithGoogle,
    onSuccess: (user) => {
      queryClient.setQueryData(["currentUser"], user);
    },
  });

  const registerMutation = useMutation<User, Error, RegisterInput>({
    mutationFn: register,
    onSuccess: (user) => {
      queryClient.setQueryData(["currentUser"], user);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onMutate: async () => {
      const revision = pushSessionGate.getRevision();
      await queryClient.cancelQueries({
        queryKey: ["currentUser"],
      });

      if (pushSessionGate.getRevision() === revision) {
        queryClient.setQueryData(["currentUser"], null);
      }
      return { revision };
    },
    onSettled: (_data, _error, _variables, context) => {
      // A slow server logout must not erase a newer login from the query cache.
      if (pushSessionGate.snapshot() ||
          pushSessionGate.getRevision() !== (context?.revision ?? -2) + 1) return;
      queryClient.setQueryData(["currentUser"], null);

      queryClient.removeQueries({
        queryKey: ["currentUser"],
        exact: true,
      });
    },
  });

  const forgotPasswordMutation = useMutation<
    string,
    Error,
    ForgotPasswordInput
  >({
    mutationFn: forgotPassword,
  });

  const resetPasswordMutation = useMutation<User, Error, ResetPasswordInput>({
    mutationFn: resetPassword,
    onSuccess: (user) => {
      queryClient.setQueryData(["currentUser"], user);
    },
  });

  const updateProfileMutation = useMutation<
    User,
    Error,
    UpdateProfileInput | FormData
  >({
    mutationFn: updateProfile,
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["currentUser"], updatedUser);
    },
  });

  const updatePasswordMutation = useMutation<User, Error, UpdatePasswordInput>({
    mutationFn: updatePassword,
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["currentUser"], updatedUser);
    },
  });

  return {
    user: user ?? null,
    isAuthenticated: Boolean(user),
    isLoadingUser,
    isFetchingUser,
    refetchUser,

    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    errorLogin: loginMutation.error,

    loginWithGoogle: googleLoginMutation.mutateAsync,
    isLoggingInWithGoogle: googleLoginMutation.isPending,
    errorGoogleLogin: googleLoginMutation.error,

    register: registerMutation.mutateAsync,
    isRegistering: registerMutation.isPending,
    errorRegister: registerMutation.error,

    logout: logoutMutation.mutateAsync,
    isLoggingOut: logoutMutation.isPending,
    errorLogout: logoutMutation.error,

    forgotPassword: forgotPasswordMutation.mutateAsync,
    isForgettingPassword: forgotPasswordMutation.isPending,
    errorForgotPassword: forgotPasswordMutation.error,
    forgotPasswordMessage: forgotPasswordMutation.data,

    resetPassword: resetPasswordMutation.mutateAsync,
    isResettingPassword: resetPasswordMutation.isPending,
    errorResetPassword: resetPasswordMutation.error,

    updateProfile: updateProfileMutation.mutateAsync,
    isUpdatingProfile: updateProfileMutation.isPending,
    errorUpdateProfile: updateProfileMutation.error,

    updatePassword: updatePasswordMutation.mutateAsync,
    isUpdatingPassword: updatePasswordMutation.isPending,
    errorUpdatePassword: updatePasswordMutation.error,
  };
}
