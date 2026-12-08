import React, { Component, type ErrorInfo, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

import { reportAppError } from "../../lib/monitoring/sentry";

type Props = {
  children: ReactNode;
};

type State = {
  hasError: boolean;
};

export class AppErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
  };

  static getDerivedStateFromError(): State {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[AppErrorBoundary] Unhandled render error", error, info);

    reportAppError(error, {
      componentStack: info.componentStack ?? "Unavailable",
    });
  }

  private retry = () => {
    this.setState({
      hasError: false,
    });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="flex-1 items-center justify-center px-8">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-light-primary/10">
            <MaterialIcons name="error-outline" size={34} color="#4F46E5" />
          </View>

          <Text className="mt-6 text-center text-3xl font-editorialBold tracking-tight text-black">
            Something went wrong
          </Text>

          <Text className="mt-3 text-center font-saansMedium text-sm leading-6 text-black/60">
            The app could not continue on this screen. Please try loading it
            again.
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Try loading the app again"
            onPress={this.retry}
            className="mt-8 min-w-[180px] items-center rounded-full bg-light-primary px-7 py-3.5"
          >
            <Text className="font-saansSemiBold text-sm uppercase tracking-tight text-white">
              Try Again
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }
}
