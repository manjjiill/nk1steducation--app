import React from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tabBarStyles } from "./styles";
import { getTabIcon, getTabLabel } from "./utils";

export type TabBarItem = {
  /** Route name inside app/(tabs): "index", "courses", "batches", "profile". */
  name: string;
  label?: string;
};

type TabBarViewProps = {
  items: TabBarItem[];
  /** The highlighted tab, or null when the screen belongs to none. */
  activeName: string | null;
  onTabPress: (name: string) => void;
  onTabLongPress?: (name: string) => void;
};

/**
 * The floating bottom bar's look, shared by the tab screens and the detail
 * screens above them, so it is identical everywhere.
 */
export default function TabBarView({
  items,
  activeName,
  onTabPress,
  onTabLongPress,
}: TabBarViewProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        tabBarStyles.wrapper,
        { bottom: Math.max(insets.bottom + 10, 18) },
      ]}
    >
      <BlurView intensity={60} tint="dark" style={tabBarStyles.container}>
        {items.map((item) => {
          const isFocused = item.name === activeName;
          const label = getTabLabel(item.name, item.label);
          const iconName = getTabIcon(item.name, isFocused);

          return (
            <Pressable
              key={item.name}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={isFocused ? { selected: true } : {}}
              onPress={() => onTabPress(item.name)}
              onLongPress={
                onTabLongPress ? () => onTabLongPress(item.name) : undefined
              }
              style={[tabBarStyles.tabItem, { flex: isFocused ? 1.7 : 1 }]}
            >
              <View
                style={[
                  tabBarStyles.iconBox,
                  isFocused && { backgroundColor: "#fff", borderRadius: 9999 },
                ]}
              >
                <Ionicons
                  name={iconName}
                  size={isFocused ? 22 : 24}
                  color={isFocused ? "#000" : "rgba(255,255,255,0.75)"}
                />

                {isFocused && (
                  <Text
                    numberOfLines={1}
                    className="mt-1.5 text-[12px] tracking-tight font-saansSemiBold text-black"
                  >
                    {label}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </BlurView>
    </View>
  );
}
