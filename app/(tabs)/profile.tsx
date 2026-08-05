import Toast from "react-native-toast-message";
import { View, Pressable, ActivityIndicator, Text } from "react-native";
import { useState } from "react";
import { PageBanner } from "../../components/ui/PageBanner";
import { H1, H2, P } from "../../components/ui/Typography";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "../../lib/api/auth/auth.hook";
import { showErrorToast } from "../../utils/showErrorToast";
import ProfileImageUploader from "../../components/ProfilePage/ProfileImageUploader";
import { ConfirmationModal } from "../../components/ui/ConfirmationModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PullToRefresh } from "@/components/ui/PullToRefresh";

const menus = [
  { label: "Personal", icon: "person-outline", href: "/profile/personal" },
  {
    label: "Saved Notes",
    icon: "bookmark-outline",
    href: "/profile/saved-notes",
  },
  { label: "Your Batches", icon: "people-outline", href: "/profile/batches" },
  { label: "Account", icon: "settings-outline", href: "/profile/account" },
  { label: "Help", icon: "help-circle-outline", href: "/profile/help" },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();

  const {
    user,
    isLoadingUser,
    logout,
    isLoggingOut,
    updateProfile,
    isUpdatingProfile,
    refetchUser,
  } = useAuth();

  const [logoutModalVisible, setLogoutModalVisible] = useState(false);

  const handleRefresh = async () => {
    await refetchUser?.();
  };

  const handleLogout = async () => {
    try {
      await logout();

      setLogoutModalVisible(false);

      Toast.show({
        type: "success",
        text1: "Logged out",
        text2: "You have been logged out successfully.",
      });

      router.replace("/(auth)/auth");
    } catch (error) {
      showErrorToast(error, "Logout failed");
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
    <View className="bg-white flex-1">
      <PullToRefresh
        onRefresh={handleRefresh}
        contentContainerStyle={{
          paddingBottom: insets.bottom,
        }}
        contentContainerClassName="flex-grow"
      >
        <PageBanner>
          <View className="flex flex-col items-center">
            <H1 className="font-editorialRegular !text-[2rem] tracking-tight">
              Profile
            </H1>

            <ProfileImageUploader
              name={user?.name}
              photo={user?.photo}
              isUploading={isUpdatingProfile}
              onUpload={updateProfile}
            />

            <View className="mt-6 items-center">
              <H2 className="text-2xl tracking-tight font-editorialRegular">
                {user?.name || "User"}
              </H2>
              <P className="text-black/60 leading-[1] text-lg">
                {user?.email || ""}
              </P>
            </View>

            {user?.phone ? (
              <P className="text-black/50 leading-[1] text-base mt-2">
                {user.phone}
              </P>
            ) : null}
          </View>
        </PageBanner>

        <View className="mt-6 px-6">
          <View className="rounded-2xl bg-gray-100 overflow-hidden">
            {menus.map((item, index) => {
              const isLast = index === menus.length - 1;

              return (
                <Pressable
                  onPress={() => router.push(item.href as any)}
                  key={index}
                  className={`flex-row items-center justify-between px-4 pl-5 py-5 ${
                    !isLast ? "border-b border-black/5" : ""
                  }`}
                >
                  <View className="flex-row items-center gap-3">
                    <Ionicons name={item.icon as any} size={20} color="#333" />
                    <P className="text-xl font-saansSemiBold text-gray-900">
                      {item.label}
                    </P>
                  </View>

                  <Ionicons name="chevron-forward" size={18} color="#000" />
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="mt-[2.5rem] mb-[15rem] flex flex-row items-center justify-center">
          <Pressable
            onPress={() => setLogoutModalVisible(true)}
            disabled={isLoggingOut}
            className="w-auto h-11 px-5 rounded-full bg-red-500 flex flex-row gap-2.5 items-center justify-center"
          >
            <Text className="text-white text-sm font-saansSemiBold uppercase tracking-tight">
              Logout
            </Text>
            <Ionicons
              name="log-out-outline"
              size={17}
              color={isLoggingOut ? "#999" : "#fff"}
            />
          </Pressable>
        </View>

        <ConfirmationModal
          visible={logoutModalVisible}
          title="Logout"
          description="Are you sure you want to log out?"
          confirmText="Logout"
          cancelText="Cancel"
          confirmLoading={isLoggingOut}
          onClose={() => setLogoutModalVisible(false)}
          onConfirm={handleLogout}
        />
      </PullToRefresh>
    </View>
  );
}
