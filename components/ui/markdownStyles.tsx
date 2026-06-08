import { StyleSheet } from "react-native";

export const markdownStyles = StyleSheet.create({
  body: {
    color: "#1f2937",
    fontSize: 16,
    lineHeight: 24,
  },

  paragraph: {
    marginBottom: 10,
  },

  heading1: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 10,
    color: "#111827",
  },

  heading2: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 8,
    color: "#111827",
  },

  heading3: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    color: "#111827",
  },

  bullet_list: {
    marginTop: 8,
  },

  list_item: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 6,
  },

  bullet_list_icon: {
    marginRight: 8,
    color: "#7c3aed",
  },

  bullet_list_content: {
    flex: 1,
    color: "#374151",
    fontSize: 15,
    lineHeight: 22,
  },

  strong: {
    fontWeight: "700",
    color: "#111827",
  },

  link: {
    color: "#7c3aed",
    textDecorationLine: "underline",
  },

  code_block: {
    backgroundColor: "#f3f4f6",
    padding: 10,
    borderRadius: 8,
  },
});
