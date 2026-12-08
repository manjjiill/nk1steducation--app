import React, { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { pdfLastPageKey } from "@/lib/pdf/lastPage";
import { startOpeningNotePdf } from "@/lib/pdf/openNotePdf";
import {
  loadBatchLastItem,
  loadBatchLastPage,
  type BatchLastPage,
  type BatchPageKind,
} from "@/lib/batch/lastPage";

/* ---------------------------------------------------------------------- */
/* Icon: a phone whose app tiles light up, one is tapped and opens.        */
/* ---------------------------------------------------------------------- */

const GRAY = "#a1a1aa";
const PRIMARY = "#5749da";
const LOOP_MS = 3600;

const PHONE =
  "M71.71 2.5H28.29c-4.49 0-8.15 3.66-8.15 8.14v78.72c0 4.48 3.66 8.14 8.15 8.14h43.42c4.49 0 8.15-3.66 8.15-8.14V10.64c0-4.48-3.66-8.14-8.15-8.14m-3.13 5.72c1.33 0 2.42 1.08 2.42 2.42a2.43 2.43 0 0 1-2.42 2.43 2.424 2.424 0 1 1 0-4.85M58.14 88.87c0 .98-.79 1.78-1.78 1.78H43.64c-.99 0-1.78-.8-1.78-1.78v-3.16c0-.98.79-1.78 1.78-1.78h12.72c.99 0 1.78.8 1.78 1.78zM71.508 78.5H28.492a2.92 2.92 0 0 1-2.922-2.922V21.711a2.92 2.92 0 0 1 2.922-2.921h43.016a2.92 2.92 0 0 1 2.922 2.921v53.867a2.92 2.92 0 0 1-2.922 2.922";

// The four tiles, in the order they light up. The first is the one "opened".
const TILES = [
  { x: 31, y: 29.643 },
  { x: 52.714, y: 29.643 },
  { x: 52.714, y: 51.357 },
  { x: 31, y: 51.357 },
];
const TILE = 16.286;
const TAP = { x: 31 + TILE / 2, y: 29.643 + TILE / 2 };

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function ramp(value: number, from: number, to: number) {
  "worklet";
  return interpolate(value, [from, to], [0, 1], "clamp");
}

function Tile({ p, index }: { p: SharedValue<number>; index: number }) {
  const props = useAnimatedProps(() => {
    const lit = ramp(p.value, 0.06 + index * 0.07, 0.14 + index * 0.07);
    // Once one tile is opened, the others step back.
    const dim = index === 0 ? 1 : 1 - 0.6 * ramp(p.value, 0.5, 0.58);
    const reset = 1 - ramp(p.value, 0.88, 0.97);
    return { opacity: 0.22 + 0.78 * lit * dim * reset };
  });
  const { x, y } = TILES[index];

  return (
    <AnimatedRect
      x={x}
      y={y}
      width={TILE}
      height={TILE}
      rx={2.4}
      fill={GRAY}
      animatedProps={props}
    />
  );
}

function ResumeIcon() {
  const reduceMotion = useReducedMotion();
  const p = useSharedValue(reduceMotion ? 0.7 : 0);

  useEffect(() => {
    if (reduceMotion) return;
    p.value = withRepeat(
      withTiming(1, { duration: LOOP_MS, easing: Easing.linear }),
      -1,
    );
    return () => cancelAnimation(p);
  }, [p, reduceMotion]);

  const opened = useAnimatedProps(() => ({
    opacity: ramp(p.value, 0.48, 0.56) * (1 - ramp(p.value, 0.86, 0.94)),
  }));
  const ripple = useAnimatedProps(() => {
    const t = ramp(p.value, 0.42, 0.62);
    return { r: 5 + t * 13, opacity: t === 0 || t === 1 ? 0 : 0.5 * (1 - t) };
  });
  const finger = useAnimatedProps(() => ({
    opacity: ramp(p.value, 0.36, 0.42) - ramp(p.value, 0.5, 0.55),
  }));

  return (
    <Svg width={20} height={32} viewBox="19 1 62 98">
      <Path d={PHONE} fill={GRAY} />
      {TILES.map((_, index) => (
        <Tile key={index} p={p} index={index} />
      ))}
      <AnimatedRect
        x={TILES[0].x}
        y={TILES[0].y}
        width={TILE}
        height={TILE}
        rx={2.4}
        fill={PRIMARY}
        animatedProps={opened}
      />
      <AnimatedCircle
        cx={TAP.x}
        cy={TAP.y}
        fill="none"
        stroke={PRIMARY}
        strokeWidth={2.2}
        animatedProps={ripple}
      />
      <AnimatedCircle
        cx={TAP.x}
        cy={TAP.y}
        r={4}
        fill="#3f3f46"
        animatedProps={finger}
      />
    </Svg>
  );
}

/* ---------------------------------------------------------------------- */
/* The card                                                                */
/* ---------------------------------------------------------------------- */

const SECTION: Record<BatchPageKind, string> = {
  live: "Live Class",
  videos: "Recorded Videos",
  notes: "Notes",
  pdf: "Notes",
  video: "Recorded Videos",
};

const SECTION_ROUTE: Record<BatchPageKind, string> = {
  live: "live",
  videos: "recorded-videos",
  notes: "notes",
  pdf: "notes",
  video: "recorded-videos",
};

function timeAgo(at: number) {
  const minutes = Math.floor((Date.now() - at) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

type Props = {
  userId: string;
  slug: string;
  /**
   * "batch": the last page anywhere in the batch (Explore page).
   * "notes" / "videos": the last note or video opened, on that page.
   */
  scope?: "batch" | "notes" | "videos";
  className?: string;
};

/**
 * "Continue where you left off", kept when the app is closed. Renders
 * nothing until there is something to go back to.
 */
export default function ResumeLastPage({
  userId,
  slug,
  scope = "batch",
  className = "",
}: Props) {
  const [lastPage, setLastPage] = useState<BatchLastPage | null>(null);
  const [pdfPage, setPdfPage] = useState<number | null>(null);

  // Read again whenever the page comes back into view.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const load =
        scope === "notes"
          ? loadBatchLastItem(userId, slug, "pdf")
          : scope === "videos"
            ? loadBatchLastItem(userId, slug, "video")
            : loadBatchLastPage(userId, slug);

      void load.then(async (entry) => {
        let page: number | null = null;
        if (entry?.kind === "pdf" && entry.itemId) {
          // The PDF viewer remembers the page reached in each note.
          const saved = Number(
            await AsyncStorage.getItem(pdfLastPageKey(entry.itemId)).catch(
              () => null,
            ),
          );
          page = Number.isInteger(saved) && saved > 1 ? saved : null;
        }
        if (!active) return;
        setLastPage(entry);
        setPdfPage(page);
      });

      return () => {
        active = false;
      };
    }, [scope, slug, userId]),
  );

  if (!lastPage) return null;

  const isItem = lastPage.kind === "pdf" || lastPage.kind === "video";
  const title = isItem
    ? lastPage.itemTitle || SECTION[lastPage.kind]
    : SECTION[lastPage.kind];
  const meta = [
    // On the Explore page, say which part of the batch it is in.
    scope === "batch" && isItem ? SECTION[lastPage.kind] : null,
    lastPage.kind === "pdf" && pdfPage ? `Page ${pdfPage}` : null,
    timeAgo(lastPage.at),
  ]
    .filter(Boolean)
    .join(" · ");

  const open = () => {
    // Already on the section's page: open the item on top of it.
    const onSectionPage = scope !== "batch";
    const sectionPath = `/batches/details/${slug}/${SECTION_ROUTE[lastPage.kind]}`;

    if (lastPage.kind === "video" && lastPage.itemId) {
      if (!onSectionPage) router.push(sectionPath as any);
      router.push({
        pathname: "/video-player",
        params: { title: lastPage.itemTitle ?? "", videoId: lastPage.itemId },
      });
      return;
    }

    if (lastPage.kind === "pdf" && lastPage.itemId) {
      // The viewer gets the note's link itself; start on it right away.
      startOpeningNotePdf(lastPage.itemId);
      if (!onSectionPage) router.push(sectionPath as any);
      router.push({
        pathname: "/pdf-viewer",
        params: {
          title: lastPage.itemTitle ?? "",
          noteId: lastPage.itemId,
          pdfUrl: "",
        },
      });
      return;
    }

    router.push(sectionPath as any);
  };

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`Continue where you left off: ${title}, ${meta}`}
      className={`flex-row items-center gap-3.5 rounded-2xl border border-black/[.06] bg-white py-3 pl-3 pr-4 active:bg-black/[.02] ${className}`}
    >
      <View className="h-12 w-12 items-center justify-center rounded-xl bg-black/[.035]">
        <ResumeIcon />
      </View>

      <View className="flex-1">
        <View className="flex-row items-center gap-1.5">
          <View className="h-1.5 w-1.5 rounded-full bg-light-primary" />
          <Text className="font-saansSemiBold text-[12px] tracking-tight text-light-primary">
            Continue where you left off
          </Text>
        </View>
        <Text
          numberOfLines={1}
          className="mt-0.5 font-saansMedium text-[15px] tracking-tight text-black/85"
        >
          {title}
        </Text>
        <Text
          numberOfLines={1}
          className="mt-0.5 font-saansRegular text-[12px] text-black/40"
        >
          {meta}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={17} color="rgba(0,0,0,0.28)" />
    </Pressable>
  );
}
