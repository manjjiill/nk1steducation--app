import React, { useCallback, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import Toast from "react-native-toast-message";

import { PageBanner } from "@/components/ui/PageBanner";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import NoResults from "@/components/ui/NoResults";
import { RupeeText } from "@/components/ui/Price";
import BookStoreCard from "@/components/Cards/BookStoreCard";
import BookDetailsSheet from "@/components/BookOffer/BookDetailsSheet";
import { useAuth } from "@/lib/api/auth/auth.hook";
import { useStoreBooks } from "@/lib/api/book/book.hook";
import type { PublicOfferBook } from "@/lib/api/book/book.type";

/**
 * The book store: printed books bought on their own, delivered to a spot
 * pinned on the map. Mirrors the website's /store.
 */
export default function StoreScreen() {
  const { user } = useAuth();
  const { books, isLoadingBooks, errorBooks, refetchBooks } = useStoreBooks();

  const [selected, setSelected] = useState<PublicOfferBook | null>(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  const handleRefresh = useCallback(async () => {
    await refetchBooks();
  }, [refetchBooks]);

  const openDetails = (book: PublicOfferBook, quantity: number) => {
    setSelectedQuantity(quantity);
    setSelected(book);
  };

  const buy = (book: PublicOfferBook, quantity: number) => {
    if (!user) {
      Toast.show({
        type: "info",
        text1: "Login required",
        text2: "Please login before buying a book.",
      });
      router.push("/(auth)/auth");
      return;
    }

    setSelected(null);
    router.push({
      pathname: "/checkout/book/[slug]",
      params: { slug: book._id, mode: "store", quantity: String(quantity) },
    } as never);
  };

  return (
    <View className="flex-1 bg-[#f8f7ff]">
      <PullToRefresh
        onRefresh={handleRefresh}
        contentContainerClassName="flex-grow"
      >
        <PageBanner
          title="Books"
          subtitle="Printed books delivered to your door. Free delivery inside Kathmandu Valley."
        />

        <View className="gap-[2.5rem] px-5 pb-[10rem] pt-10">
          {isLoadingBooks && books.length === 0 ? (
            <View className="min-h-[320px] items-center justify-center">
              <ActivityIndicator size="large" color="#5749da" />
              <RupeeText className="mt-4 font-saansMedium text-sm text-black/50">
                Loading books...
              </RupeeText>
            </View>
          ) : errorBooks && books.length === 0 ? (
            <NoResults
              icon={require("../../../assets/icons/3d/no-result.webp")}
              title="Couldn't load the books"
              description="Check your internet connection and try again."
              actionLabel="Try again"
              onAction={() => void refetchBooks()}
            />
          ) : books.length === 0 ? (
            <NoResults
              icon={require("../../../assets/icons/3d/store.webp")}
              title="No books on sale yet"
              description="New printed books will show up here. Check back soon."
            />
          ) : (
            books.map((book, index) => (
              <BookStoreCard
                key={book._id}
                book={book}
                index={index}
                onDetails={(quantity) => openDetails(book, quantity)}
                onBuy={(quantity) => buy(book, quantity)}
              />
            ))
          )}
        </View>
      </PullToRefresh>

      {selected ? (
        <BookDetailsSheet
          book={selected}
          initialQuantity={selectedQuantity}
          onClose={() => setSelected(null)}
          onBuy={(quantity) => buy(selected, quantity)}
        />
      ) : null}
    </View>
  );
}
