import React from "react";
import Discussion from "@/components/PurchasedBatch/Discussion";
import { useLocalSearchParams } from "expo-router";
import { useMyDiscussionRestrictionStatus } from "@/lib/api/discussion/discussion.hook";

const DiscussionPage = () => {
  const { slug } = useLocalSearchParams();

  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const { data: restrictionStatus } =
    useMyDiscussionRestrictionStatus(batchSlug);

  return <Discussion restrictionStatus={restrictionStatus} />;
};

export default DiscussionPage;
