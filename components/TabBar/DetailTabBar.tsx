import React from "react";
import { router, usePathname, type Href } from "expo-router";

import TabBarView, { type TabBarItem } from "./TabBarView";

/* Same order as app/(tabs)/_layout.tsx. */
const ITEMS: TabBarItem[] = [
  { name: "index" },
  { name: "courses" },
  { name: "batches" },
  { name: "profile" },
];

/*
 * Screens where the bar would get in the way: while taking an exam a stray
 * tap must not take the student out of it.
 */
const HIDDEN_PATTERNS = [/^\/batches\/details\/[^/]+\/exams\/[^/]+$/];

/** Which tab a detail page belongs to, by the first part of its path. */
function getActiveTab(pathname: string): string | null {
  const [first] = pathname.split("/").filter(Boolean);

  if (first === "courses" || first === "categories") return "courses";
  if (first === "batches") return "batches";
  if (first === "profile") return "profile";

  return null;
}

/**
 * The bottom bar on screens above the tabs (a batch, a course, profile
 * pages…). Choosing a tab closes those screens and opens the tab, so back
 * history never piles up behind the tabs.
 */
export default function DetailTabBar() {
  const pathname = usePathname();

  if (HIDDEN_PATTERNS.some((pattern) => pattern.test(pathname))) {
    return null;
  }

  return (
    <TabBarView
      items={ITEMS}
      activeName={getActiveTab(pathname)}
      onTabPress={(name) => {
        /*
         * The tabs are always underneath this stack, so this closes the
         * detail screens and opens the chosen tab, instead of stacking a
         * second copy of the tabs on top.
         */
        router.dismissTo((name === "index" ? "/" : `/${name}`) as Href);
      }}
    />
  );
}
