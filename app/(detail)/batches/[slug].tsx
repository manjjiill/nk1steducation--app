import ParticipantsStack from "../../../components/ui/ParticipantsStack";
import ContentCard from "../../../components/Cards/Content";
import NoResults from "../../../components/ui/NoResults";
import { View, Image, Text, ActivityIndicator, Platform } from "react-native";
import { PageBanner } from "../../../components/ui/PageBanner";
import { H1, P } from "../../../components/ui/Typography";
import { Button } from "../../../components/ui/Button";
import { useLocalSearchParams, useRouter } from "expo-router";
import { usePublicBatch } from "../../../lib/api/batch/batch.hook";
import { useMemo, useState } from "react";
import { getYoutubeVideoId, hasMeaningfulHtml } from "../../../utils";
import { RichText } from "../../../components/ui/RichText";
import Toast from "react-native-toast-message";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { getLocales } from "expo-localization";
import { useAuth } from "@/lib/api/auth/auth.hook";
import { useEnrollmentGate } from "@/hooks/useEnrollmentGate";
import { useCreatePurchase } from "@/lib/api/purchase/purchase.hook";
import { useQueryClient } from "@tanstack/react-query";
import { FreeEnrollModal } from "@/components/Modals/FreeEnroll";
import EnrollmentProfileModal from "@/components/Modals/EnrollmentProfileModal";
import { isEnrollmentProfileRequiredError } from "@/utils/isEnrollmentProfileRequiredError";
import { showErrorToast } from "@/utils/showErrorToast";
import { useAppleStore } from "@/providers/AppleStoreProvider";
import { getDisplayedEnrollmentCount } from "@/utils/batchEnrollment";
import FastYoutubeIntro from "@/components/ui/FastYoutubeIntro";
import BookInfoCard from "@/components/BookOffer/BookInfoCard";
import BuyOptionsSheet from "@/components/BookOffer/BuyOptionsSheet";
import { useBatchBookOffer } from "@/hooks/useBatchBookOffer";
import { Ionicons } from "@expo/vector-icons";
import { useBatchTermsGate } from "@/hooks/useBatchTermsGate";
import Animated, { FadeInDown } from "react-native-reanimated";

const participantImages = [
  require("../../../assets/images/participants/1.jpeg"),
  require("../../../assets/images/participants/2.webp"),
  require("../../../assets/images/participants/3.jpeg"),
  require("../../../assets/images/participants/1.jpeg"),
  require("../../../assets/images/participants/2.webp"),
  require("../../../assets/images/participants/3.jpeg"),
];

const participants = participantImages.map((avatar, index) => ({
  id: String(index + 1),
  avatar,
}));

function getAppleProductId(productId: string) {
  return `batch.${productId}`;
}

export default function BatchDetails() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { slug } = useLocalSearchParams();
  const { user, isLoadingUser } = useAuth();
  // Manually added students accept the terms before Explore opens the batch.
  const termsGate = useBatchTermsGate();
  const enrollmentGate = useEnrollmentGate();
  const { createPurchase, isCreatingPurchase } = useCreatePurchase();
  const { products, isFetchingProducts, hasFetchedProducts } = useAppleStore();
  const [isFreeEnrollModalVisible, setIsFreeEnrollModalVisible] =
    useState(false);

  const batchIdOrSlug = Array.isArray(slug) ? slug[0] : slug;

  const { batch, isLoadingBatch, errorBatch, refetchBatch } =
    usePublicBatch(batchIdOrSlug);

  const displayCount = batch ? getDisplayedEnrollmentCount(batch) : null;

  const bookOffer = useBatchBookOffer({
    slug: batch?.slug ?? batchIdOrSlug ?? "",
    bookOffer: batch?.bookOffer,
  });

  const detailsVideo = batch?.detailsVideo?.trim() ?? "";
  const parsedVideoId = getYoutubeVideoId(detailsVideo);
  const videoId = /^[A-Za-z0-9_-]{11}$/.test(parsedVideoId)
    ? parsedVideoId
    : "";

  const isNepalRegion = useMemo(
    () =>
      getLocales().some((locale) => locale.regionCode?.toUpperCase() === "NP"),
    [],
  );

  const useAppleIAP = Platform.OS === "ios" && !isNepalRegion;
  const useLocalPayment =
    Platform.OS === "android" || (Platform.OS === "ios" && isNepalRegion);

  const actualPrice = batch?.actualPrice ?? 0;
  const offerPrice = batch?.offerPrice;
  const hasDiscount =
    typeof offerPrice === "number" &&
    offerPrice > 0 &&
    offerPrice < actualPrice;
  const displayPrice = hasDiscount ? offerPrice : actualPrice;
  const isFreeBatch = displayPrice === 0;

  const appleProductId = batch?._id ? getAppleProductId(batch._id) : "";
  const appleProduct = useMemo(
    () => products.find((product) => product.id === appleProductId),
    [appleProductId, products],
  );
  const isApplePriceLoading =
    useAppleIAP && (isFetchingProducts || !hasFetchedProducts);
  /*
   * No price on the button: with a book offer the amount depends on what
   * the student picks next. App Store prices still show (no book there).
   */
  const buyNowTitle = useAppleIAP
    ? appleProduct?.displayPrice
      ? `Buy Now • ${appleProduct.displayPrice}`
      : isApplePriceLoading
        ? "Loading App Store Price..."
        : "Buy Now"
    : bookOffer.isResolvingOffer
      ? "Loading..."
      : "Buy Now";

  const course =
    batch?.course && typeof batch.course === "object" ? batch.course : null;
  const courseName = course ? course.name || course.title || "" : "";
  const categoryName =
    course?.category && typeof course.category === "object"
      ? course.category.name?.trim() || ""
      : "";

  const hasOverview = hasMeaningfulHtml(batch?.description);

  const handleRefresh = async () => {
    await refetchBatch?.();
  };

  if (isLoadingBatch) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator />
        <Text className="mt-3 font-saansMedium text-gray-500">
          Loading batches...
        </Text>
      </View>
    );
  }

  // Only when there is nothing to show: a failed refresh keeps the batch
  // that is already on screen.
  if (!batch && errorBatch) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center px-6">
        <NoResults
          icon={require("../../../assets/icons/3d/no-result.webp")}
          title="Could not load this batch"
          description="Check your internet connection and try again."
          actionLabel="Try again"
          onAction={() => void refetchBatch()}
          backButton={true}
        />
      </View>
    );
  }

  if (!batch) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center px-6">
        <NoResults
          icon={require("../../../assets/icons/3d/no-result.webp")}
          title="No batches found"
          description="There are no batches available right now."
          backButton={true}
        />
      </View>
    );
  }

  const requireAuthentication = () => {
    if (user) {
      return true;
    }

    Toast.show({
      type: "info",
      text1: "Login required",
      text2: "Please login before enrolling in a batch.",
    });

    router.push("/(auth)/auth");

    return false;
  };

  const openFreeEnrollment = () => {
    if (!requireAuthentication()) {
      return;
    }

    enrollmentGate.continueWithEnrollmentCheck(() => {
      setIsFreeEnrollModalVisible(true);
    });
  };

  const handleFreeEnroll = async () => {
    try {
      const response = await createPurchase({
        productType: "BATCH",
        product: batch._id,
        client: "MOBILE",
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["batches"] }),
        queryClient.invalidateQueries({ queryKey: ["userBatches"] }),
        queryClient.invalidateQueries({ queryKey: ["currentUser"] }),
      ]);

      setIsFreeEnrollModalVisible(false);

      Toast.show({
        type: "success",
        text1: "Enrolled successfully",
        text2: response.message ?? "This batch has been added to your batches.",
      });

      router.replace("/profile/batches" as any);
    } catch (error) {
      if (isEnrollmentProfileRequiredError(error)) {
        setIsFreeEnrollModalVisible(false);

        enrollmentGate.requireEnrollment(() => {
          setIsFreeEnrollModalVisible(true);
        });

        return;
      }

      showErrorToast(error, "Enrollment failed");
    }
  };

  const navigateToLocalCheckout = () => {
    router.push({
      pathname: "/checkout/batch/[slug]",
      params: {
        slug: batch.slug,
        id: batch._id,
        productType: "BATCH",
        title: batch.title,
        actualPrice: String(batch.actualPrice ?? 0),
        offerPrice: String(batch.offerPrice ?? 0),
        thumbnail: batch.thumbnail ?? "",
        courseName,
      },
    });
  };

  const navigateToAppleCheckout = () => {
    router.push({
      pathname: "/checkout/apple/[slug]" as any,
      params: {
        slug: batch.slug,
        id: batch._id,
        productType: "BATCH",
        title: batch.title,
        productId: getAppleProductId(batch._id),
        thumbnail: batch.thumbnail ?? "",
        courseName,
      },
    });
  };

  const handleBuyNow = () => {
    if (!batch._id || !batch.slug) {
      Toast.show({
        type: "error",
        text1: "Invalid batch",
      });

      return;
    }

    if (!requireAuthentication()) {
      return;
    }

    enrollmentGate.continueWithEnrollmentCheck(() => {
      if (useLocalPayment) {
        // With a printed book: choose the batch, the book, or both.
        void bookOffer.openBuyOptions().then((opened) => {
          if (!opened) navigateToLocalCheckout();
        });
        return;
      }

      if (useAppleIAP) {
        navigateToAppleCheckout();
        return;
      }

      Toast.show({
        type: "error",
        text1: "Payment unavailable",
        text2: "Unable to determine a payment method.",
      });
    });
  };

  return (
    <View className="flex-1 bg-gray-50">
      <PullToRefresh
        onRefresh={handleRefresh}
        contentContainerClassName="pb-[8.5rem] flex-grow"
      >
        <PageBanner type="singleBatch" backHref={"/batches"}>
          <View className="mt-[1.5rem] w-full">
            <H1 className="font-editorialLight !text-3xl">{batch.title}</H1>

            <View className="flex flex-col gap-y-2 mt-5">
              <View className="flex flex-row items-center gap-4">
                <View className="w-[2.75rem] flex items-center justify-center h-auto aspect-square rounded-full bg-light-primary/20">
                  <Image
                    source={require("../../../assets/icons/person.png")}
                    className="h-6 w-6"
                    resizeMode="contain"
                  />
                </View>

                <Text className="flex-1 font-saansMedium tracking-tighter text-base text-black/80">
                  {categoryName || courseName ? (
                    <>
                      For{" "}
                      <Text className="font-saansSemiBold capitalize text-light-primary">
                        {categoryName || courseName}
                      </Text>
                    </>
                  ) : (
                    "For Students"
                  )}
                </Text>
              </View>
            </View>

            <View className="mt-[1.5rem] border-t border-black/10 pt-[1.5rem] flex-row items-center justify-between">
              <ParticipantsStack
                participants={participants}
                totalParticipants={participants.length}
              />

              {displayCount !== null && (
                <P
                  className="text-sm uppercase font-saansSemiBold !text-light-primary tracking-tighter"
                  accessibilityLabel={`${displayCount} or more students enrolled`}
                >
                  {`${displayCount}+ ENROLLED`}
                </P>
              )}
            </View>
          </View>

          <View className="flex-row gap-3 mt-[2.5rem]">
            {batch?.isPurchased ? (
              <Button
                variant="blockPrimary"
                title="Explore"
                loading={termsGate.checking}
                onPress={() =>
                  void termsGate.openExplore({
                    batchId: batch._id,
                    batchTitle: batch.title,
                    open: () =>
                      router.push(`/batches/details/${batch.slug}` as any),
                  })
                }
                className="w-full"
                textClassName="uppercase font-saansBold text-sm"
              />
            ) : isFreeBatch ? (
              <Button
                variant="blockPrimary"
                title={isCreatingPurchase ? "Enrolling..." : "Free Enroll"}
                disabled={isCreatingPurchase || isLoadingUser}
                onPress={openFreeEnrollment}
                className="w-full"
                textClassName="uppercase font-saansBold text-sm"
              />
            ) : (
              <Button
                variant="blockPrimary"
                title={buyNowTitle}
                disabled={isLoadingUser || bookOffer.isResolvingOffer}
                onPress={handleBuyNow}
                className="w-full"
                textClassName="uppercase font-saansBold text-sm"
              />
            )}
          </View>
        </PageBanner>

        <View className="mt-[2.5rem] mb-[2.5rem] w-[90%] self-center gap-y-6">
          {bookOffer.offer ? (
            <BookInfoCard
              offer={bookOffer.offer}
              batchPrice={displayPrice}
              showPrices={useLocalPayment}
              isOwned={Boolean(batch.isPurchased)}
              onBuyBundle={
                useLocalPayment
                  ? () => {
                      if (!requireAuthentication()) return;
                      // Joining the batch needs the enrollment details first.
                      enrollmentGate.continueWithEnrollmentCheck(() => {
                        bookOffer.goToBookCheckout("bundle");
                      });
                    }
                  : undefined
              }
              onOrderBook={
                useLocalPayment
                  ? () => {
                      if (requireAuthentication()) {
                        bookOffer.goToBookCheckout("book");
                      }
                    }
                  : undefined
              }
            />
          ) : null}

          {videoId ? (
            <ContentCard title="Introduction Video">
              <FastYoutubeIntro height={200} videoId={videoId} />
            </ContentCard>
          ) : null}

          {hasOverview ? (
            <ContentCard title="Batch Overview">
              <RichText html={batch.description} />
            </ContentCard>
          ) : null}

          {!bookOffer.offer && !videoId && !hasOverview ? (
            <BatchDetailsComingSoon
              lectureMode={batch.lectureMode}
              courseName={courseName}
              categoryName={categoryName}
            />
          ) : null}
        </View>
      </PullToRefresh>

      {termsGate.termsModal}

      <FreeEnrollModal
        visible={isFreeEnrollModalVisible}
        batchTitle={batch.title}
        isLoading={isCreatingPurchase}
        onClose={() => setIsFreeEnrollModalVisible(false)}
        onConfirm={handleFreeEnroll}
      />

      <EnrollmentProfileModal
        visible={enrollmentGate.enrollmentModalVisible}
        onClose={enrollmentGate.closeEnrollmentModal}
        onCompleted={enrollmentGate.completeEnrollment}
      />

      {bookOffer.sheetOffer ? (
        <BuyOptionsSheet
          visible={bookOffer.isBuyOptionsVisible}
          onClose={bookOffer.closeBuyOptions}
          batchTitle={batch.title}
          batchThumbnail={batch.thumbnail}
          batchPrice={displayPrice}
          book={bookOffer.sheetOffer.book}
          combinedPrice={bookOffer.sheetOffer.combinedPrice}
          onContinue={(option) => {
            bookOffer.closeBuyOptions();

            if (option === "batch") navigateToLocalCheckout();
            else bookOffer.goToBookCheckout(option);
          }}
        />
      ) : null}
    </View>
  );
}

/**
 * Shown when a batch has no book, introduction video or overview yet:
 * what is known about it, instead of an empty page.
 */
function BatchDetailsComingSoon({
  lectureMode,
  courseName,
  categoryName,
}: {
  lectureMode?: string;
  courseName: string;
  categoryName: string;
}) {
  type Fact = { icon: keyof typeof Ionicons.glyphMap; text: string };

  const candidates: (Fact | null)[] = [
    lectureMode === "LIVE"
      ? { icon: "videocam-outline", text: "Live classes with your teacher" }
      : lectureMode === "RECORDED"
        ? {
            icon: "play-circle-outline",
            text: "Recorded classes, watch any time",
          }
        : null,
    courseName
      ? { icon: "school-outline", text: `Part of ${courseName}` }
      : null,
    categoryName
      ? { icon: "people-outline", text: `For ${categoryName}` }
      : null,
    { icon: "phone-portrait-outline", text: "Learn on your phone, anywhere" },
  ];

  const facts = candidates.filter((fact): fact is Fact => fact !== null);

  return (
    <Animated.View
      entering={FadeInDown.duration(380)}
      className="items-center rounded-3xl border border-black/[.06] bg-white px-6 py-8"
    >
      <Image
        source={require("../../../assets/icons/3d/notes.webp")}
        style={{ width: 96, height: 96 }}
        resizeMode="contain"
      />

      <Text className="mt-4 text-center font-editorialMedium text-2xl tracking-tight text-black/90">
        Details coming soon
      </Text>
      <Text className="mt-2 text-center font-saansMedium text-[15px] leading-[22px] text-black/55">
        The overview and introduction video for this batch are on their way.
        Here is what you can expect:
      </Text>

      <View className="mt-6 w-full gap-3">
        {facts.map((fact, index) => (
          <Animated.View
            key={fact.text}
            entering={FadeInDown.delay(120 + index * 70).duration(320)}
            className="flex-row items-center gap-3 rounded-2xl bg-light-primary/[.06] px-4 py-3.5"
          >
            <View
              style={{ width: 36, height: 36, borderRadius: 18 }}
              className="items-center justify-center bg-white"
            >
              <Ionicons name={fact.icon} size={19} color="#5749da" />
            </View>
            <Text className="flex-1 font-saansMedium text-[15px] text-black/75">
              {fact.text}
            </Text>
          </Animated.View>
        ))}
      </View>
    </Animated.View>
  );
}
