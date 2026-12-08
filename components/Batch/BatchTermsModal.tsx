import React from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { useTermsAndConditions } from "@/lib/api/siteContent/siteContent.hook";

type Props = {
  visible: boolean;
  batchTitle: string;
  accepting: boolean;
  /** Message from a failed accept request, shown above the button. */
  errorMessage?: string | null;
  onAccept: () => void;
  /** Closing without accepting leaves the batch. */
  onDecline: () => void;
};

const HORIZONTAL_PADDING = 20;

/**
 * Asks a student who was added through a manual payment to accept the terms
 * before they open the batch. Online buyers accept them at checkout.
 *
 * The terms scroll; the accept button stays fixed at the bottom.
 */
export default function BatchTermsModal({
  visible,
  batchTitle,
  accepting,
  errorMessage,
  onAccept,
  onDecline,
}: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const termsQuery = useTermsAndConditions(visible);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onDecline}
    >
      <View className="flex-1 justify-end bg-black/45">
        <View
          className="overflow-hidden rounded-t-3xl bg-white"
          style={{ height: height - insets.top - 24 }}
        >
          {/* Header */}
          <View
            className="flex-row items-start justify-between border-b border-gray-100 pb-4 pt-5"
            style={{ paddingHorizontal: HORIZONTAL_PADDING }}
          >
            <View className="flex-1 pr-4">
              <Text className="font-editorialMedium text-2xl tracking-tight text-black">
                Terms & Conditions
              </Text>
              <Text className="mt-1.5 font-saansRegular text-sm leading-5 text-gray-600">
                You have been enrolled in{" "}
                <Text className="font-saansSemiBold text-gray-900">
                  {batchTitle}
                </Text>
                . Please read and accept our terms to start learning.
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close and go back"
              onPress={onDecline}
              hitSlop={10}
              className="h-9 w-9 items-center justify-center rounded-full bg-gray-100"
            >
              <Ionicons name="close" size={20} color="#374151" />
            </Pressable>
          </View>

          {/* Terms */}
          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              paddingHorizontal: HORIZONTAL_PADDING,
              paddingTop: 16,
              paddingBottom: 24,
            }}
            showsVerticalScrollIndicator
          >
            {termsQuery.isPending ? (
              <View className="items-center py-16">
                <ActivityIndicator />
              </View>
            ) : termsQuery.isError || !termsQuery.data ? (
              <View className="items-center py-16">
                <Text className="text-center font-saansMedium text-sm text-gray-600">
                  Could not load the terms and conditions.
                </Text>
                <Pressable onPress={() => void termsQuery.refetch()} className="mt-3">
                  <Text className="font-saansSemiBold text-sm text-light-primary underline">
                    Try again
                  </Text>
                </Pressable>
              </View>
            ) : (
              <RichText
                html={termsQuery.data.content}
                contentWidth={width - HORIZONTAL_PADDING * 2}
                variant="notice"
              />
            )}
          </ScrollView>

          {/* Sticky footer */}
          <View
            className="border-t border-gray-100 bg-white pt-3"
            style={{
              paddingHorizontal: HORIZONTAL_PADDING,
              paddingBottom: Math.max(insets.bottom, 12) + 4,
            }}
          >
            {errorMessage ? (
              <Text className="mb-2 text-center font-saansMedium text-xs text-red-600">
                {errorMessage}
              </Text>
            ) : null}

            <Text className="mb-3 text-center font-saansRegular text-xs leading-4 text-gray-500">
              By tapping Accept, you agree to these Terms & Conditions.
            </Text>

            <Button
              title="Accept & continue"
              loading={accepting}
              disabled={accepting || !termsQuery.data}
              onPress={onAccept}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
