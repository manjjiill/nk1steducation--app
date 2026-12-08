import React, { useEffect, useMemo, useState } from "react";

import TermsModal from "@/components/Checkout/TermsModal";
import { Keyboard, Platform, Pressable, Text, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Toast from "react-native-toast-message";

import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";

import CheckoutPlanCard from "./CheckoutPlanCard";
import OrderSummaryCard from "./OrderSummaryCard";

import PaymentMethodSelector, {
  type PaymentSelection,
} from "./PaymentMethodSelector";

import PaymentGatewayModal from "../Payment/PaymentGatewayModal";

import { Button } from "@/components/ui/Button";

import {
  useCreatePurchase,
  usePaymentInstruments,
} from "@/lib/api/purchase/purchase.hook";

import type { PaymentFormData } from "@/lib/api/purchase/purchase.type";

import { showErrorToast } from "@/utils/showErrorToast";
import {
  ESEWA_WEB_INSTRUMENT_CODE,
  isEsewaInstrument,
  startEsewaPayment,
  type EsewaEpayPaymentData,
} from "@/lib/payment/esewa";
import EsewaEpayModal from "@/components/Payment/EsewaEpayModal";
import { useEsewaReturnOnForeground } from "@/lib/payment/useEsewaReturn";
import { useEsewaDiscount } from "@/lib/payment/useEsewaDiscount";

type BatchCheckoutContentProps = {
  batchId: string;
  title: string;
  courseName?: string;
  thumbnail?: string;

  actualPrice: number;
  offerPrice: number;

  bottomInset: number;
};

export default function BatchCheckoutContent({
  batchId,
  title,
  courseName,
  thumbnail,
  actualPrice,
  offerPrice,
  bottomInset,
}: BatchCheckoutContentProps) {
  const {
    instruments,
    isLoadingInstruments,
    instrumentsError,
    refetchInstruments,
  } = usePaymentInstruments();

  const { createPurchase, isCreatingPurchase: isCreatingNpsPurchase } =
    useCreatePurchase();

  const [isStartingEsewa, setIsStartingEsewa] = useState(false);

  const isCreatingPurchase = isCreatingNpsPurchase || isStartingEsewa;

  // Confirm an eSewa payment when the student switches back to the app.
  useEsewaReturnOnForeground();

  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  const [paymentSelection, setPaymentSelection] =
    useState<PaymentSelection | null>(null);

  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [showTerms, setShowTerms] = useState(false);

  const [paymentFormData, setPaymentFormData] =
    useState<PaymentFormData | null>(null);

  // eSewa's web checkout, shown in the app when its app flow is off.
  const [esewaEpay, setEsewaEpay] = useState<EsewaEpayPaymentData | null>(null);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";

    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSubscription = Keyboard.addListener(showEvent, () => {
      setIsKeyboardVisible(true);
    });

    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setIsKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const hasDiscount =
    offerPrice > 0 && actualPrice > 0 && offerPrice < actualPrice;

  /*
   * Display only. The backend remains the
   * authoritative source for purchase pricing.
   */
  const displayedTotal = hasDiscount ? offerPrice : actualPrice;

  const isFreeBatch = displayedTotal <= 0;

  // Rs. 100 (or the current offer) off when paying with eSewa.
  const { esewaDiscount, finalTotal } = useEsewaDiscount(
    paymentSelection,
    displayedTotal,
  );

  const savings = hasDiscount ? actualPrice - offerPrice : 0;

  const discountPercentage = useMemo(() => {
    if (!hasDiscount || actualPrice <= 0) {
      return 0;
    }

    return Math.round(((actualPrice - offerPrice) / actualPrice) * 100);
  }, [actualPrice, offerPrice, hasDiscount]);

  const hasRequiredPaymentMethod = isFreeBatch || Boolean(paymentSelection);

  const canContinue =
    Boolean(batchId) &&
    acceptedTerms &&
    hasRequiredPaymentMethod &&
    !isCreatingPurchase;

  const closePaymentModal = () => {
    setPaymentFormData(null);
  };

  const handlePayment = async () => {
    if (!canContinue || !batchId || isCreatingPurchase) {
      return;
    }

    /*
     * A paid purchase must have an instrument.
     */
    if (!isFreeBatch && !paymentSelection) {
      Toast.show({
        type: "error",
        text1: "Select a payment method",
        text2: "Please select how you want to complete the payment.",
      });

      return;
    }

    Keyboard.dismiss();

    /*
     * Direct eSewa: the backend books the payment and the eSewa app opens.
     * The return is handled by app/payment/esewa.tsx.
     */
    if (isEsewaInstrument(paymentSelection?.instrument)) {
      setIsStartingEsewa(true);

      try {
        const result = await startEsewaPayment({
          preferWeb:
            paymentSelection?.instrument === ESEWA_WEB_INSTRUMENT_CODE,
          productType: "BATCH",
          product: batchId,
        });

        if (result.kind === "epay") {
          setEsewaEpay(result.paymentData);
        } else if (result.kind === "enrolled") {
          Toast.show({
            type: "success",
            text1: "Enrollment successful",
            text2: "This has been added to your account.",
          });

          router.replace("/profile/batches" as never);
        }
      } catch (error) {
        showErrorToast(error, "Unable to start eSewa payment");
      } finally {
        setIsStartingEsewa(false);
      }

      return;
    }

    try {
      const result = await createPurchase({
        productType: "BATCH",
        product: batchId,
        client: "MOBILE",
      });

      /*
       * No paymentData means the backend completed
       * this as a free enrollment.
       */
      if (!result.paymentData) {
        Toast.show({
          type: "success",
          text1: "Enrollment successful",
          text2: "This batch has been added to your account.",
        });

        router.replace("/profile/batches" as never);

        return;
      }

      if (!paymentSelection) {
        throw new Error("A payment method is required for this purchase.");
      }

      /*
       * Open the gateway with the selected real
       * NPS instrument code.
       */
      setPaymentFormData({
        ...result.paymentData,

        instrumentCode: paymentSelection.instrument,

        paymentCurrency: result.paymentData.paymentCurrency ?? "NPR",
      });
    } catch (error) {
      showErrorToast(error, "Unable to start payment");
    }
  };

  return (
    <View className="flex-1 bg-white">
      <KeyboardAwareScrollView
        style={{
          flex: 1,
          backgroundColor: "#ffffff",
        }}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 22,

          /*
           * Leave enough room for payment search
           * results while the keyboard is visible.
           */
          paddingBottom: isKeyboardVisible ? 280 : 40,
        }}
        enableOnAndroid
        enableAutomaticScroll
        extraHeight={180}
        extraScrollHeight={140}
        keyboardOpeningTime={Platform.OS === "ios" ? 250 : 0}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        <CheckoutPlanCard
          title={courseName || title}
          thumbnail={thumbnail}
          total={finalTotal}
        />

        <OrderSummaryCard
          esewaDiscount={esewaDiscount}
          title={title}
          courseName={courseName}
          actualPrice={actualPrice}
          offerPrice={offerPrice}
          total={displayedTotal}
          savings={savings}
          hasDiscount={hasDiscount}
          discountPercentage={discountPercentage}
        />

        {!isFreeBatch ? (
          <PaymentMethodSelector
            value={paymentSelection}
            groups={instruments}
            isLoading={isLoadingInstruments}
            isError={Boolean(instrumentsError)}
            onChange={setPaymentSelection}
            onRetry={() => {
              void refetchInstruments();
            }}
          />
        ) : null}
      </KeyboardAwareScrollView>

      {!isKeyboardVisible ? (
        <View
          className="border-t border-light-primary/25 bg-white px-5 pt-4"
          style={{
            paddingBottom: Math.max(bottomInset, 16),
          }}
        >
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{
              checked: acceptedTerms,
            }}
            onPress={() => {
              setAcceptedTerms((current) => !current);
            }}
            className="mb-4 flex-row items-center gap-3 px-1"
          >
            <View
              className={`h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                acceptedTerms
                  ? "border-light-primary bg-light-primary"
                  : "border-black/20 bg-white"
              }`}
            >
              {acceptedTerms ? (
                <Ionicons name="checkmark" size={17} color="#ffffff" />
              ) : null}
            </View>

            <Text className="flex-1 font-saansMedium text-sm leading-5 text-black/45">
              I accept the{" "}
              <Text
                onPress={(event) => {
                  event.stopPropagation();

                  setShowTerms(true);
                }}
                className="font-saansBold text-light-primary underline"
              >
                Terms & Conditions
              </Text>{" "}
              of NK 1st Education.
            </Text>
          </Pressable>

          <TermsModal
            visible={showTerms}
            onClose={() => setShowTerms(false)}
            onAgree={() => {
              setAcceptedTerms(true);
              setShowTerms(false);
            }}
          />

          <View className="w-full items-center">
            <Button
              variant="blockPrimary"
              radius="full"
              title={
                isCreatingPurchase
                  ? isFreeBatch
                    ? "Enrolling..."
                    : "Preparing Payment..."
                  : isFreeBatch
                    ? "Enroll for Free"
                    : isEsewaInstrument(paymentSelection?.instrument)
                      ? "Continue to eSewa"
                      : `Confirm Payment • रु ${finalTotal.toLocaleString()}`
              }
              disabled={!canContinue}
              onPress={handlePayment}
              className={`w-[85%] ${!canContinue ? "opacity-40" : ""}`}
              textClassName="uppercase !font-saansBold text-sm"
            />
          </View>
        </View>
      ) : null}

      <EsewaEpayModal
        paymentData={esewaEpay}
        onClose={() => setEsewaEpay(null)}
      />

      <PaymentGatewayModal
        visible={paymentFormData !== null}
        paymentData={paymentFormData}
        onClose={closePaymentModal}
      />
    </View>
  );
}
