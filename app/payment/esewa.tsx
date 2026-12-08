import React, { useEffect, useRef } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import ProtectedRoute from "@/components/Auth/ProtectedRoute";
import { usePurchaseActions } from "@/lib/api/purchase/purchase.hook";
import {
  clearPendingEsewaPayment,
  getPendingEsewaPayment,
} from "@/lib/payment/esewa";

const TXN_ID_PATTERN = /^[A-Za-z0-9_-]{5,80}$/;

function readParam(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() || "";
}

/**
 * Where eSewa returns the student (nkeducation://payment/esewa), and where
 * the checkout sends them when they switch back to the app by hand.
 * Confirms the payment with the backend, which asks eSewa itself; the status
 * in the link is never trusted.
 */
function EsewaReturn() {
  const params = useLocalSearchParams<{
    MerchantTxnId?: string | string[];
    merchantTxnId?: string | string[];
  }>();

  const { checkStatus } = usePurchaseActions();

  const handled = useRef(false);
  // Set when the student closes the screen: the check's result is then ignored.
  const cancelled = useRef(false);

  /*
   * A student who left eSewa without paying should not have to wait for the
   * check. Closing does not cancel a payment that went through: the backend
   * still confirms it and the batch appears in their account.
   */
  const close = () => {
    cancelled.current = true;

    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/(tabs)" as Href);
  };

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const finish = (paymentStatus: string) => {
      if (cancelled.current) return;

      router.replace({
        pathname: "/profile/batches",
        params: { paymentStatus },
      } as never);
    };

    void (async () => {
      const fromLink =
        readParam(params.MerchantTxnId) || readParam(params.merchantTxnId);

      const pending = await getPendingEsewaPayment();

      const merchantTxnId = fromLink || pending?.merchantTxnId || "";

      // Consumed, so returning to the app later does not check it again.
      await clearPendingEsewaPayment();

      if (!TXN_ID_PATTERN.test(merchantTxnId)) {
        finish("processing");
        return;
      }

      try {
        const result = await checkStatus({ merchantTxnId });

        if (cancelled.current) return;

        if (result.purchaseStatus === "PAID") {
          Toast.show({
            type: "success",
            text1: "Payment successful",
            text2: result.fulfilled
              ? "Your purchase has been added to your account."
              : "Your batches are being prepared.",
          });
        } else if (result.purchaseStatus === "FAILED") {
          Toast.show({
            type: "error",
            text1: "Payment not completed",
            text2: "No money was taken. You can try again.",
          });
        } else {
          Toast.show({
            type: "info",
            text1: "Payment not confirmed yet",
            text2: "If you paid, your batch will appear shortly.",
          });
        }

        finish(result.purchaseStatus.toLowerCase());
      } catch {
        if (cancelled.current) return;

        Toast.show({
          type: "info",
          text1: "Payment confirmation pending",
          text2: "Please check your batches in a moment.",
        });

        finish("processing");
      }
    })();
  }, [checkStatus, params.MerchantTxnId, params.merchantTxnId]);

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row justify-end px-4 pt-2">
        <Pressable
          onPress={close}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="h-10 w-10 items-center justify-center rounded-full bg-gray-100"
        >
          <Ionicons name="close" size={22} color="#374151" />
        </Pressable>
      </View>

      <View className="flex-1 items-center justify-center px-8 pb-16">
        <ActivityIndicator size="large" color="#60BB46" />

        <Text className="mt-5 text-center font-saansSemiBold text-lg text-black/85">
          Confirming your eSewa payment
        </Text>

        <Text className="mt-2 text-center font-saansMedium text-sm text-black/50">
          This takes a few seconds. Didn&apos;t pay? You can close this.
        </Text>

        <Pressable
          onPress={close}
          accessibilityRole="button"
          className="mt-8 rounded-full border border-black/15 px-6 py-3"
        >
          <Text className="font-saansSemiBold text-sm uppercase tracking-tight text-black/75">
            Cancel
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

export default function EsewaReturnScreen() {
  return (
    <ProtectedRoute>
      <EsewaReturn />
    </ProtectedRoute>
  );
}
