import { Linking } from "react-native";
import Toast from "react-native-toast-message";

const COLORS = ["#7c3aed", "#ec4899", "#22c55e", "#f59e0b", "#3b82f6"];

export const getFolderColor = (index: number) => COLORS[index % COLORS.length];

export function getInitials(name?: string) {
  if (!name) return "U";

  const words = name.trim().split(/\s+/);

  if (words.length === 1) {
    return words[0].charAt(0).toUpperCase();
  }

  return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
}

export function getYoutubeVideoId(url?: string) {
  if (!url) return "";

  if (
    !url.includes("youtube.com") &&
    !url.includes("youtu.be") &&
    url.length >= 8
  ) {
    return url;
  }

  const patterns = [
    /(?:youtube\.com\/watch\?v=)([^?&/]+)/,
    /(?:youtube\.com\/embed\/)([^?&/]+)/,
    /(?:youtube\.com\/shorts\/)([^?&/]+)/,
    /(?:youtube\.com\/live\/)([^?&/]+)/,
    /(?:youtu\.be\/)([^?&/]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);

    if (match?.[1]) {
      return match[1];
    }
  }

  return "";
}

export function stripHtml(value?: string) {
  if (!value) return "";

  return value
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
}

export function formatDateTime(value?: string | null) {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not scheduled";
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDuration(minutes?: number | null) {
  if (!minutes) return "Not set";

  if (minutes < 60) {
    return `${minutes} mins`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (!remainingMinutes) {
    return `${hours} hr${hours > 1 ? "s" : ""}`;
  }

  return `${hours} hr ${remainingMinutes} mins`;
}

export function formatTimeAgo(date: string) {
  const createdTime = new Date(date).getTime();

  if (Number.isNaN(createdTime)) return "";

  const diffInSeconds = Math.floor((Date.now() - createdTime) / 1000);

  if (diffInSeconds < 60) return "Just now";

  const diffInMinutes = Math.floor(diffInSeconds / 60);

  if (diffInMinutes < 60) {
    return `${diffInMinutes} ${diffInMinutes === 1 ? "minute" : "minutes"} ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);

  if (diffInHours < 24) {
    return `${diffInHours} ${diffInHours === 1 ? "hour" : "hours"} ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInDays < 30) {
    return `${diffInDays} ${diffInDays === 1 ? "day" : "days"} ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);

  if (diffInMonths < 12) {
    return `${diffInMonths} ${diffInMonths === 1 ? "month" : "months"} ago`;
  }

  const diffInYears = Math.floor(diffInMonths / 12);

  return `${diffInYears} ${diffInYears === 1 ? "year" : "years"} ago`;
}

export function hasMeaningfulHtml(html?: string) {
  if (!html) return false;

  const text = html
    .replace(/<[^>]*>/g, "") // remove tags
    .replace(/&nbsp;/g, " ")
    .trim();

  return text.length > 0;
}

export async function openSafeLink(url?: string) {
  if (!url) {
    Toast.show({
      type: "error",
      text1: "Link not available",
    });
    return;
  }

  try {
    const canOpen = await Linking.canOpenURL(url);

    if (!canOpen) {
      Toast.show({
        type: "error",
        text1: "Unable to open link",
      });
      return;
    }

    await Linking.openURL(url);
  } catch (e) {
    Toast.show({
      type: "error",
      text1: "Something went wrong",
    });
  }
}
