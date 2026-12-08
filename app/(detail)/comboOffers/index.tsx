import React, { useCallback } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { PageBanner } from "@/components/ui/PageBanner";
import { PullToRefresh } from "@/components/ui/PullToRefresh";

import type { ComboOffer } from "@/lib/api/comboOffer/comboOffer.type";
import ComboOfferCard from "@/components/ComboOffers/ComboOfferCard";
import { useComboOffers } from "@/lib/api/comboOffer/comboOffer.hook";
import NoResults from "@/components/ui/NoResults";

export default function ComboOffersPage() {
  const {
    comboOffers,
    isLoadingComboOffers,
    isFetchingComboOffers,
    errorComboOffers,
    refetchComboOffers,
  } = useComboOffers({
    type: "batch",
    status: "active",
    sort: "-createdAt",
  });

  const handleRefresh = useCallback(async () => {
    await refetchComboOffers();
  }, [refetchComboOffers]);

  const hasComboOffers = comboOffers.length > 0;

  return (
    <View className="flex-1 bg-[#f8f7ff]">
      <PullToRefresh
        onRefresh={handleRefresh}
        contentContainerClassName="flex-grow"
      >
        <PageBanner
          title="Combo Offers"
          subtitle="Learn more, save more with our specially bundled learning packages."
        />

        <View className="px-5 pt-8 pb-[10rem]">
          {isLoadingComboOffers && !hasComboOffers ? (
            <View className="min-h-[320px] items-center justify-center">
              <ActivityIndicator size="large" color="#6366f1" />

              <Text className="mt-4 font-saansMedium text-sm text-black/50">
                Loading Combo Offers...
              </Text>
            </View>
          ) : null}

          {errorComboOffers && !hasComboOffers ? (
            <View className="min-h-[320px] items-center justify-center px-5">
              <Text className="text-center tracking-tighter font-editorialRegular text-2xl text-light-primary">
                Unable to Load Combo Offers
              </Text>

              <Text className="mt-2 text-center font-saansRegular text-sm leading-5 text-black/50">
                {errorComboOffers instanceof Error
                  ? errorComboOffers.message
                  : "Something went wrong while loading combo offers."}
              </Text>

              <Pressable
                disabled={isFetchingComboOffers}
                onPress={() => {
                  void handleRefresh();
                }}
                className="mt-6 min-w-[140px] items-center rounded-full bg-light-primary px-6 py-3"
                style={({ pressed }) => ({
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                {isFetchingComboOffers ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text className="font-saansSemiBold text-sm uppercase text-white">
                    Try Again
                  </Text>
                )}
              </Pressable>
            </View>
          ) : null}

          {!isLoadingComboOffers && !errorComboOffers && !hasComboOffers ? (
            <View className="min-h-[320px] items-center justify-center px-5">
              <NoResults
                icon={require("@/assets/icons/3d/combo-offer.webp")}
                title="No combo offers available"
                description=" New learning packages will appear here when they become
                available."
              />
            </View>
          ) : null}

          {hasComboOffers ? (
            <View className="gap-y-8">
              {comboOffers.map((offer) => (
                <ComboOfferCard key={offer.id || offer._id} offer={offer} />
              ))}
            </View>
          ) : null}
        </View>
      </PullToRefresh>
    </View>
  );
}
