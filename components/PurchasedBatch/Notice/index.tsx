import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { PageBanner } from "../../ui/PageBanner";
import type { Notice as NoticeType } from "../../../lib/api/notice/notice.type";
import { useBatchNotices } from "../../../lib/api/notice/notice.hook";
import { NoticeCard } from "../../Cards/Notice";
import { InfiniteScrollLoader } from "../../ui/InfiniteScrollLoader";
import { useLocalSearchParams } from "expo-router";
import NoResults from "../../ui/NoResults";

const LIMIT = 10;

const Notice = () => {
  const [page, setPage] = useState(1);
  const [notices, setNotices] = useState<NoticeType[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const { slug } = useLocalSearchParams();
  const batchSlug = Array.isArray(slug) ? slug[0] : slug;

  const { data, isLoading, isFetching, refetch } = useBatchNotices(batchSlug, {
    page,
    limit: LIMIT,
  });

  const total = data?.dataCount ?? 0;

  const hasMore = useMemo(() => {
    return notices.length < total;
  }, [notices.length, total]);

  useEffect(() => {
    const newNotices = data?.notices ?? [];

    if (page === 1) {
      setNotices(newNotices);
      return;
    }

    setNotices((prev) => {
      const existingIds = new Set(prev.map((item) => item._id));

      const uniqueNewNotices = newNotices.filter(
        (item) => !existingIds.has(item._id),
      );

      return [...prev, ...uniqueNewNotices];
    });
  }, [data, page]);

  const handleLoadMore = () => {
    if (isFetching || !hasMore || isLoading) return;

    setPage((prev) => prev + 1);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setPage(1);

    await refetch();

    setRefreshing(false);
  };

  if (isLoading && page === 1) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator />
        <Text className="mt-3 text-sm text-gray-500">Loading notices...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <FlatList
        data={null}
        keyExtractor={(item) => item._id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 120,
          paddingHorizontal: 16,
        }}
        ListHeaderComponent={
          <View className="-mx-4 mb-[2.5rem]">
            <PageBanner
              title="Notice"
              subtitle="Get the latest updates and announcements from your batch"
              backHref={{
                pathname: "/batches/details/[slug]",
                params: {
                  slug: batchSlug,
                },
              }}
            />
          </View>
        }
        renderItem={({ item }) => <NoticeCard notice={item} />}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          !isLoading ? (
            <View className="pt-[5rem]">
              <NoResults
                icon={require("../../../assets/icons/3d/notice.webp")}
                title="No notice found"
                description="Please check back after some time to get notified about batch updates!"
                backButton
                backHref={{
                  pathname: "/batches/details/[slug]",
                  params: {
                    slug: batchSlug,
                  },
                }}
              />
            </View>
          ) : null
        }
        ListFooterComponent={
          notices.length > 0 && (hasMore || (isFetching && page > 1)) ? (
            <InfiniteScrollLoader
              loading={isFetching && page > 1}
              hasMore={hasMore}
            />
          ) : null
        }
      />
    </View>
  );
};

export default Notice;
