import React from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";

import { type Href, useLocalSearchParams } from "expo-router";

import { useBatchNotice } from "../../../lib/api/notice/notice.hook";
import { NoticeCard } from "../../Cards/Notice";
import NoResults from "../../ui/NoResults";
import { PageBanner } from "../../ui/PageBanner";

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * A single notice, opened from its notification. "Back" and the fallback both
 * lead to the batch's full notice list.
 */
const NoticeDetail = () => {
  const params = useLocalSearchParams();

  const batchId = firstParam(params.slug);
  const noticeId = firstParam(params.noticeId);

  const {
    data: notice,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useBatchNotice(batchId, noticeId);

  const noticeListHref = {
    pathname: "/batches/details/[slug]/notice",
    params: { slug: batchId },
  } as Href;

  return (
    <ScrollView
      className="flex-1 bg-white"
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-[2.5rem]">
        <PageBanner
          title="Notice"
          subtitle="Get the latest updates and announcements from your batch"
          backHref={noticeListHref}
        />
      </View>

      <View className="px-4">
        {isLoading ? (
          <View className="items-center justify-center py-20">
            <ActivityIndicator />

            <Text className="mt-3 text-sm text-gray-500">
              Loading notice...
            </Text>
          </View>
        ) : notice ? (
          <NoticeCard notice={notice} />
        ) : (
          <View className="pt-[3rem]">
            <NoResults
              icon={require("../../../assets/icons/3d/notice.webp")}
              title={error ? "Could not open this notice" : "Notice not found"}
              description="It may have been removed. Go back to see every notice for this batch."
              actionLabel="Try again"
              isActionLoading={isFetching}
              onAction={() => {
                void refetch();
              }}
              backButton
              backHref={noticeListHref}
            />
          </View>
        )}
      </View>
    </ScrollView>
  );
};

export default NoticeDetail;
