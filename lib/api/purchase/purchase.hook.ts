import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  checkPurchaseStatus,
  createPurchase,
  getPaymentInstruments,
} from "./purchase.api";

import type {
  CheckPurchaseStatusResult,
  CreatePurchaseInput,
  CreatePurchaseResult,
  GroupedInstrument,
} from "./purchase.type";

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, milliseconds);
  });

export function useCreatePurchase() {
  const queryClient = useQueryClient();

  const mutation = useMutation<
    CreatePurchaseResult,
    Error,
    CreatePurchaseInput
  >({
    mutationFn: createPurchase,

    onSuccess: async (result) => {
      /*
       * Free and COD orders have no online payment data.
       */
      if (!result.paymentData) {
        await queryClient.invalidateQueries({ queryKey: ["store-books"] });
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: ["batches"],
          }),

          queryClient.invalidateQueries({
            queryKey: ["userBatches"],
          }),

          queryClient.invalidateQueries({
            queryKey: ["currentUser"],
          }),
        ]);
      }
    },
  });

  return {
    createPurchase: mutation.mutateAsync,
    isCreatingPurchase: mutation.isPending,
    createPurchaseError: mutation.error,
    resetCreatePurchase: mutation.reset,
  };
}

export function usePaymentInstruments() {
  const query = useQuery<GroupedInstrument[], Error>({
    queryKey: ["payment-instruments"],

    queryFn: getPaymentInstruments,

    staleTime: 1000 * 60 * 30,

    gcTime: 1000 * 60 * 60,

    retry: false,

    refetchOnWindowFocus: false,
  });

  return {
    instruments: query.data ?? [],

    isLoadingInstruments: query.isLoading,

    isFetchingInstruments: query.isFetching,

    instrumentsError: query.error,

    refetchInstruments: query.refetch,
  };
}

export function usePurchaseActions() {
  const queryClient = useQueryClient();

  const mutation = useMutation<
    CheckPurchaseStatusResult,
    Error,
    {
      merchantTxnId: string;
    }
  >({
    mutationFn: async ({ merchantTxnId }) => {
      let lastResult: CheckPurchaseStatusResult | undefined;

      /*
       * Payment may be marked PAID before the
       * BatchAccess worker finishes.
       */
      for (let attempt = 0; attempt < 15; attempt += 1) {
        const result = await checkPurchaseStatus(merchantTxnId);

        lastResult = result;

        if (
          result.purchaseStatus === "FAILED" ||
          (result.purchaseStatus === "PAID" && result.fulfilled)
        ) {
          return result;
        }

        await wait(1000);
      }

      if (!lastResult) {
        throw new Error("Payment status could not be confirmed");
      }

      return lastResult;
    },

    onSuccess: async (result) => {
      if (result.purchaseStatus !== "PAID") {
        return;
      }

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["batches"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["batches", "purchased", "me"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["purchases"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["combo-offers"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["currentUser"],
        }),
      ]);
    },
  });

  return {
    checkStatus: mutation.mutateAsync,

    isCheckingStatus: mutation.isPending,

    checkStatusError: mutation.error,

    resetCheckStatus: mutation.reset,
  };
}
