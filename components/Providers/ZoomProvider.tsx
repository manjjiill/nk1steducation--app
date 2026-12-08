// import React, { PropsWithChildren, useEffect, useState } from "react";
// import { ActivityIndicator, Pressable, Text, View } from "react-native";
// import { ZoomSDKProvider } from "@zoom/meetingsdk-react-native";

// import { apiFetch } from "../../lib/api/client";

// type ZoomSdkJwtResponse = {
//   status: "success" | "fail";
//   message?: string;
//   data?: {
//     jwtToken?: string;
//   };
// };

// type ZoomProviderProps = PropsWithChildren<{
//   /**
//    * Change this value after login/logout to reload the Zoom JWT.
//    *
//    * Recommended:
//    * refreshKey={user?._id ?? "logged-out"}
//    */
//   refreshKey?: string | number | null;
// }>;

// async function getZoomSdkJwt(): Promise<string> {
//   const response = await apiFetch<ZoomSdkJwtResponse>(
//     "/v1/live-classes/zoom/sdk-jwt",
//     {
//       method: "GET",
//     },
//   );

//   if (!response) {
//     throw new Error("The Zoom authorization server returned no response.");
//   }

//   if (response.status !== "success") {
//     throw new Error(response.message || "Could not authorize the Zoom SDK.");
//   }

//   const token = response.data?.jwtToken?.trim();

//   if (!token) {
//     throw new Error("The server did not return a Zoom SDK JWT.");
//   }

//   return token;
// }

// const ZoomProvider = ({ children, refreshKey }: ZoomProviderProps) => {
//   const [jwtToken, setJwtToken] = useState<string | null>(null);
//   const [loading, setLoading] = useState(true);
//   const [errorMessage, setErrorMessage] = useState<string | null>(null);
//   const [retryCount, setRetryCount] = useState(0);

//   useEffect(() => {
//     let active = true;

//     const initializeZoom = async () => {
//       setLoading(true);
//       setErrorMessage(null);
//       setJwtToken(null);

//       try {
//         const token = await getZoomSdkJwt();

//         if (active) {
//           setJwtToken(token);
//         }
//       } catch (error) {
//         const message =
//           error instanceof Error
//             ? error.message
//             : "Unable to initialize the Zoom classroom.";

//         console.error("[ZoomProvider] JWT loading failed:", error);

//         if (active) {
//           setErrorMessage(message);
//         }
//       } finally {
//         if (active) {
//           setLoading(false);
//         }
//       }
//     };

//     initializeZoom();

//     return () => {
//       active = false;
//     };
//   }, [refreshKey, retryCount]);

//   if (loading) {
//     return (
//       <View className="flex-1 items-center justify-center bg-white px-6">
//         <ActivityIndicator size="large" />

//         <Text className="mt-4 text-center font-saansMedium text-sm text-black/70">
//           Preparing Zoom classroom...
//         </Text>
//       </View>
//     );
//   }

//   if (!jwtToken) {
//     return (
//       <View className="flex-1 items-center justify-center bg-white px-8">
//         <Text className="text-center font-saansSemiBold text-xl text-black">
//           Classroom unavailable
//         </Text>

//         <Text className="mt-3 text-center font-saansMedium text-sm leading-5 text-black/60">
//           {errorMessage ||
//             "Zoom could not be initialized. Check your internet connection and try again."}
//         </Text>

//         <Pressable
//           accessibilityRole="button"
//           accessibilityLabel="Retry Zoom initialization"
//           onPress={() => setRetryCount((current) => current + 1)}
//           className="mt-6 rounded-full bg-light-primary px-7 py-3"
//           style={({ pressed }) => ({
//             opacity: pressed ? 0.8 : 1,
//             transform: [{ scale: pressed ? 0.98 : 1 }],
//           })}
//         >
//           <Text className="font-saansSemiBold text-sm uppercase text-white">
//             Try Again
//           </Text>
//         </Pressable>
//       </View>
//     );
//   }

//   return (
//     <ZoomSDKProvider
//       config={{
//         jwtToken,
//         domain: "zoom.us",
//         enableLog: true,
//         logSize: 5,
//       }}
//     >
//       {children}
//     </ZoomSDKProvider>
//   );
// };

// export default ZoomProvider;

import React, { PropsWithChildren, useEffect, useState } from "react";

import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { ZoomSDKProvider } from "@zoom/meetingsdk-react-native";

import { apiFetch } from "../../lib/api/client";

type ZoomSdkJwtResponse = {
  status: "success" | "fail";
  message?: string;
  data?: {
    jwtToken?: string;
  };
};

type ZoomProviderProps = PropsWithChildren<{
  refreshKey?: string | number | null;
}>;

async function getZoomSdkJwt(): Promise<string> {
  const response = await apiFetch<ZoomSdkJwtResponse>(
    "/v1/live-classes/zoom/sdk-jwt",
    {
      method: "GET",
    },
  );

  if (!response) {
    throw new Error("The Zoom authorization server returned no response.");
  }

  if (response.status !== "success") {
    throw new Error(response.message || "Could not authorize the Zoom SDK.");
  }

  const token = response.data?.jwtToken?.trim();

  if (!token) {
    throw new Error("The server did not return a Zoom SDK JWT.");
  }

  return token;
}

const ZoomProvider = ({ children, refreshKey }: ZoomProviderProps) => {
  const [jwtToken, setJwtToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    const initializeZoom = async () => {
      setLoading(true);
      setErrorMessage(null);

      try {
        const token = await getZoomSdkJwt();

        if (!active) {
          return;
        }

        console.log("[ZoomProvider] JWT received");

        setJwtToken(token);
      } catch (error) {
        if (!active) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : "Unable to initialize the Zoom classroom.";

        console.error("[ZoomProvider] JWT loading failed:", error);

        setJwtToken(null);
        setErrorMessage(message);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    initializeZoom();

    return () => {
      active = false;
    };
  }, [refreshKey, retryCount]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-6">
        <ActivityIndicator size="large" />

        <Text className="mt-4 text-center font-saansMedium text-sm text-black/70">
          Preparing Zoom classroom...
        </Text>
      </View>
    );
  }

  if (!jwtToken) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-8">
        <Text className="text-center font-saansSemiBold text-xl text-black">
          Classroom unavailable
        </Text>

        <Text className="mt-3 text-center font-saansMedium text-sm leading-5 text-black/60">
          {errorMessage ||
            "Zoom could not be initialized. Check your internet connection and try again."}
        </Text>

        <Pressable
          onPress={() => setRetryCount((current) => current + 1)}
          className="mt-6 rounded-full bg-light-primary px-7 py-3"
        >
          <Text className="font-saansSemiBold text-sm uppercase text-white">
            Try Again
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ZoomSDKProvider
      config={{
        jwtToken,
        domain: "zoom.us",
        enableLog: true,
        logSize: 5,
      }}
    >
      {children}
    </ZoomSDKProvider>
  );
};

export default ZoomProvider;
