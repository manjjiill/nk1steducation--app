import { useEffect, useMemo, useState } from "react";
import { AppState, AppStateStatus } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/lib/socket";
import { useExamLeaderboard } from "@/lib/api/exam/attempt/attempt.hook";

type LeaderboardUpdatedPayload = {
  examId: string;
};

type LeaderboardErrorPayload = {
  message?: string;
};

export function useExamLeaderboardSocket(examId?: string, enabled = true) {
  const queryClient = useQueryClient();
  const [socketError, setSocketError] = useState<string | null>(null);

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useExamLeaderboard(examId, enabled);

  useEffect(() => {
    if (!enabled || !examId) return;

    setSocketError(null);

    const socket = getSocket();

    const joinLeaderboard = () => {
      socket.emit("leaderboard:join", { examId });
    };

    const leaveLeaderboard = () => {
      socket.emit("leaderboard:leave", { examId });
    };

    const handleConnect = () => {
      setSocketError(null);
      joinLeaderboard();
    };

    const handleJoined = () => {
      setSocketError(null);
    };

    const handleUpdated = (payload: LeaderboardUpdatedPayload) => {
      if (payload.examId !== examId) return;

      queryClient.invalidateQueries({
        queryKey: ["exam-leaderboard", examId],
      });
    };

    const handleError = (err: LeaderboardErrorPayload) => {
      setSocketError(err?.message || "Unable to join leaderboard");
    };

    const handleDisconnect = () => {
      // Do not show an error immediately. Socket.IO may reconnect automatically.
    };

    joinLeaderboard();

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("leaderboard:joined", handleJoined);
    socket.on("leaderboard:updated", handleUpdated);
    socket.on("leaderboard:error", handleError);

    return () => {
      leaveLeaderboard();

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("leaderboard:joined", handleJoined);
      socket.off("leaderboard:updated", handleUpdated);
      socket.off("leaderboard:error", handleError);
    };
  }, [examId, enabled, queryClient]);

  useEffect(() => {
    if (!enabled || !examId) return;

    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState !== "active") return;

      const socket = getSocket();

      if (!socket.connected) {
        socket.connect();
      }

      socket.emit("leaderboard:join", { examId });

      refetch();
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );

    return () => {
      subscription.remove();
    };
  }, [examId, enabled, refetch]);

  const leaderboard = useMemo(() => {
    return data?.pages.flatMap((page) => page.data.leaderboard ?? []) ?? [];
  }, [data?.pages]);

  const totalItems = data?.pages?.[0]?.dataCount ?? 0;

  return {
    leaderboard,
    totalItems,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
    error: socketError || (error instanceof Error ? error.message : null),
  };
}
