import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CreatePurchaseInput, PurchaseResponse } from "./purchase.type";
import { createPurchase } from "./purchase.api";

export function useCreatePurchase() {
  const queryClient = useQueryClient();

  const mutation = useMutation<PurchaseResponse, Error, CreatePurchaseInput>({
    mutationFn: createPurchase,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["batches", "purchased", "me"],
      });

      queryClient.invalidateQueries({
        queryKey: ["currentUser"],
      });

      queryClient.invalidateQueries({
        queryKey: ["batches"],
      });
    },
  });

  return {
    createPurchase: mutation.mutateAsync,
    isCreatingPurchase: mutation.isPending,
    errorCreatePurchase: mutation.error,
  };
}
