import { useEffect } from "react";
import { View } from "react-native";
import { PageBanner } from "../ui/PageBanner";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Toast from "react-native-toast-message";

import { useAuth } from "../../lib/api/auth/auth.hook";
import { showErrorToast } from "../../utils/showErrorToast";
import { ScrollView } from "react-native-gesture-handler";

const profileSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  phone: z
    .string()
    .regex(
      /^(?:\+977|977)?(97|98)\d{8}$/,
      "Phone must be a valid Nepali mobile number",
    ),
});

const passwordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(6, "Current password must be at least 6 characters"),
    password: z.string().min(6, "New password must be at least 6 characters"),
    passwordConfirmation: z
      .string()
      .min(6, "Confirm password must be at least 6 characters"),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: "Passwords do not match",
    path: ["passwordConfirmation"],
  });

type ProfileFormData = z.infer<typeof profileSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;

export default function Personal() {
  const {
    user,
    updateProfile,
    isUpdatingProfile,
    updatePassword,
    isUpdatingPassword,
  } = useAuth();

  const {
    control: profileControl,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: "",
      phone: "",
    },
  });

  const {
    control: passwordControl,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
  } = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      password: "",
      passwordConfirmation: "",
    },
  });

  useEffect(() => {
    if (!user) return;

    resetProfile({
      fullName: user.name || "",
      phone: user.phone || "",
    });
  }, [user, resetProfile]);

  const onUpdateProfile = async (data: ProfileFormData) => {
    try {
      await updateProfile({
        name: data.fullName.trim(),
        phone: data.phone.trim(),
      });

      Toast.show({
        type: "success",
        text1: "Profile updated",
        text2: "Your profile information has been updated.",
      });
    } catch (error) {
      showErrorToast(error, "Profile update failed");
    }
  };

  const onUpdatePassword = async (data: PasswordFormData) => {
    try {
      await updatePassword({
        currentPassword: data.currentPassword,
        password: data.password,
        passwordConfirmation: data.passwordConfirmation,
      });

      Toast.show({
        type: "success",
        text1: "Password updated",
        text2: "Your password has been changed successfully.",
      });

      resetPassword({
        currentPassword: "",
        password: "",
        passwordConfirmation: "",
      });
    } catch (error) {
      showErrorToast(error, "Password update failed");
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-white"
      contentContainerClassName="px-1.5 mt-6 gap-5 pb-[8.5rem]"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <PageBanner
        title="Personal"
        subtitle="Update your profile information"
        backHref={"/profile"}
      />

      <View className="px-6 mt-6 gap-5">
        <Input
          control={profileControl}
          name="fullName"
          label="Full Name"
          placeholder="Enter full name"
          autoCapitalize="words"
        />

        <Input
          control={profileControl}
          name="phone"
          label="Phone Number"
          placeholder="Enter phone number"
          keyboardType="phone-pad"
        />

        <Button
          title={isUpdatingProfile ? "Updating Profile..." : "Update Profile"}
          onPress={handleProfileSubmit(onUpdateProfile)}
          disabled={isUpdatingProfile}
          className="mt-2"
        />

        <View className="mt-6 gap-5">
          <Input
            control={passwordControl}
            name="currentPassword"
            label="Current Password"
            placeholder="Enter current password"
            secureTextEntry
          />

          <Input
            control={passwordControl}
            name="password"
            label="New Password"
            placeholder="Enter new password"
            secureTextEntry
          />

          <Input
            control={passwordControl}
            name="passwordConfirmation"
            label="Confirm New Password"
            placeholder="Confirm new password"
            secureTextEntry
          />

          <Button
            title={
              isUpdatingPassword ? "Updating Password..." : "Update Password"
            }
            onPress={handlePasswordSubmit(onUpdatePassword)}
            disabled={isUpdatingPassword}
            className="mt-2"
          />
        </View>
      </View>
    </ScrollView>
  );
}
