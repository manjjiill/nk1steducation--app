import { useCallback, useState } from "react";

import { Pressable, Text, View } from "react-native";

import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";

import { ConfirmationModal } from "@/components/ui/ConfirmationModal";

import { useDeactivateMyAccount } from "@/lib/api/user/user.hook";
import { useScrollSafePress } from "@/hooks/useScrollSafePress";

import { showErrorToast } from "@/utils/showErrorToast";

type DangerZoneProps = {
  onDeleteAccount: () => void;
};

export default function DangerZone({ onDeleteAccount }: DangerZoneProps) {
  const [confirmationVisible, setConfirmationVisible] = useState(false);

  const { deactivateAccount, isDeactivatingAccount } = useDeactivateMyAccount();

  const openDeactivateConfirmation = useCallback(() => {
    if (isDeactivatingAccount) {
      return;
    }

    setConfirmationVisible(true);
  }, [isDeactivatingAccount]);

  const {
    onTouchStart: onDeactivateTouchStart,
    onTouchMove: onDeactivateTouchMove,
    onPress: onDeactivatePress,
  } = useScrollSafePress(openDeactivateConfirmation);

  const {
    onTouchStart: onDeleteTouchStart,
    onTouchMove: onDeleteTouchMove,
    onPress: onDeletePress,
  } = useScrollSafePress(onDeleteAccount);

  const closeConfirmation = () => {
    if (isDeactivatingAccount) {
      return;
    }

    setConfirmationVisible(false);
  };

  const handleDeactivateAccount = async () => {
    try {
      await deactivateAccount();

      setConfirmationVisible(false);

      Toast.show({
        type: "success",
        text1: "Account deactivated",
        text2: "You have been logged out successfully.",
      });

      router.replace("/(auth)/auth");
    } catch (error) {
      showErrorToast(error, "Failed to deactivate account");
    }
  };

  return (
    <>
      <View className="mt-10 px-6 mb-[5rem]">
        <Text className="mb-3 font-saansSemiBold text-red-600">
          Danger Zone
        </Text>

        {/* Deactivate Account */}
        <View className="overflow-hidden rounded-2xl border border-orange-200 bg-orange-50 p-5">
          <View className="mb-4 flex-row items-start gap-3">
            <View className="h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100">
              <Ionicons name="pause-circle-outline" size={21} color="#ea580c" />
            </View>

            <View className="flex-1">
              <Text className="font-saansSemiBold text-base text-gray-900">
                Deactivate your account
              </Text>

              <Text className="mt-1 font-saansRegular text-sm leading-5 text-gray-600">
                Temporarily disable your account. You will be signed out and
                will not be able to log in until an administrator reactivates
                it. Your purchases and profile data will remain.
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Deactivate account"
            disabled={isDeactivatingAccount}
            onTouchStart={onDeactivateTouchStart}
            onTouchMove={onDeactivateTouchMove}
            onPress={onDeactivatePress}
            className="flex-row items-center justify-center gap-2 rounded-full border border-orange-600 py-3"
            style={({ pressed }) => ({
              opacity: pressed || isDeactivatingAccount ? 0.75 : 1,
            })}
          >
            <Ionicons name="pause-circle-outline" size={18} color="#ea580c" />

            <Text className="font-saansSemiBold text-sm uppercase text-orange-600">
              {isDeactivatingAccount ? "Deactivating..." : "Deactivate Account"}
            </Text>
          </Pressable>
        </View>

        {/* Delete Account */}
        <View className="mt-4 overflow-hidden rounded-2xl border border-red-200 bg-red-50 p-5">
          <View className="mb-4 flex-row items-start gap-3">
            <View className="h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
              <Ionicons name="trash-outline" size={21} color="#dc2626" />
            </View>

            <View className="flex-1">
              <Text className="font-saansSemiBold text-base text-gray-900">
                Delete your account
              </Text>

              <Text className="mt-1 font-saansRegular text-sm leading-5 text-gray-600">
                Permanently delete your account and associated personal data.
                This action cannot be undone.
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Permanently delete account"
            disabled={isDeactivatingAccount}
            onTouchStart={onDeleteTouchStart}
            onTouchMove={onDeleteTouchMove}
            onPress={onDeletePress}
            className="flex-row items-center justify-center gap-2 rounded-full bg-red-600 py-3"
            style={({ pressed }) => ({
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <Ionicons name="trash-outline" size={18} color="#ffffff" />

            <Text className="font-saansSemiBold text-sm uppercase text-white">
              Delete Account
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Deactivation confirmation */}
      <ConfirmationModal
        visible={confirmationVisible}
        title="Deactivate Account?"
        description="You will be signed out immediately and will not be able to log in until an administrator reactivates your account. Your data will not be deleted."
        confirmText="Deactivate"
        cancelText="Cancel"
        confirmLoading={isDeactivatingAccount}
        onClose={closeConfirmation}
        onConfirm={() => {
          void handleDeactivateAccount();
        }}
      />
    </>
  );
}
