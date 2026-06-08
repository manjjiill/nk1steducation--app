import React from "react";
import { ScrollView, Pressable, Text, StyleSheet, View } from "react-native";
import { workoutCategories } from "../../../data/workoutCategories";

type Props = {
  activeCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
};

export default function WorkoutCategories({
  activeCategoryId,
  onSelectCategory,
}: Props) {
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {workoutCategories.map((category) => {
          const isActive = category.id === activeCategoryId;

          return (
            <Pressable
              key={category.id}
              onPress={() => onSelectCategory(category.id)}
              style={[styles.tab, isActive && styles.activeTab]}
            >
              <Text style={[styles.tabText, isActive && styles.activeTabText]}>
                {category.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 24,
  },
  scrollContent: {
    paddingRight: 20,
    gap: 12,
  },
  tab: {
    height: 44,
    paddingHorizontal: 35,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  activeTab: {
    backgroundColor: "#F4C84A",
  },
  tabText: {
    fontSize: 16,
    fontWeight: "400",
    color: "rgba(0,0,0,0.6)",
  },
  activeTabText: {
    color: "#000",
    fontWeight: "600",
  },
});
