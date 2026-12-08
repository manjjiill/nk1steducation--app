import Toast from "react-native-toast-message";
import {
  View,
  Pressable,
  ActivityIndicator,
  Text,
  ScrollView,
} from "react-native";
import { useState } from "react";
import { PageBanner } from "../../components/ui/PageBanner";
import { H2, P } from "../../components/ui/Typography";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "../../lib/api/auth/auth.hook";
import { showErrorToast } from "../../utils/showErrorToast";
import { ConfirmationModal } from "../../components/ui/ConfirmationModal";
import { logout } from "@/lib/api/auth/auth.api";
import { useDeleteMyAccount } from "@/lib/api/user/user.hook";
import DangerZone from "./DangerZone";

export default function Account() {
  const { user, isLoadingUser } = useAuth();

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const { deleteAccount, isDeletingAccount } = useDeleteMyAccount();

  const handleDeleteAccount = async () => {
    try {
      await deleteAccount();

      setDeleteModalVisible(false);

      Toast.show({
        type: "success",
        text1: "Account deleted",
        text2: "Your account has been deleted successfully.",
      });

      router.replace("/(auth)/auth");
    } catch (error) {
      showErrorToast(error, "Delete failed");
    }
  };

  if (isLoadingUser) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-[7rem]"
      >
        <PageBanner
          title="Account"
          subtitle="Manage your account settings"
          backHref="/profile"
        />

        {/* Account Info */}
        <View className="px-6 mt-10">
          <View className="bg-gray-100 rounded-2xl p-5 gap-1">
            <H2 className="text-2xl tracking-tight mb-1.5 font-editorialRegular text-gray-900">
              {user?.name}
            </H2>

            <P className="text-gray-600">{user?.email}</P>

            {user?.phone && <P className="text-gray-500">{user.phone}</P>}
          </View>
        </View>

        <DangerZone onDeleteAccount={() => setDeleteModalVisible(true)} />
      </ScrollView>

      {/* Confirmation Modal */}
      <ConfirmationModal
        visible={deleteModalVisible}
        title="Delete Account"
        description="This will permanently delete your account and associated personal data. This action cannot be undone."
        confirmText="Delete Account"
        cancelText="Cancel"
        confirmLoading={isDeletingAccount}
        onClose={() => {
          if (!isDeletingAccount) {
            setDeleteModalVisible(false);
          }
        }}
        onConfirm={handleDeleteAccount}
      />
    </View>
  );
}
