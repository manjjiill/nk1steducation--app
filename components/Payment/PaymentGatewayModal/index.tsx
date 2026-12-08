import React, { useEffect, useMemo, useRef, useState } from "react";

import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { WebView, type WebViewMessageEvent } from "react-native-webview";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import { usePurchaseActions } from "@/lib/api/purchase/purchase.hook";

import type {
  CheckPurchaseStatusResult,
  PaymentFormData,
} from "@/lib/api/purchase/purchase.type";

type PaymentGatewayModalProps = {
  visible: boolean;
  paymentData: PaymentFormData | null;
  onClose: () => void;
  /** Where to go once the payment is done. Defaults to the student's batches. */
  successPath?: string;
};

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[character];
  });
}

function getGatewayUrl(data: PaymentFormData) {
  return (
    data.gatewayUrl ||
    process.env.EXPO_PUBLIC_NPS_GATEWAY_URL ||
    "https://gateway.nepalpayment.com/Payment/Index"
  );
}

function getGatewayOrigin(gatewayUrl: string) {
  try {
    return new URL(gatewayUrl).origin;
  } catch {
    return "https://gateway.nepalpayment.com";
  }
}

function getUrlParamInsensitive(url: string, expectedKey: string) {
  try {
    const parsedUrl = new URL(url);
    const normalizedKey = expectedKey.toLowerCase();

    for (const [key, value] of parsedUrl.searchParams) {
      if (key.toLowerCase() === normalizedKey) {
        return value;
      }
    }

    return undefined;
  } catch {
    return undefined;
  }
}

function isSameEndpoint(firstUrl: string, secondUrl: string) {
  try {
    const first = new URL(firstUrl);
    const second = new URL(secondUrl);

    return first.origin === second.origin && first.pathname === second.pathname;
  } catch {
    return false;
  }
}

function createPaymentHtml(data: PaymentFormData) {
  const gatewayUrl = getGatewayUrl(data);

  const fields = {
    MerchantId: data.merchantId,
    MerchantName: data.merchantName,
    MerchantTxnId: data.merchantTxnId,
    Amount: data.amount,
    ProcessId: data.processId,
    InstrumentCode: data.instrumentCode,
    TransactionRemarks: data.transactionRemarks,
    PaymentCurrency: data.paymentCurrency ?? "NPR",
    ResponseUrl: data.responseUrl,
  };

  const hiddenInputs = Object.entries(fields)
    .map(([name, value]) => {
      return `
        <input
          type="hidden"
          name="${escapeHtml(name)}"
          value="${escapeHtml(value)}"
        />
      `;
    })
    .join("");

  return `
    <!doctype html>

    <html lang="en">
      <head>
        <meta charset="utf-8" />

        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1"
        />

        <title>Opening secure payment</title>

        <style>
          * {
            box-sizing: border-box;
          }

          html,
          body {
            width: 100%;
            min-height: 100%;
            margin: 0;
            padding: 0;
            background: #ffffff;
            color: #111827;
            font-family:
              -apple-system,
              BlinkMacSystemFont,
              "Segoe UI",
              sans-serif;
          }

          body {
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .container {
            padding: 32px;
            text-align: center;
          }

          .spinner {
            width: 42px;
            height: 42px;
            margin: 0 auto 20px;
            border: 4px solid #e5e7eb;
            border-top-color: #6251d9;
            border-radius: 999px;
            animation: spin 0.8s linear infinite;
          }

          h2 {
            margin: 0;
            font-size: 19px;
          }

          p {
            margin-top: 10px;
            color: #6b7280;
            font-size: 14px;
          }

          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
          }
        </style>
      </head>

      <body>
        <main class="container">
          <div class="spinner"></div>

          <h2>Opening secure payment</h2>

          <p>
            Please wait while we redirect you.
          </p>
        </main>

        <form
          id="payment-form"
          method="post"
          action="${escapeHtml(gatewayUrl)}"
        >
          ${hiddenInputs}
        </form>

        <script>
          (function () {
            function submitPayment() {
              var form =
                document.getElementById(
                  "payment-form"
                );

              if (form) {
                form.submit();
              }
            }

            if (
              document.readyState === "loading"
            ) {
              document.addEventListener(
                "DOMContentLoaded",
                submitPayment
              );
            } else {
              submitPayment();
            }
          })();
        </script>
      </body>
    </html>
  `;
}

export default function PaymentGatewayModal({
  visible,
  paymentData,
  onClose,
  successPath = "/profile/batches",
}: PaymentGatewayModalProps) {
  const insets = useSafeAreaInsets();

  const modalTopInset = Platform.OS === "ios" ? insets.top || 44 : 0;

  const modalBottomInset = Platform.OS === "ios" ? insets.bottom : 0;

  const processingReturn = useRef(false);

  const [isProcessingReturn, setIsProcessingReturn] = useState(false);

  const { checkStatus, isCheckingStatus, resetCheckStatus } =
    usePurchaseActions();

  const isBusy = isProcessingReturn || isCheckingStatus;

  useEffect(() => {
    processingReturn.current = false;
    setIsProcessingReturn(false);
    resetCheckStatus();
  }, [paymentData?.merchantTxnId, resetCheckStatus]);

  const paymentHtml = useMemo(() => {
    if (!paymentData) {
      return "";
    }

    return createPaymentHtml(paymentData);
  }, [paymentData]);

  const closeAndNavigateToProfile = (result?: CheckPurchaseStatusResult) => {
    processingReturn.current = false;
    setIsProcessingReturn(false);

    resetCheckStatus();

    /*
     * The parent onClose callback should set:
     *
     * setPaymentModalVisible(false)
     * setPaymentData(null)
     */
    onClose();

    setTimeout(() => {
      router.replace({
        pathname: successPath,

        params: {
          paymentStatus: result?.purchaseStatus.toLowerCase() ?? "processing",
        },
      } as never);
    }, 100);
  };

  const handlePaymentReturn = async (returnedTxnId?: string) => {
    if (!paymentData || processingReturn.current) {
      return;
    }

    const merchantTxnId = returnedTxnId?.trim() || paymentData.merchantTxnId;

    if (merchantTxnId !== paymentData.merchantTxnId) {
      Toast.show({
        type: "error",
        text1: "Invalid transaction",
        text2: "The returned transaction does not match this payment.",
      });

      return;
    }

    processingReturn.current = true;
    setIsProcessingReturn(true);

    console.log("[PaymentGateway] Checking transaction:", merchantTxnId);

    try {
      const result = await checkStatus({
        merchantTxnId,
      });

      console.log("[PaymentGateway] Status result:", result);

      if (result.purchaseStatus === "PAID") {
        Toast.show({
          type: "success",
          text1: "Payment successful",

          text2: result.fulfilled
            ? "Your batch is ready."
            : "Your batch is being prepared and will appear shortly.",
        });

        closeAndNavigateToProfile(result);
        return;
      }

      if (result.purchaseStatus === "FAILED") {
        processingReturn.current = false;
        setIsProcessingReturn(false);
        resetCheckStatus();

        Toast.show({
          type: "error",
          text1: "Payment failed",
          text2: "The gateway did not complete this transaction.",
        });

        onClose();
        return;
      }

      Toast.show({
        type: "info",
        text1: "Payment is being confirmed",
        text2: "You can check the transaction from your profile.",
      });

      closeAndNavigateToProfile(result);
    } catch (error) {
      console.error("[PaymentGateway] Status check failed:", error);

      processingReturn.current = false;
      setIsProcessingReturn(false);
      resetCheckStatus();

      /*
       * Never trap the user inside the payment
       * modal if confirmation times out.
       */
      Toast.show({
        type: "info",
        text1: "Payment confirmation pending",
        text2: "Please check your batches or purchase history.",
      });

      onClose();

      setTimeout(() => {
        router.replace({
          pathname: successPath,

          params: {
            paymentStatus: "processing",
          },
        } as never);
      }, 100);
    }
  };

  const handleWebViewMessage = (event: WebViewMessageEvent) => {
    try {
      const message = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        merchantTxnId?: string;
      };

      console.log("[PaymentGateway] WebView message:", message);

      if (message.type !== "NEPAL_PAYMENT_RETURN") {
        return;
      }

      void handlePaymentReturn(message.merchantTxnId);
    } catch (error) {
      console.log(
        "[PaymentGateway] Ignored WebView message:",
        event.nativeEvent.data,
      );
    }
  };

  const detectPaymentReturn = (url: string) => {
    if (!paymentData || processingReturn.current) {
      return false;
    }

    const returnedTxnId = getUrlParamInsensitive(url, "MerchantTxnId");

    const matchesTransaction = returnedTxnId === paymentData.merchantTxnId;

    const matchesResponseEndpoint = isSameEndpoint(
      url,
      paymentData.responseUrl,
    );

    if (!matchesTransaction && !matchesResponseEndpoint) {
      return false;
    }

    console.log("[PaymentGateway] Return URL detected:", url);

    void handlePaymentReturn(returnedTxnId ?? paymentData.merchantTxnId);

    return true;
  };

  const handleExternalNavigation = (url: string) => {
    if (
      url === "about:blank" ||
      url.startsWith("https://") ||
      url.startsWith("http://")
    ) {
      return true;
    }

    void Linking.canOpenURL(url).then(async (supported) => {
      if (supported) {
        await Linking.openURL(url);
      }
    });

    return false;
  };

  if (!paymentData) {
    return null;
  }

  const gatewayUrl = getGatewayUrl(paymentData);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent={false}
      navigationBarTranslucent={false}
      onRequestClose={() => {
        if (!isBusy) {
          onClose();
        }
      }}
    >
      <StatusBar style="dark" backgroundColor="#ffffff" />

      <View className="flex-1 bg-white">
        <View
          className="bg-white"
          style={{
            height: modalTopInset,
          }}
        />

        <View className="z-20 h-14 flex-row items-center justify-between border-b border-black/10 bg-white px-5">
          <Text
            numberOfLines={1}
            className="flex-1 font-editorialRegular text-xl tracking-tighter text-light-primary"
          >
            Secure Payment
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close payment"
            hitSlop={10}
            disabled={isBusy}
            onPress={onClose}
            className={`ml-4 h-9 w-9 items-center justify-center rounded-full bg-black/5 ${
              isBusy ? "opacity-40" : ""
            }`}
          >
            <Ionicons name="close" size={20} color="#111827" />
          </Pressable>
        </View>

        <WebView
          key={paymentData.merchantTxnId}
          style={{
            flex: 1,
            backgroundColor: "#ffffff",
          }}
          source={{
            html: paymentHtml,
            baseUrl: getGatewayOrigin(gatewayUrl),
          }}
          originWhitelist={["*"]}
          javaScriptEnabled
          domStorageEnabled
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          setSupportMultipleWindows={false}
          startInLoadingState
          renderLoading={() => (
            <View className="absolute inset-0 items-center justify-center bg-white">
              <ActivityIndicator size="large" color="#6251D9" />

              <Text className="mt-4 font-saansMedium text-black/60">
                Loading secure payment...
              </Text>
            </View>
          )}
          onMessage={handleWebViewMessage}
          onShouldStartLoadWithRequest={(request) => {
            /*
             * Detect the callback, but allow the URL
             * to load. The backend notification route
             * must run to mark the purchase paid.
             */
            detectPaymentReturn(request.url);

            return handleExternalNavigation(request.url);
          }}
          onLoadStart={(event) => {
            detectPaymentReturn(event.nativeEvent.url);
          }}
          onNavigationStateChange={(navigationState) => {
            detectPaymentReturn(navigationState.url);
          }}
          onHttpError={(event) => {
            Toast.show({
              type: "error",
              text1: "Payment server error",
              text2: `HTTP ${event.nativeEvent.statusCode}`,
            });
          }}
          onError={(event) => {
            Toast.show({
              type: "error",
              text1: "Payment page failed to load",
              text2:
                event.nativeEvent.description ||
                "Check your connection and try again.",
            });
          }}
        />

        {modalBottomInset > 0 ? (
          <View
            className="bg-white"
            style={{
              height: modalBottomInset,
            }}
          />
        ) : null}

        {isBusy ? (
          <View className="absolute inset-0 z-50 items-center justify-center bg-white/95">
            <ActivityIndicator size="large" color="#6251D9" />

            <Text className="mt-4 font-saansMedium text-black/70">
              Confirming your payment...
            </Text>

            <Text className="mt-2 px-8 text-center font-saansRegular text-sm text-black/45">
              Please do not close this page.
            </Text>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}
