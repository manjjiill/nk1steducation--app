import { Tabs } from "expo-router";
import TabBar from "../../components/TabBar";
import ProtectedRoute from "../../components/Auth/ProtectedRoute";

export default function TabLayout() {
  return (
    <ProtectedRoute>
      <Tabs
        screenOptions={{
          headerShown: false,
        }}
        tabBar={(props) => <TabBar {...props} />}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="courses" options={{ title: "Courses" }} />
        <Tabs.Screen name="batches" options={{ title: "Batches" }} />
        <Tabs.Screen name="profile" options={{ title: "Profile" }} />
      </Tabs>
    </ProtectedRoute>
  );
}
