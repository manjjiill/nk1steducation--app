import Toast from "react-native-toast-message";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { Input } from "@/components/ui/Input";
import { P } from "@/components/ui/Typography";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/api/auth/auth.hook";
import { useEnrollmentProfile } from "@/lib/api/user/user.hook";
import type { EducationMedium } from "@/lib/api/auth/auth.type";
import {
  enrollmentProfileSchema,
  type EnrollmentProfileFormValues,
} from "@/lib/zod/enrollmentProfile";
import { showErrorToast } from "@/utils/showErrorToast";
import { Keyboard, Pressable, Text, View } from "react-native";

type EnrollmentProfileModalProps = {
  visible: boolean;

  onClose: () => void;

  /**
   * Called after the profile is successfully saved.
   * The parent can reopen the free-enrollment or
   * payment modal from here.
   */
  onCompleted: () => void;
};

function normalizeNepalPhone(value: string) {
  const normalized = value.trim().replace(/[\s-]/g, "");

  if (normalized.startsWith("+977")) {
    return normalized.slice(4);
  }

  if (normalized.startsWith("977")) {
    return normalized.slice(3);
  }

  return normalized;
}

/*
 * The API responds with 409 and
 * "Duplicate field value on: phone" when another
 * account already uses this number.
 */
function isDuplicatePhoneError(error: unknown) {
  return (
    error instanceof ApiError &&
    error.status === 409 &&
    /phone/i.test(error.message)
  );
}

export default function EnrollmentProfileModal({
  visible,
  onClose,
  onCompleted,
}: EnrollmentProfileModalProps) {
  const { user } = useAuth();

  const { updateEnrollmentProfile, isUpdatingEnrollmentProfile } =
    useEnrollmentProfile();

  const { control, handleSubmit, reset, clearErrors, setError } =
    useForm<EnrollmentProfileFormValues>({
      resolver: zodResolver(enrollmentProfileSchema),

      defaultValues: {
        phone: "",
        institutionName: "",
        educationMedium: "",
      },
    });

  useEffect(() => {
    if (!visible) {
      return;
    }

    reset({
      phone: user?.phone ?? "",

      institutionName: user?.institutionName ?? "",

      /*
       * Leave it unselected when the user has not
       * previously selected a medium.
       */
      educationMedium: user?.educationMedium ?? "",
    });
  }, [reset, user, visible]);

  const handleClose = () => {
    if (isUpdatingEnrollmentProfile) {
      return;
    }

    clearErrors();
    onClose();
  };

  const submitEnrollmentProfile = async (
    values: EnrollmentProfileFormValues,
  ) => {
    try {
      await updateEnrollmentProfile({
        phone: normalizeNepalPhone(values.phone),

        institutionName: values.institutionName.trim(),

        educationMedium: values.educationMedium as EducationMedium,
      });
    } catch (error) {
      if (isDuplicatePhoneError(error)) {
        setError("phone", {
          type: "server",
          message:
            "This number is already linked to another account. Please use a different number.",
        });

        return;
      }

      showErrorToast(error, "Failed to save enrollment information");

      return;
    }

    Toast.show({
      type: "success",
      text1: "Information saved",
      text2: "You can now continue with your enrollment.",
    });

    onCompleted();
  };

  return (
    <ConfirmationModal
      visible={visible}
      title="Complete Enrollment Information"
      description="Please provide these details before enrolling in a batch or purchasing a combo."
      confirmText="Save and Continue"
      cancelText="Cancel"
      confirmLoading={isUpdatingEnrollmentProfile}
      onClose={handleClose}
      onConfirm={handleSubmit(submitEnrollmentProfile)}
    >
      <View className="w-full gap-5">
        <Input
          control={control}
          name="phone"
          label="Phone Number"
          placeholder="98XXXXXXXX"
          keyboardType="phone-pad"
          editable={!isUpdatingEnrollmentProfile}
        />

        <Input
          control={control}
          name="institutionName"
          label="School or College Name"
          placeholder="Enter your institution"
          autoCapitalize="words"
          editable={!isUpdatingEnrollmentProfile}
        />

        <Controller
          control={control}
          name="educationMedium"
          render={({ field: { value, onChange }, fieldState: { error } }) => (
            <View className="w-full">
              <P className="mb-2 !font-saansSemiBold !text-sm !text-black/80">
                Education Medium
              </P>

              <View className="w-full flex-row gap-3">
                <Pressable
                  disabled={isUpdatingEnrollmentProfile}
                  onPress={() => {
                    Keyboard.dismiss();
                    onChange("NEPALI");
                  }}
                  className={`flex-1 rounded-xl border px-3 py-4 ${
                    value === "NEPALI"
                      ? "border-light-primary bg-light-primary/10"
                      : "border-black/15 bg-white"
                  }`}
                  style={({ pressed }) => ({
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <View className="flex-row items-center gap-3">
                    <View
                      className={`h-5 w-5 items-center justify-center rounded-full border ${
                        value === "NEPALI"
                          ? "border-light-primary"
                          : "border-black/30"
                      }`}
                    >
                      {value === "NEPALI" ? (
                        <View className="h-3 w-3 rounded-full bg-light-primary" />
                      ) : null}
                    </View>

                    <View className="flex-1">
                      <Text
                        className={`font-saansSemiBold text-sm ${
                          value === "NEPALI"
                            ? "text-light-primary"
                            : "text-black/80"
                        }`}
                      >
                        Nepali
                      </Text>

                      <Text className="mt-0.5 font-saansRegular text-xs text-black/45">
                        नेपाली माध्यम
                      </Text>
                    </View>
                  </View>
                </Pressable>

                <Pressable
                  disabled={isUpdatingEnrollmentProfile}
                  onPress={() => {
                    Keyboard.dismiss();
                    onChange("ENGLISH");
                  }}
                  className={`flex-1 rounded-xl border px-3 py-4 ${
                    value === "ENGLISH"
                      ? "border-light-primary bg-light-primary/10"
                      : "border-black/15 bg-white"
                  }`}
                  style={({ pressed }) => ({
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <View className="flex-row items-center gap-3">
                    <View
                      className={`h-5 w-5 items-center justify-center rounded-full border ${
                        value === "ENGLISH"
                          ? "border-light-primary"
                          : "border-black/30"
                      }`}
                    >
                      {value === "ENGLISH" ? (
                        <View className="h-3 w-3 rounded-full bg-light-primary" />
                      ) : null}
                    </View>

                    <View className="flex-1">
                      <Text
                        className={`font-saansSemiBold text-sm ${
                          value === "ENGLISH"
                            ? "text-light-primary"
                            : "text-black/80"
                        }`}
                      >
                        English
                      </Text>

                      <Text className="mt-0.5 font-saansRegular text-xs text-black/45">
                        English medium
                      </Text>
                    </View>
                  </View>
                </Pressable>
              </View>

              {error?.message ? (
                <Text className="mt-2 font-saansRegular text-xs text-red-600">
                  {error.message}
                </Text>
              ) : null}
            </View>
          )}
        />
      </View>
    </ConfirmationModal>
  );
}
