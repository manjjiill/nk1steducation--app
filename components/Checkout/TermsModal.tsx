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
  onClose: () => void;
  /** "I agree" ticks the checkout's terms checkbox, then closes. */
  onAgree: () => void;
};

const HORIZONTAL_PADDING = 20;

/**
 * The Terms & Conditions, shown inside the app from the checkout's terms
 * link instead of opening the website. The text is the one managed in the
 * dashboard (same as BatchTermsModal).
 */
export default function TermsModal({ visible, onClose, onAgree }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const termsQuery = useTermsAndConditions(visible);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/45">
        <View
          className="overflow-hidden rounded-t-3xl bg-white"
          style={{ height: height - insets.top - 24 }}
        >
          <View
            className="flex-row items-center justify-between border-b border-gray-100 pb-4 pt-5"
            style={{ paddingHorizontal: HORIZONTAL_PADDING }}
          >
            <Text className="flex-1 pr-4 font-editorialMedium text-2xl tracking-tight text-black">
              Terms & Conditions
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close terms and conditions"
              onPress={onClose}
              hitSlop={10}
              className="h-9 w-9 items-center justify-center rounded-full bg-gray-100"
            >
              <Ionicons name="close" size={20} color="#374151" />
            </Pressable>
          </View>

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
                <Pressable
                  onPress={() => void termsQuery.refetch()}
                  className="mt-3"
                >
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

          <View
            className="border-t border-gray-100 bg-white pt-3"
            style={{
              paddingHorizontal: HORIZONTAL_PADDING,
              paddingBottom: Math.max(insets.bottom, 12) + 4,
            }}
          >
            <Button
              title="I agree"
              disabled={!termsQuery.data}
              onPress={onAgree}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
