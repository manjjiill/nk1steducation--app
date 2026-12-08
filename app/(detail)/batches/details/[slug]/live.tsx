import React from "react";
import { useLocalSearchParams } from "expo-router";
import Live from "../../../../../components/PurchasedBatch/Live";
import { useTrackBatchSection } from "@/lib/batch/lastPage";

const LivePage = () => {
  const { slug } = useLocalSearchParams();
  // Remembered as the batch's last page (see the Explore page).
  useTrackBatchSection(Array.isArray(slug) ? slug[0] : slug, "live");

  return <Live />;
};

export default LivePage;
