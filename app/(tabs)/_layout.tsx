import { useEffect } from "react";
import { Tabs, router } from "expo-router";
import { takePendingStartBatch } from "../../lib/home/startBatch";
import TabBar from "../../components/TabBar";
import ProtectedRoute from "../../components/Auth/ProtectedRoute";

export default function TabLayout() {
  /*
   * The batch the student set to open on start: opened on top of the tabs,
   * so Back from it lands on Home.
   */
  useEffect(() => {
    const slug = takePendingStartBatch();
    if (!slug) return;

    const timer = setTimeout(() => {
      router.push({
        pathname: "/batches/details/[slug]",
        params: { slug, from: "/(tabs)" },
      });
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  return (
    <ProtectedRoute>
      <Tabs
        screenOptions={{
          headerShown: false,
          // A tab that is not on screen stops re-rendering until it is
          // opened again; it keeps its state and scroll position.
          freezeOnBlur: true,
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
