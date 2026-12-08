import React from "react";
import { useLocalSearchParams } from "expo-router";
import RecordedVideos from "../../../../../components/PurchasedBatch/RecordedVideos";
import { useTrackBatchSection } from "@/lib/batch/lastPage";

const RecordedVideosPage = () => {
  const { slug } = useLocalSearchParams();
  // Remembered as the batch's last page (see the Explore page).
  useTrackBatchSection(Array.isArray(slug) ? slug[0] : slug, "videos");

  return <RecordedVideos />;
};

export default RecordedVideosPage;
