// // import React from "react";
// // import { Pressable, Text, View } from "react-native";
// // import { Ionicons } from "@expo/vector-icons";
// // import type { TabBarProps } from "./types";
// // import { tabBarStyles } from "./styles";
// // import { getTabIcon, getTabLabel } from "./utils";
// // import { BlurView } from "expo-blur";
// // import { TABBAR_CONFIG } from "./config";
// // import { usePathname } from "expo-router";

// // export default function CustomTabBar({
// //   state,
// //   descriptors,
// //   navigation,
// // }: TabBarProps) {
// //   const pathname = usePathname();

// //   const isRouteFocused = (routeName: string) => {
// //     if (routeName === "index") {
// //       return pathname === "/";
// //     }

// //     return (
// //       pathname === `/${routeName}` || pathname.startsWith(`/${routeName}/`)
// //     );
// //   };

// //   return (
// //     <View style={tabBarStyles.wrapper}>
// //       <BlurView intensity={60} tint="dark" style={tabBarStyles.container}>
// //         {state.routes
// //           .filter((route) => TABBAR_CONFIG[route.name])
// //           .map((route, index) => {
// //             const isFocused = isRouteFocused(route.name);
// //             const options = descriptors[route.key]?.options;

// //             const label = getTabLabel(
// //               route.name,
// //               typeof options?.title === "string" ? options.title : undefined,
// //             );

// //             const iconName = getTabIcon(route.name, isFocused);

// //             const onPress = () => {
// //               const event = navigation.emit({
// //                 type: "tabPress",
// //                 target: route.key,
// //                 canPreventDefault: true,
// //               });

// //               if (!isFocused && !event.defaultPrevented) {
// //                 navigation.navigate(route.name);
// //               }
// //             };

// //             const onLongPress = () => {
// //               navigation.emit({
// //                 type: "tabLongPress",
// //                 target: route.key,
// //               });
// //             };

// //             return (
// //               <Pressable
// //                 key={route.key}
// //                 accessibilityRole="button"
// //                 accessibilityState={isFocused ? { selected: true } : {}}
// //                 onPress={onPress}
// //                 onLongPress={onLongPress}
// //                 style={tabBarStyles.tabItem}
// //                 className="items-center justify-center gap-y-1"
// //               >
// //                 <View
// //                   style={[
// //                     tabBarStyles.iconBox,
// //                     isFocused && tabBarStyles.iconBoxActive,
// //                   ]}
// //                 >
// //                   <Ionicons
// //                     name={iconName}
// //                     size={24}
// //                     color={isFocused ? "#000" : "rgba(255,255,255,0.75)"}
// //                   />

// //                   <Text
// //                     numberOfLines={1}
// //                     className={`text-[8.5px] font-saansMedium mt-1 tracking-tight uppercase ${
// //                       isFocused ? "text-black font-saansSemiBold" : "text-white/70"
// //                     }`}
// //                   >
// //                     {label}
// //                   </Text>
// //                 </View>
// //               </Pressable>
// //             );
// //           })}
// //       </BlurView>
// //     </View>
// //   );
// // }

// import React, { useEffect } from "react";
// import {
//   LayoutAnimation,
//   Platform,
//   Pressable,
//   Text,
//   UIManager,
//   View,
// } from "react-native";
// import { Ionicons } from "@expo/vector-icons";
// import type { TabBarProps } from "./types";
// import { tabBarStyles } from "./styles";
// import { getTabIcon, getTabLabel } from "./utils";
// import { BlurView } from "expo-blur";
// import { TABBAR_CONFIG } from "./config";
// import { usePathname } from "expo-router";

// export default function CustomTabBar({
//   state,
//   descriptors,
//   navigation,
// }: TabBarProps) {
//   const pathname = usePathname();

//   useEffect(() => {
//     if (
//       Platform.OS === "android" &&
//       UIManager.setLayoutAnimationEnabledExperimental
//     ) {
//       UIManager.setLayoutAnimationEnabledExperimental(true);
//     }
//   }, []);

//   const isRouteFocused = (routeName: string) => {
//     if (routeName === "index") {
//       return pathname === "/";
//     }

//     return (
//       pathname === `/${routeName}` || pathname.startsWith(`/${routeName}/`)
//     );
//   };

//   return (
//     <View style={tabBarStyles.wrapper}>
//       <BlurView intensity={60} tint="dark" style={tabBarStyles.container}>
//         {state.routes
//           .filter((route) => TABBAR_CONFIG[route.name])
//           .map((route) => {
//             const isFocused = isRouteFocused(route.name);
//             const options = descriptors[route.key]?.options;

//             const label = getTabLabel(
//               route.name,
//               typeof options?.title === "string" ? options.title : undefined,
//             );

//             const iconName = getTabIcon(route.name, isFocused);

//             const onPress = () => {
//               LayoutAnimation.configureNext(
//                 LayoutAnimation.Presets.easeInEaseOut,
//               );

//               const event = navigation.emit({
//                 type: "tabPress",
//                 target: route.key,
//                 canPreventDefault: true,
//               });

//               if (!isFocused && !event.defaultPrevented) {
//                 navigation.navigate(route.name);
//               }
//             };

//             const onLongPress = () => {
//               navigation.emit({
//                 type: "tabLongPress",
//                 target: route.key,
//               });
//             };

//             return (
//               <Pressable
//                 key={route.key}
//                 accessibilityRole="button"
//                 accessibilityState={isFocused ? { selected: true } : {}}
//                 onPress={onPress}
//                 onLongPress={onLongPress}
//                 style={[
//                   tabBarStyles.tabItem,
//                   {
//                     flex: isFocused ? 1.7 : 1,
//                   },
//                 ]}
//               >
//                 <View
//                   style={tabBarStyles.iconBox}
//                   className={`items-center justify-center ${
//                     isFocused ? "w-full bg-white px-3 py-1" : "w-full"
//                   }`}
//                 >
//                   <Ionicons
//                     name={iconName}
//                     size={isFocused ? 22 : 24}
//                     color={isFocused ? "#000" : "rgba(255,255,255,0.75)"}
//                   />

//                   {isFocused && (
//                     <Text
//                       numberOfLines={1}
//                       className="mt-1.5 text-[12px] tracking-tight font-saansSemiBold text-black"
//                     >
//                       {label}
//                     </Text>
//                   )}
//                 </View>
//               </Pressable>
//             );
//           })}
//       </BlurView>
//     </View>
//   );
// }

import React, { useEffect } from "react";
import {
  LayoutAnimation,
  Platform,
  Pressable,
  Text,
  UIManager,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { TabBarProps } from "./types";
import { tabBarStyles } from "./styles";
import { getTabIcon, getTabLabel } from "./utils";
import { BlurView } from "expo-blur";
import { TABBAR_CONFIG } from "./config";
import { usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context"; // <-- 1. Add this back

export default function CustomTabBar({
  state,
  descriptors,
  navigation,
}: TabBarProps) {
  const pathname = usePathname();
  const insets = useSafeAreaInsets(); // <-- 2. Initialize insets

  useEffect(() => {
    if (
      Platform.OS === "android" &&
      UIManager.setLayoutAnimationEnabledExperimental
    ) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  const isRouteFocused = (routeName: string) => {
    if (routeName === "index") {
      return pathname === "/";
    }

    return (
      pathname === `/${routeName}` || pathname.startsWith(`/${routeName}/`)
    );
  };

  return (
    <View
      style={[
        tabBarStyles.wrapper,
        { bottom: Math.max(insets.bottom + 10, 18) },
      ]}
    >
      <BlurView intensity={60} tint="dark" style={tabBarStyles.container}>
        {state.routes
          .filter((route) => TABBAR_CONFIG[route.name])
          .map((route) => {
            const isFocused = isRouteFocused(route.name);
            const options = descriptors[route.key]?.options;

            const label = getTabLabel(
              route.name,
              typeof options?.title === "string" ? options.title : undefined,
            );

            const iconName = getTabIcon(route.name, isFocused);

            const onPress = () => {
              LayoutAnimation.configureNext(
                LayoutAnimation.Presets.easeInEaseOut,
              );

              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: "tabLongPress",
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                onPress={onPress}
                onLongPress={onLongPress}
                style={[
                  tabBarStyles.tabItem,
                  {
                    flex: isFocused ? 1.7 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    tabBarStyles.iconBox,
                    isFocused && {
                      backgroundColor: "#fff",
                      borderRadius: 9999,
                    },
                  ]}
                >
                  <Ionicons
                    name={iconName}
                    size={isFocused ? 22 : 24}
                    color={isFocused ? "#000" : "rgba(255,255,255,0.75)"}
                  />

                  {isFocused && (
                    <Text
                      numberOfLines={1}
                      className="mt-1.5 text-[12px] tracking-tight font-saansSemiBold text-black"
                    >
                      {label}
                    </Text>
                  )}
                </View>
              </Pressable>
            );
          })}
      </BlurView>
    </View>
  );
}
