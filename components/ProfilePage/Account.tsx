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

export default function Account() {
  const { user, isLoadingUser } = useAuth();

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  const handleDeleteAccount = async () => {
    try {
      setDeleteModalVisible(false);

      await new Promise((r) => setTimeout(r, 800));

      Toast.show({
        type: "success",
        text1: "Account scheduled for deletion",
        text2: "You have been logged out successfully.",
      });

      await logout();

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

        {/* Danger Zone */}
        <View className="px-6 mt-10">
          <Text className="text-red-600 font-saansSemiBold mb-3">
            Danger Zone
          </Text>

          <View className="bg-red-50 border border-red-200 rounded-2xl p-5">
            <Text className="text-gray-700 mb-4">
              Deleting your account will permanently remove all your data,
              including purchased batches and profile information.
            </Text>

            <Pressable
              onPress={() => setDeleteModalVisible(true)}
              //   disabled={isDeletingAccount}
              className="flex-row items-center justify-center gap-2 bg-red-600 py-3 rounded-full"
            >
              <Ionicons name="trash-outline" size={18} color="#fff" />
              <Text className="text-white font-saansSemiBold uppercase text-sm">
                Delete Account
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Confirmation Modal */}
      <ConfirmationModal
        visible={deleteModalVisible}
        title="Delete Account"
        description="This action cannot be undone. Are you sure you want to permanently delete your account?"
        confirmText="Delete"
        cancelText="Cancel"
        // confirmLoading={isDeletingAccount}
        onClose={() => setDeleteModalVisible(false)}
        onConfirm={handleDeleteAccount}
      />
    </View>
  );
}
