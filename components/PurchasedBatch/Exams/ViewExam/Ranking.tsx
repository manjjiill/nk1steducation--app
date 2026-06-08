import React, { useMemo } from "react";
import LeaderboardPodium, { LeaderboardUser } from "./LeaderboardPodium";
import LeaderboardCard from "./LeaderboardCard";
import moment from "moment";
import NoResults from "@/components/ui/NoResults";
import { ActivityIndicator, Text, View } from "react-native";
import { ExamAccessState } from "./Tabs";
import { Exam } from "@/lib/api/exam/exam.type";
import { ExamAttempt } from "@/lib/api/exam/attempt/attempt.type";
import { useExamLeaderboardSocket } from "@/lib/api/exam/attempt/useExamLeaderboardSocket";
import { FlatList } from "react-native-gesture-handler";
import type { ExamLeaderboardItem } from "@/lib/api/exam/attempt/attempt.type";

type Props = {
  exam: Exam;
  attempt?: ExamAttempt | null;
  state: ExamAccessState;
};

function toLeaderboardUser(item: ExamLeaderboardItem): LeaderboardUser {
  return {
    id: item._id,
    rank: item.rank ?? 0,
    name: item.user?.name ?? "Unknown User",
    score: item.score ?? 0,
    timeTakenSeconds: item.timeTakenSeconds ?? 0,
    photo: item.user?.photo ?? null,
  };
}

export default function Ranking({ exam, attempt, state }: Props) {
  const hasSubmitted =
    attempt?.status === "submitted" || attempt?.status === "auto_submitted";

  const canShowRanking = useMemo(() => {
    if (!exam?.resultMode) return false;

    if (exam.resultMode === "result_instant") {
      return hasSubmitted;
    }

    if (exam.resultMode === "result_after_end") {
      if (!exam.leaderboardFinalizedAt) return false;

      return moment().isSameOrAfter(moment(exam.leaderboardFinalizedAt));
    }

    return false;
  }, [exam?.resultMode, exam?.leaderboardFinalizedAt, hasSubmitted]);

  const {
    leaderboard,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useExamLeaderboardSocket(exam._id, canShowRanking);

  const hiddenMessage = useMemo(() => {
    if (exam.resultMode === "result_instant") {
      return {
        title: "Ranking will be available after submission",
        description: "Submit your exam first to view the ranking.",
      };
    }

    if (exam.resultMode === "result_after_end") {
      if (exam.leaderboardFinalizedAt) {
        return {
          title: "Ranking is not available yet",
          description: `Ranking will be available after ${moment(
            exam.leaderboardFinalizedAt,
          ).format("YYYY MMM DD, hh:mm A")}.`,
        };
      }

      return {
        title: "Ranking is not available yet",
        description:
          "Ranking will be available once the leaderboard is finalized.",
      };
    }

    return {
      title: "Ranking is not available",
      description: "Ranking cannot be shown right now.",
    };
  }, [exam.resultMode, exam.leaderboardFinalizedAt]);

  const leaderboardUsers = leaderboard.map(toLeaderboardUser);

  const podium = leaderboardUsers.slice(0, 3);
  const rest = leaderboardUsers.slice(3);

  const handleLoadMore = () => {
    if (!hasNextPage || isFetchingNextPage) return;

    fetchNextPage();
  };

  if (!canShowRanking) {
    return (
      <NoResults
        icon={require("@/assets/icons/3d/clock.webp")}
        title={hiddenMessage.title}
        description={hiddenMessage.description}
      />
    );
  }

  if (isLoading) {
    return (
      <View className="mt-10 items-center justify-center">
        <ActivityIndicator />
        <Text className="mt-3 font-saansMedium text-sm text-gray-500">
          Loading leaderboard...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <NoResults
        icon={require("@/assets/icons/3d/no-result.webp")}
        title="Unable to load ranking"
        description={error}
      />
    );
  }

  if (!leaderboard.length) {
    return (
      <NoResults
        icon={require("@/assets/icons/3d/no-result.webp")}
        title="No ranking data yet"
        description="Ranking will appear once submissions are available."
      />
    );
  }

  return (
    <View className="gap-y-5">
      <LeaderboardPodium users={podium} />

      <FlatList
        data={rest}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        contentContainerClassName="mt-[2.5rem] gap-y-[1.5rem]"
        renderItem={({ item }) => <LeaderboardCard item={item} />}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        refreshing={false}
        onRefresh={refetch}
        ListFooterComponent={
          <View>
            {isFetchingNextPage ? (
              <View className="mt-6 items-center justify-center">
                <ActivityIndicator />
              </View>
            ) : null}

            {!hasNextPage && leaderboard.length > 50 ? (
              <Text className="mt-6 text-center text-sm text-gray-500">
                You have reached the end of the leaderboard.
              </Text>
            ) : null}
          </View>
        }
      />
    </View>
  );
}
