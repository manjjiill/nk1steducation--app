import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../client";

type Quote = {
  charge: number;
  baseCharge?: number;
  bookDiscount?: number;
  paymentAdjustment?: number;
  estimatedDays: number | null;
  /** No courier branch is near the pin: the charge is an estimate. */
  approximate?: boolean;
  quotedAt: string;
};
export function useBookShipping(
  location: { lat: number; lng: number } | null,
  bookId: string,
  paymentMode: "ONLINE" | "COD" = "ONLINE",
) {
  const lat = location ? Number(location.lat.toFixed(6)) : undefined;
  const lng = location ? Number(location.lng.toFixed(6)) : undefined;
  const quote = useQuery({
    queryKey: ["book-shipping-quote", bookId, paymentMode, lat, lng],
    queryFn: async ({ signal }) => {
      const response = await apiFetch<{ data: Quote }>(
        `/v1/books/delivery/quote?lat=${lat}&lng=${lng}&bookId=${bookId}&paymentMode=${paymentMode}`,
        { method: "GET", optionalAuth: true, signal },
      );
      return response.data;
    },
    enabled: Boolean(location && bookId),
    staleTime: 30_000,
    retry: 1,
  });
  const charge =
    location && quote.data && !quote.isFetching && !quote.error
      ? quote.data.charge
      : null;
  return {
    quote,
    charge,
    ready: charge !== null,
    approximate: charge !== null && Boolean(quote.data?.approximate),
    live: true,
  };
}
