import React from "react";
import { useLocalSearchParams } from "expo-router";
import Notes from "../../../../../components/PurchasedBatch/Notes";
import { useTrackBatchSection } from "@/lib/batch/lastPage";

const NotesPage = () => {
  const { slug } = useLocalSearchParams();
  // Remembered as the batch's last page (see the Explore page).
  useTrackBatchSection(Array.isArray(slug) ? slug[0] : slug, "notes");

  return <Notes />;
};

export default NotesPage;
