import { StyleSheet } from "react-native";

export const TAB_BAR_HEIGHT = 60;

export const tabBarStyles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 45,
    right: 45,
    bottom: 18,
  },
  container: {
    flexDirection: "row",
    height: TAB_BAR_HEIGHT,
    borderRadius: 100,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.1)",
    gap: 5,
    padding: 4,
  },

  activePill: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 100,
    backgroundColor: "rgba(255,255,255,0.16)",
  },

  tabItem: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },

  iconBox: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
    borderRadius: 150,
  },
  iconBoxActive: {
    backgroundColor: "#fff",
  },
});
