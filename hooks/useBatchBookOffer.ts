import { useCallback, useState } from "react";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";

import { getPublicBatch } from "@/lib/api/batch/batch.api";
import type { Batch } from "@/lib/api/batch/batch.type";
import {
  getPublicBookOffer,
  hasBookOffer,
  type PublicBookOffer,
} from "@/lib/api/book/book.type";

export type BookCheckoutMode = "bundle" | "book";

/**
 * Buy Now on a batch that may come with a printed book.
 *
 * The batch list and category endpoints send only the book's id, so the
 * batch is fetched in full (the same cached query as its detail page) to
 * get the book, and to learn whether it is still on sale.
 */
export function useBatchBookOffer(batch: Pick<Batch, "slug" | "bookOffer">) {
  const queryClient = useQueryClient();

  // Kept after closing so the sheet can animate out with its content.
  const [sheetOffer, setSheetOffer] = useState<PublicBookOffer | null>(null);
  const [isBuyOptionsVisible, setIsBuyOptionsVisible] = useState(false);
  const [isResolvingOffer, setIsResolvingOffer] = useState(false);

  const hasOffer = hasBookOffer(batch.bookOffer);
  const offer = getPublicBookOffer(batch.bookOffer);

  /** Opens the buy options when the book is on sale; false otherwise. */
  const openBuyOptions = useCallback(async (): Promise<boolean> => {
    if (!hasBookOffer(batch.bookOffer)) return false;

    let resolved = getPublicBookOffer(batch.bookOffer);

    if (!resolved && batch.slug) {
      setIsResolvingOffer(true);

      try {
        const fullBatch = await queryClient.fetchQuery({
          queryKey: ["batches", "public", batch.slug],
          queryFn: () => getPublicBatch(batch.slug),
          staleTime: 1000 * 60 * 30,
        });

        resolved = getPublicBookOffer(fullBatch?.bookOffer);
      } catch {
        // Fall back to buying the batch on its own.
        resolved = null;
      } finally {
        setIsResolvingOffer(false);
      }
    }

    if (!resolved?.book.inStock) return false;

    setSheetOffer(resolved);
    setIsBuyOptionsVisible(true);
    return true;
  }, [batch.bookOffer, batch.slug, queryClient]);

  const closeBuyOptions = useCallback(() => setIsBuyOptionsVisible(false), []);

  const goToBookCheckout = useCallback(
    (mode: BookCheckoutMode) => {
      router.push({
        pathname: "/checkout/book/[slug]",
        params: { slug: batch.slug, mode },
      } as never);
    },
    [batch.slug],
  );

  return {
    hasOffer,
    offer,
    sheetOffer,
    isBuyOptionsVisible,
    isResolvingOffer,
    openBuyOptions,
    closeBuyOptions,
    goToBookCheckout,
  };
}
