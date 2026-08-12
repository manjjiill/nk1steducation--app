import Toast from "react-native-toast-message";
import EnrollmentProfileModal from "../Modals/EnrollmentProfileModal";
import { View, Image, Text, Pressable, Linking } from "react-native";
import { H2, P } from "../ui/Typography";
import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { Button } from "../ui/Button";
import { Batch } from "../../lib/api/batch/batch.type";
import { useState } from "react";
import { FreeEnrollModal } from "../Modals/FreeEnroll";
import { showErrorToast } from "../../utils/showErrorToast";
import { useCreatePurchase } from "../../lib/api/purchase/purchase.hook";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { FallbackImage } from "../ui/FallbackImage";
import { useAuth } from "@/lib/api/auth/auth.hook";
import { useEnrollmentGate } from "@/hooks/useEnrollmentGate";
import { isEnrollmentProfileRequiredError } from "@/utils/isEnrollmentProfileRequiredError";

interface Props {
  batch: Batch;
  course?: {
    name: string;
    slug: string;
  };
  variant?: "default" | "profile";
}

function formatDate(date?: string) {
  if (!date) return "";

  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function BatchCard({ batch, course, variant = "default" }: Props) {
  const queryClient = useQueryClient();

  const { user, isLoadingUser } = useAuth();

  const enrollmentGate = useEnrollmentGate();

  const [isFreeEnrollModalVisible, setIsFreeEnrollModalVisible] =
    useState(false);
  const { createPurchase, isCreatingPurchase } = useCreatePurchase();

  const isProfile = variant === "profile";

  const goToBatchDetails = () => {
    router.push(`/batches/${batch.slug}` as any);
  };

  const goToCourseDetails = () => {
    if (!course?.slug) return;
    router.push(`/courses/${course.slug}` as any);
  };

  const openWhatsapp = async () => {
    if (!batch.whatsappGroupLink) return;

    const canOpen = await Linking.canOpenURL(batch.whatsappGroupLink);

    if (canOpen) {
      await Linking.openURL(batch.whatsappGroupLink);
    }
  };

  const actualPrice = batch.actualPrice ?? 0;
  const offerPrice = batch.offerPrice;

  const hasDiscount =
    typeof offerPrice === "number" &&
    offerPrice > 0 &&
    offerPrice < actualPrice;

  const displayPrice = hasDiscount ? offerPrice : actualPrice;

  const discountPercentage = hasDiscount
    ? Math.round(((actualPrice - offerPrice) / actualPrice) * 100)
    : 0;

  const isPurchased = Boolean(batch.isPurchased);
  const isFreeBatch = displayPrice === 0;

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

  const navigateToCheckout = () => {
    router.push({
      pathname: "/checkout/batch/[slug]",

      params: {
        slug: batch.slug,
        id: batch._id,
        title: batch.title,

        actualPrice: String(batch.actualPrice ?? 0),

        offerPrice: String(batch.offerPrice ?? 0),

        thumbnail: batch.thumbnail ?? "",

        courseName: course?.name ?? "",
      },
    });
  };

  const handleBuyNow = () => {
    if (!batch?._id || !batch?.slug) {
      Toast.show({
        type: "error",
        text1: "Invalid batch",
      });

      return;
    }

    if (!requireAuthentication()) {
      return;
    }

    enrollmentGate.continueWithEnrollmentCheck(navigateToCheckout);
  };

  return (
    <>
      <View className="w-full rounded-2xl bg-light-primary p-[1px]">
        <View className="relative rounded-2xl bg-white px-3 py-5">
          <View className="absolute -left-[.95rem] -top-[2.25rem] z-20">
            <Image
              source={require("../../assets/icons/online-badge.png")}
              className="h-[5rem] w-[9rem]"
              resizeMode="contain"
            />
          </View>

          <Pressable onPress={goToBatchDetails}>
            <FallbackImage
              uri={batch.thumbnail}
              containerClassName="w-full h-auto aspect-video overflow-hidden rounded-xl bg-black/5"
              imageClassName="w-full h-full"
              resizeMode="cover"
            />
          </Pressable>

          <View className="w-full mt-4 flex flex-row items-center justify-between gap-[1.5rem]">
            <Pressable className="flex-1" onPress={goToBatchDetails}>
              <H2
                style={{
                  lineHeight: 30,
                }}
                className="flex-1 text-black/80 text-[1.5rem] tracking-tighter font-editorialRegular"
              >
                {batch.title}
              </H2>
            </Pressable>

            {batch.whatsappGroupLink ? (
              <Pressable onPress={openWhatsapp}>
                <FontAwesome
                  name="whatsapp"
                  size={35}
                  color="#25D366"
                  style={{ flexShrink: 0 }}
                />
              </Pressable>
            ) : null}
          </View>

          <View
            className={`mt-5 gap-3.5 ${!isFreeBatch && "pb-6 border-b border-black/10"}`}
          >
            {course?.name && (
              <View className="flex-row items-center gap-4">
                <Ionicons
                  name="people-outline"
                  size={22}
                  color="rgba(0,0,0,0.75)"
                />

                <P className="text-base text-black/75 font-saansMedium">
                  For{" "}
                  <P
                    onPress={goToCourseDetails}
                    className="!text-light-primary underline font-saansSemiBold capitalize"
                  >
                    {course.name}
                  </P>
                </P>
              </View>
            )}

            <View className="flex-row items-center gap-4">
              <Ionicons
                name="calendar-outline"
                size={22}
                color="rgba(0,0,0,0.75)"
              />

              <P className="text-base text-black/75 font-saansMedium">
                Starts on{" "}
                <P className="!font-saansSemiBold uppercase">
                  {formatDate(batch.startDate)}
                </P>{" "}
                Ends on{" "}
                <P className="!font-saansSemiBold uppercase">
                  {formatDate(batch.endDate)}
                </P>
              </P>
            </View>
          </View>

          {!isProfile && (
            <View className="flex-row items-center justify-between py-4">
              <View className="flex-1">
                {hasDiscount ? (
                  <>
                    <View className="flex-row items-center gap-2">
                      <Text className="!text-[2.25rem] tracking-tighter !font-saansBold !text-light-primary">
                        रु {displayPrice.toLocaleString()}
                      </Text>

                      <Text className="text-base !font-saansMedium text-black/65 tracking-tighter line-through">
                        रु {actualPrice.toLocaleString()}
                      </Text>
                    </View>

                    <Text className="text-[10px] !font-saansMedium uppercase text-black/65 tracking-tight mt-1">
                      (for full batch)
                    </Text>
                  </>
                ) : isFreeBatch ? null : (
                  <View className="flex-row items-center h-[3rem] overflow-hidden gap-2">
                    <P className="!text-[2.25rem] leading-[2.75rem] tracking-tighter !font-saansBold !text-light-primary">
                      रु {actualPrice.toLocaleString()}
                    </P>
                  </View>
                )}
              </View>

              {hasDiscount && (
                <View className="flex-1 items-end">
                  <View className="bg-[#DFF1E4] px-3 py-2 rounded-md">
                    <P className="text-base font-saansSemiBold capitalize text-green-700">
                      {discountPercentage}% Discount
                    </P>
                  </View>
                </View>
              )}
            </View>
          )}

          <View className="flex-row gap-3 mt-5">
            <View className="flex-1">
              <Button
                title="Details"
                variant="outline"
                onPress={goToBatchDetails}
                className="w-full"
                textClassName="uppercase font-saansBold text-sm"
              />
            </View>

            <View className="flex-1">
              {isProfile ? (
                <Button
                  variant="blockPrimary"
                  title="Explore"
                  onPress={() =>
                    router.push({
                      pathname: "/batches/details/[slug]",
                      params: {
                        slug: batch.slug,
                        from: "/profile/batches",
                      },
                    })
                  }
                  className="w-full"
                  textClassName="uppercase font-saansBold text-sm"
                />
              ) : isPurchased ? (
                <Button
                  variant="blockPrimary"
                  title="Explore"
                  onPress={() =>
                    router.push(`/batches/details/${batch.slug}` as any)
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
                  title="Buy Now"
                  disabled={isLoadingUser}
                  onPress={handleBuyNow}
                  className="w-full"
                  textClassName="uppercase font-saansBold text-sm"
                />
              )}
            </View>
          </View>
        </View>
      </View>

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
    </>
  );
}
