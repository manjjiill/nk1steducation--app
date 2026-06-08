import React, { PropsWithChildren, useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { ZoomSDKProvider } from "@zoom/meetingsdk-react-native";
import { apiFetch } from "../../lib/api/client";

type ZoomSdkJwtResponse = {
  status: "success" | "fail";
  data?: {
    jwtToken?: string;
  };
};

async function getZoomSdkJwt(): Promise<string | null> {
  try {
    const response = await apiFetch<ZoomSdkJwtResponse>(
      "/v1/live-classes/zoom/sdk-jwt",
      {
        method: "GET",
      },
    );

    console.log("ZOOM SDK JWT RESPONSE:", response);

    if (!response || response.status !== "success") {
      console.log("ZOOM SDK JWT REQUEST FAILED");
      return null;
    }

    const token = response.data?.jwtToken;

    if (!token) {
      console.log("ZOOM SDK JWT IS EMPTY");
      return null;
    }

    return token;
  } catch (error) {
    console.log("GET ZOOM SDK JWT ERROR:", error);
    return null;
  }
}

const ZoomProvider = ({ children }: PropsWithChildren) => {
  const [jwtToken, setJwtToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadJwt = async () => {
      try {
        const token = await getZoomSdkJwt();

        console.log("ZOOM SDK JWT EXISTS:", Boolean(token));

        setJwtToken(token);
      } catch (error) {
        console.log("LOAD ZOOM JWT ERROR:", error);
      } finally {
        setLoading(false);
      }
    };

    loadJwt();
  }, []);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#fff",
        }}
      >
        <ActivityIndicator />
      </View>
    );
  }

  if (!jwtToken) {
    console.log("Zoom JWT not available. App will continue without Zoom SDK.");

    return <>{children}</>;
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
