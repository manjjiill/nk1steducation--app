import React, { useMemo, useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { WebView, type WebViewNavigation } from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  ESEWA_RETURN_PATH,
  clearPendingEsewaPayment,
  type EsewaEpayPaymentData,
} from "@/lib/payment/esewa";

type Props = {
  paymentData: EsewaEpayPaymentData | null;
  onClose: () => void;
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

/** The signed form, posted to eSewa as soon as the page loads. */
function buildFormHtml(data: EsewaEpayPaymentData) {
  const fields = Object.entries(data.formFields)
    .map(
      ([name, value]) =>
        `<input type="hidden" name="${escapeHtml(name)}" value="${escapeHtml(value)}" />`,
    )
    .join("\n");

  return `<!doctype html>
<html>
  <head><meta name="viewport" content="width=device-width, initial-scale=1" /></head>
  <body style="margin:0;background:#fff">
    <form id="esewa" method="POST" action="${escapeHtml(data.formUrl)}">
      ${fields}
    </form>
    <script>document.getElementById('esewa').submit();</script>
  </body>
</html>`;
}

/*
 * After paying (or cancelling), eSewa sends the student to the backend's
 * return URL (/purchases/esewa/return/<outcome>/<id>?data=<signed result>),
 * which then moves to /esewa/mobile-complete and nkeducation://payment/esewa.
 *
 * The app takes over at the first of these: the backend builds the return
 * URL from its own PUBLIC_API_URL, which a phone may not be able to reach
 * (e.g. "localhost" on a local backend), so it is never loaded here.
 */
const RETURN_PATH = /\/api\/v1(\/purchases\/esewa\/return\/[^?#]+)(\?[^#]*)?/;
const MOBILE_COMPLETE_PATH = "/purchases/esewa/mobile-complete";

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

function readMerchantTxnId(url: string) {
  const query = /[?&]MerchantTxnId=([^&#]+)/i.exec(url);
  if (query) return decodeURIComponent(query[1]);

  const path = /\/esewa\/return\/[a-z]+\/([A-Za-z0-9_-]+)/i.exec(url);
  return path ? path[1] : "";
}

function isReturnUrl(url: string) {
  return (
    RETURN_PATH.test(url) ||
    url.includes(MOBILE_COMPLETE_PATH) ||
    url.startsWith("nkeducation://")
  );
}

/**
 * Hands eSewa's signed result to the backend at the address the app uses,
 * so it can confirm the payment at once. Best effort: the return screen
 * confirms it with eSewa anyway.
 */
async function forwardReturnToBackend(url: string) {
  const match = RETURN_PATH.exec(url);
  if (!match || !API_URL) return;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    // EXPO_PUBLIC_API_URL ends at /api; API paths start with /v1.
    await fetch(`${API_URL}/v1${match[1]}${match[2] ?? ""}`, {
      method: "GET",
      signal: controller.signal,
    });
  } catch {
    // The backend's redirect afterwards may not be reachable; that is fine.
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * eSewa's web checkout (ePay) inside the app: the student logs in to eSewa
 * and pays here, then the app's return screen confirms the payment with the
 * backend. Used when the eSewa app flow is not set up on the backend.
 */
export default function EsewaEpayModal({ paymentData, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [isLoading, setIsLoading] = useState(true);
  const [isConfirming, setIsConfirming] = useState(false);
  const finished = useRef(false);
  // The first load is our own form page; eSewa's page is the next one.
  const loadCount = useRef(0);

  const html = useMemo(
    () => (paymentData ? buildFormHtml(paymentData) : ""),
    [paymentData],
  );

  const finish = (url: string) => {
    if (finished.current || !paymentData) return;
    finished.current = true;

    const merchantTxnId = readMerchantTxnId(url) || paymentData.merchantTxnId;

    setIsConfirming(true);

    void forwardReturnToBackend(url).finally(() => {
      setIsConfirming(false);
      onClose();

      // The return screen asks the backend; the status in the URL is not
      // trusted.
      setTimeout(() => {
        router.push({
          pathname: ESEWA_RETURN_PATH,
          params: { MerchantTxnId: merchantTxnId },
        } as Href);
      }, 150);
    });
  };

  const handleShouldStart = (request: { url: string }) => {
    if (isReturnUrl(request.url)) {
      finish(request.url);
      return false;
    }

    return true;
  };

  const handleNavigationChange = (navigation: WebViewNavigation) => {
    if (isReturnUrl(navigation.url)) finish(navigation.url);
  };

  const cancel = () => {
    // Nothing was paid: forget it, so returning to the app does not check it.
    void clearPendingEsewaPayment();
    onClose();
  };

  return (
    <Modal
      visible={paymentData !== null}
      animationType="slide"
      onRequestClose={cancel}
      onShow={() => {
        finished.current = false;
        loadCount.current = 0;
        setIsLoading(true);
      }}
    >
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <View className="flex-row items-center gap-3 border-b border-black/5 px-4 py-3">
          <Pressable
            onPress={cancel}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Cancel eSewa payment"
            className="p-1 active:opacity-50"
          >
            <Ionicons name="close" size={22} color="rgba(0,0,0,0.6)" />
          </Pressable>

          <View className="flex-1">
            <Text className="font-saansBold text-base text-black/85">
              Pay with eSewa
            </Text>
            {paymentData ? (
              <Text className="font-saansMedium text-xs text-black/45">
                {`रु ${Math.round(paymentData.amount).toLocaleString("en-IN")}`}
                {paymentData.esewaDiscount > 0
                  ? `  ·  रु ${paymentData.esewaDiscount} eSewa discount applied`
                  : ""}
              </Text>
            ) : null}
          </View>

          <Ionicons name="lock-closed" size={16} color="#60bb46" />
        </View>

        {paymentData ? (
          <WebView
            source={{ html, baseUrl: paymentData.formUrl }}
            originWhitelist={["*"]}
            javaScriptEnabled
            domStorageEnabled
            onShouldStartLoadWithRequest={handleShouldStart}
            onNavigationStateChange={handleNavigationChange}
            onLoadEnd={() => {
              loadCount.current += 1;
              if (loadCount.current >= 2) setIsLoading(false);
            }}
            style={{ flex: 1 }}
          />
        ) : null}

        {isLoading || isConfirming ? (
          <View
            pointerEvents="none"
            className="absolute inset-x-0 bottom-0 items-center justify-center bg-white"
            style={{ top: insets.top + 60 }}
          >
            <ActivityIndicator color="#60bb46" size="large" />
            <Text className="mt-3 font-saansMedium text-sm text-black/50">
              {isConfirming ? "Confirming your payment..." : "Opening eSewa..."}
            </Text>
          </View>
        ) : null}

        <View style={{ height: insets.bottom }} />
      </View>
    </Modal>
  );
}
