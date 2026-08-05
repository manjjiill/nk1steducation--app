import { Ionicons } from "@expo/vector-icons";
import { Href, useRouter } from "expo-router";
import React from "react";
import {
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
};

const NoResults: React.FC<NoResultsProps> = ({
  icon,
  title,
  description,
  backButton = false,
  backHref,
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

      {backButton ? (
        <View className="mt-[2.5rem] flex flex-row items-center justify-center">
          <Pressable
            onPress={() => {
              if (backHref) {
                router.replace(backHref);
              } else if (router.canGoBack()) {
                router.back();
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
