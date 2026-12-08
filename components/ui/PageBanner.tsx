import { View, ImageBackground } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, type Href } from "expo-router";
import { H2, P } from "./Typography";
import { StickyBackSlot } from "./StickyBackButton";

type PageBannerProps = {
  title?: string;
  subtitle?: string;
  children?: React.ReactNode;
  showBack?: boolean;
  backDisabled?: boolean;
  type?: "singleBatch" | "singleExam";
  /** Where back goes when there is no previous screen. */
  backHref?: Href;
  /** Replaces the default back behaviour entirely. */
  onBack?: () => void;
};

export function PageBanner({
  title,
  subtitle,
  children,
  showBack = true,
  backDisabled = false,
  type,
  backHref,
  onBack,
}: PageBannerProps) {
  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }

    /*
     * Back to the screen the user came from. `backHref` is only the parent to
     * use when there is none, e.g. the screen was opened from a notification.
     */
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace(backHref ?? "/courses");
  };

  return (
    <ImageBackground
      source={require("../../assets/images/page-banner.webp")}
      resizeMode="cover"
      className={`${
        (type === "singleBatch" || type === "singleExam") &&
        "border-b border-black/10"
      }`}
    >
      <SafeAreaView edges={["top"]} className="px-4 pb-8 pt-2">
        <StickyBackSlot
          onPress={handleBack}
          visible={showBack}
          disabled={backDisabled}
        />

        <View
          className={`mt-6 items-center justify-center ${
            (type === "singleBatch" || type === "singleExam") && "!px-2"
          }`}
        >
          {children ? (
            children
          ) : (
            <>
              {title && (
                <H2 className="text-center font-editorialRegular text-dark-background">
                  {title}
                </H2>
              )}

              {subtitle && (
                <P className="mt-2 text-center text-dark-secondary">
                  {subtitle}
                </P>
              )}
            </>
          )}
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}
