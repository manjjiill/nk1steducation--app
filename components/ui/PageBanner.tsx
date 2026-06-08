// import { View, Pressable, ImageBackground } from "react-native";
// import { SafeAreaView } from "react-native-safe-area-context";
// import { router, useNavigation } from "expo-router";
// import { Ionicons } from "@expo/vector-icons";
// import { H2, P } from "./Typography";

// type PageBannerProps = {
//   title?: string;
//   subtitle?: string;
//   children?: React.ReactNode;
//   showBack?: boolean;
//   type?: "singleBatch" | "singleExam";
//   fallbackHref?: string;
// };

// export function PageBanner({
//   title,
//   subtitle,
//   children,
//   showBack = true,
//   type,
//   fallbackHref = "/(tabs)",
// }: PageBannerProps) {
//   const navigation = useNavigation();

//   const handleBack = () => {
//     if (navigation.canGoBack()) {
//       router.back();
//       return;
//     }

//     router.replace(fallbackHref as any);
//   };

//   return (
//     <ImageBackground
//       source={require("../../assets/images/page-banner.webp")}
//       resizeMode="cover"
//       className={`${(type === "singleBatch" || type === "singleExam") && "border-b border-black/10"}`}
//     >
//       <SafeAreaView edges={["top"]} className="px-4 pb-8 pt-2">
//         {showBack && (
//           <Pressable
//             onPress={handleBack}
//             className="h-[3.25rem] w-auto aspect-square items-center justify-center rounded-full bg-light-primary"
//           >
//             <Ionicons
//               name="arrow-back"
//               size={17}
//               color="rgba(255,255,255,0.9)"
//               className="stroke-[1px]"
//             />
//           </Pressable>
//         )}

//         <View
//           className={`mt-6 items-center justify-center ${(type === "singleBatch" || type === "singleExam") && "!px-2"}`}
//         >
//           {children ? (
//             children
//           ) : (
//             <>
//               {title && (
//                 <H2 className="text-center font-editorialRegular text-dark-background">
//                   {title}
//                 </H2>
//               )}

//               {subtitle && (
//                 <P className="mt-2 text-center text-dark-secondary">
//                   {subtitle}
//                 </P>
//               )}
//             </>
//           )}
//         </View>
//       </SafeAreaView>
//     </ImageBackground>
//   );
// }

import { View, Pressable, ImageBackground } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { H2, P } from "./Typography";

type PageBannerProps = {
  title?: string;
  subtitle?: string;
  children?: React.ReactNode;
  showBack?: boolean;
  type?: "singleBatch" | "singleExam";
  backHref?: Href;
};

export function PageBanner({
  title,
  subtitle,
  children,
  showBack = true,
  type,
  backHref,
}: PageBannerProps) {
  const handleBack = () => {
    if (backHref) {
      router.replace(backHref);
      return;
    }

    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/courses");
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
        {showBack && (
          <Pressable
            onPress={handleBack}
            className="h-[3.25rem] w-auto aspect-square items-center justify-center rounded-full bg-light-primary"
          >
            <Ionicons
              name="arrow-back"
              size={17}
              color="rgba(255,255,255,0.9)"
            />
          </Pressable>
        )}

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
