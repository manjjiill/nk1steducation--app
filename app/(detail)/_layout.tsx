import { View } from "react-native";
import { Stack } from "expo-router";
import ProtectedRoute from "../../components/Auth/ProtectedRoute";
import DetailTabBar from "../../components/TabBar/DetailTabBar";

/*
 * Every screen below the four tabs (a batch, its videos and notes, a course,
 * a category, combo offers, profile pages) lives in this stack, on top of the
 * tab navigator. "Back" - the on-screen button, Android's back button and the
 * iOS swipe - then always returns to the screen the user actually came from.
 *
 * The same bottom bar as the tabs floats above these screens, so any tab is
 * one tap away. Group names do not appear in URLs, so every path is unchanged.
 */
export default function DetailLayout() {
  return (
    <ProtectedRoute>
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "#FFFFFF" },
          }}
        />

        <DetailTabBar />
      </View>
    </ProtectedRoute>
  );
}
