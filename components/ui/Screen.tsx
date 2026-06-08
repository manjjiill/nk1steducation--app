import { ReactNode } from "react";
import { View, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

type ScreenProps = {
  children: ReactNode;
  className?: string;
  scroll?: boolean;
};

export function Screen({
  children,
  className = "",
  scroll = false,
}: ScreenProps) {
  return (
    <View className="flex-1 bg-light-background dark:bg-dark-background">
      <View className="absolute right-0 top-0 h-[40%] w-[80%]">
        <Svg height="100%" width="100%">
          <Defs>
            <RadialGradient id="grad" cx="100%" cy="0%" r="100%">
              <Stop offset="0%" stopColor="#5749da" stopOpacity="0.75" />
              <Stop offset="100%" stopColor="#5749da" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#grad)" />
        </Svg>
      </View>

      <SafeAreaView className="flex-1">
        {scroll ? (
          <ScrollView
            className="flex-1"
            contentContainerClassName={className}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View className={`flex-1 ${className}`}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}
