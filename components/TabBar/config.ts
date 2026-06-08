import type { TabConfigItem } from "./types";

export const TABBAR_CONFIG: Record<string, TabConfigItem> = {
  index: {
    label: "Home",
    activeIcon: "home",
    inactiveIcon: "home-outline",
  },
  batches: {
    label: "Batches",
    activeIcon: "people-circle",
    inactiveIcon: "people-circle-outline",
  },
  courses: {
    label: "Courses",
    activeIcon: "school",
    inactiveIcon: "school-outline",
  },
  profile: {
    label: "Profile",
    activeIcon: "person",
    inactiveIcon: "person-outline",
  },
};
