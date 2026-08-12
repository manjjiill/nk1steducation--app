import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { MaterialIcons } from "@expo/vector-icons";

type Props = {
  title: string;
  subtitle?: string;

  isLoading?: boolean;

  onBack: () => void;

  children?: React.ReactNode;
};

const SubjectContentView: React.FC<Props> = ({
  title,
  subtitle,
  isLoading = false,
  onBack,
  children,
}) => {
  return (
    <View>
      {/* Back header */}
      <View className="mb-7 flex-row items-center">
        <Pressable
          onPress={onBack}
          className="mr-4 h-11 w-11 items-center justify-center rounded-full bg-light-primary active:opacity-75"
        >
          <MaterialIcons name="arrow-back" size={22} color="#FFFFFF" />
        </Pressable>

        <View className="flex-1">
          <Text className="text-[25px] leading-[30px] font-editorialRegular tracking-tight text-light-primary">
            {title}
          </Text>

          {subtitle ? (
            <Text className="mt-1 text-sm font-saansMedium tracking-tight text-gray-600">
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {isLoading ? (
        <View className="items-center justify-center py-16">
          <ActivityIndicator />

          <Text className="mt-3 font-saansMedium text-gray-500">
            Loading content...
          </Text>
        </View>
      ) : (
        children
      )}
    </View>
  );
};

export default SubjectContentView;
