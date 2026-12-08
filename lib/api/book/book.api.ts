import { apiFetch } from "../client";
import type { PublicOfferBook } from "./book.type";

type StoreBooksResponse = {
  status: "success" | "fail";
  message?: string;
  data?: { books?: PublicOfferBook[] };
};

/** Printed books on sale on their own (the store), active ones only. */
export async function getStoreBooks(): Promise<PublicOfferBook[]> {
  const response = await apiFetch<StoreBooksResponse>("/v1/books/store", {
    method: "GET",
    optionalAuth: true,
  });

  if (response.status !== "success") {
    throw new Error(response.message || "Could not load the books.");
  }

  return response.data?.books ?? [];
}
