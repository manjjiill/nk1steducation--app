import { Ionicons } from "@expo/vector-icons";
import { Href, useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  View,
  Text,
  Image,
  ImageSourcePropType,
  Pressable,
} from "react-native";

type NoResultsProps = {
  icon: ImageSourcePropType;
  title: string;
  description?: string;
  backButton?: boolean;
  backHref?: Href;
  actionLabel?: string;
  onAction?: () => void;
  isActionLoading?: boolean;
};

const NoResults: React.FC<NoResultsProps> = ({
  icon,
  title,
  description,
  backButton = false,
  backHref,
  actionLabel,
  onAction,
  isActionLoading = false,
}) => {
  const router = useRouter();

  return (
    <View className="items-center justify-center px-6">
      <Image
        source={icon}
        className="w-[12rem] h-[12rem] mb-4"
        resizeMode="contain"
      />

      <Text className="text-3xl text-light-primary font-editorialRegular capitalize tracking-tighter text-center">
        {title}
      </Text>

      {description ? (
        <Text className="mt-2.5 text-base font-saansRegular tracking-tight text-gray-700 text-center">
          {description}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <View className="mt-[2.5rem] flex-row items-center justify-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            disabled={isActionLoading}
            onPress={onAction}
            className={`h-11 min-w-[150px] flex-row items-center justify-center gap-2.5 rounded-full bg-light-primary px-5 ${
              isActionLoading ? "opacity-70" : "opacity-100"
            }`}
          >
            {isActionLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="refresh-outline" size={17} color="#fff" />
            )}

            <Text className="text-sm font-saansSemiBold uppercase tracking-tight text-white">
              {isActionLoading ? "Loading..." : actionLabel}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {backButton ? (
        <View
          className={`${actionLabel && onAction ? "mt-4" : "mt-[2.5rem]"} flex flex-row items-center justify-center`}
        >
          <Pressable
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else if (backHref) {
                router.replace(backHref);
              }
            }}
            className="w-auto h-11 px-5 rounded-full bg-light-primary flex flex-row gap-2.5 items-center justify-center"
          >
            <Ionicons name="arrow-back-outline" size={17} color="#fff" />

            <Text className="text-white text-sm font-saansSemiBold uppercase tracking-tight">
              Go Back
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};

export default NoResults;
