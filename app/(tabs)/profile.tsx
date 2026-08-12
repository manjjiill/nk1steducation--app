import Toast from "react-native-toast-message";
import {
  View,
  Pressable,
  ActivityIndicator,
  Text,
  Share,
  Platform,
  Linking,
} from "react-native";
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

type MenuItem =
  | {
      label: string;
      icon: string;
      href: string;
      action?: never;
    }
  | {
      label: string;
      icon: string;
      action: "share" | "rate";
      href?: never;
    };

const menus: MenuItem[] = [
  {
    label: "Personal",
    icon: "person-outline",
    href: "/profile/personal",
  },
  {
    label: "Saved Notes",
    icon: "bookmark-outline",
    href: "/profile/saved-notes",
  },
  {
    label: "Your Batches",
    icon: "people-outline",
    href: "/profile/batches",
  },
  {
    label: "Account",
    icon: "settings-outline",
    href: "/profile/account",
  },
  {
    label: "Help",
    icon: "help-circle-outline",
    href: "/profile/help",
  },
  {
    label: "Share App",
    icon: "share-social-outline",
    action: "share",
  },
  {
    label: "Rate Us",
    icon: "star-outline",
    action: "rate",
  },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();

  const ANDROID_PACKAGE_NAME = "com.nk1steducation.app";
  const IOS_APP_ID = "YOUR_APP_STORE_ID";
  const ANDROID_STORE_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE_NAME}`;
  const IOS_STORE_URL = `https://apps.apple.com/app/id${IOS_APP_ID}`;
  const ANDROID_MARKET_URL = `market://details?id=${ANDROID_PACKAGE_NAME}`;
  const IOS_REVIEW_URL = `itms-apps://itunes.apple.com/app/id${IOS_APP_ID}?action=write-review`;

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

  const handleShareApp = async () => {
    try {
      const storeUrl =
        Platform.OS === "ios" ? IOS_STORE_URL : ANDROID_STORE_URL;

      await Share.share({
        title: "NK Education",
        message: `Learn with NK Education — live classes, recorded lessons, notes and more.\n\n${storeUrl}`,
        ...(Platform.OS === "ios" && {
          url: storeUrl,
        }),
      });
    } catch (error) {
      showErrorToast(error, "Unable to share app");
    }
  };

  const handleRateApp = async () => {
    try {
      if (Platform.OS === "android") {
        const canOpenMarket = await Linking.canOpenURL(ANDROID_MARKET_URL);

        if (canOpenMarket) {
          await Linking.openURL(ANDROID_MARKET_URL);
        } else {
          await Linking.openURL(ANDROID_STORE_URL);
        }

        return;
      }

      if (Platform.OS === "ios") {
        if (!IOS_APP_ID || IOS_APP_ID === "YOUR_APP_STORE_ID") {
          Toast.show({
            type: "info",
            text1: "Coming soon",
            text2:
              "Rating will be available when the app is published on the App Store.",
          });

          return;
        }

        const canOpenReview = await Linking.canOpenURL(IOS_REVIEW_URL);

        if (canOpenReview) {
          await Linking.openURL(IOS_REVIEW_URL);
        } else {
          await Linking.openURL(IOS_STORE_URL);
        }
      }
    } catch (error) {
      showErrorToast(error, "Unable to open app store");
    }
  };

  const handleMenuPress = async (item: MenuItem) => {
    if (item.action === "share") {
      await handleShareApp();
      return;
    }

    if (item.action === "rate") {
      await handleRateApp();
      return;
    }

    if (item.href) {
      router.push(item.href as any);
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
                  onPress={() => handleMenuPress(item)}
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
