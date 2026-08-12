import { View, Image, Pressable, Modal } from "react-native";
import { H2, P } from "../../ui/Typography";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { useRouter } from "expo-router";
import { useAuth } from "../../../lib/api/auth/auth.hook";
import Toast from "react-native-toast-message";
import { getInitials } from "../../../utils";
import { ConfirmationModal } from "../../ui/ConfirmationModal";

export default function Header() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const { user, logout, isLoggingOut } = useAuth();

  const firstName = user?.name?.trim()?.split(/\s+/)[0] || "there";

  const menuItems = [
    { label: "Profile", path: "/profile" },
    { label: "Batches", path: "/profile/batches" },
    { label: "Saved Notes", path: "/profile/saved-notes" },
    { label: "Help", path: "/profile/help" },
    { label: "Logout", path: null },
  ];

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
      const message = error instanceof Error ? error.message : "Logout failed";

      Toast.show({
        type: "error",
        text1: "Logout failed",
        text2: message,
      });
    }
  };

  const handlePress = (item: (typeof menuItems)[number]) => {
    if (item.label === "Logout") {
      setOpen(false);
      // FIX 2: Increased timeout to 600ms to ensure the first modal is fully destroyed
      // before attempting to open the second one.
      setTimeout(() => setLogoutModalVisible(true), 600);
      return;
    }

    setOpen(false);
    router.push(item.path as any);
  };

  return (
    <View className="w-full flex flex-row items-center justify-between relative">
      <View className="flex flex-row items-center gap-4">
        <Pressable
          onPress={() => router.push("/(tabs)/profile")}
          className="flex flex-row items-center gap-4"
        >
          {user?.photo ? (
            <Image
              source={{ uri: user.photo }}
              className="w-14 h-14 rounded-full"
            />
          ) : (
            <View className="w-14 h-14 rounded-full bg-white items-center justify-center border border-black/[.03]">
              <H2 className="text-black text-[1.5rem] font-editorialRegular tracking-tighter uppercase">
                {getInitials(user?.name)}
              </H2>
            </View>
          )}
        </Pressable>

        <View className="flex flex-row items-center justify-between">
          <View className="flex flex-col">
            <H2 className="font-editorialRegular text-[1.75rem]">
              Hi, {firstName}
            </H2>

            <P className="text-base text-black/80 mt-[-.5rem]">
              Learning anything today?
            </P>
          </View>
        </View>
      </View>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={10}
        className="h-14 w-14 items-center justify-center rounded-full bg-white"
      >
        <Ionicons name="grid-outline" size={26} color="#000" />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        presentationStyle="overFullScreen"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          onPress={() => setOpen(false)}
          className="flex-1 bg-black/10"
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            className="absolute right-5 top-[9.5rem] w-[15rem] overflow-hidden rounded-2xl border border-black/10 bg-white shadow-lg"
          >
            {menuItems.map((item, index) => {
              const isLogout = item.label === "Logout";
              const isLast = index === menuItems.length - 1;

              return (
                <Pressable
                  key={item.label}
                  onPress={() => handlePress(item)}
                  className={`px-4 py-4 ${
                    !isLast ? "border-b border-black/10" : ""
                  } ${isLogout ? "bg-red-500 rounded-br-xl rounded-bl-xl m-[2.5px] mt-0" : "bg-white"}`}
                >
                  <P
                    className={`!font-editorialRegular ${
                      isLogout ? "text-white" : "text-light-primary"
                    }`}
                  >
                    {item.label}
                  </P>
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>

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
    </View>
  );
}
