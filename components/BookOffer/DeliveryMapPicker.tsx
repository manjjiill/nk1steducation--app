import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import {
  KATHMANDU,
  NEPAL_BOUNDS,
  isInNepal,
  type LatLng,
} from "@/lib/delivery/deliveryPlace";

type Props = {
  value: LatLng | null;
  /** A spot tapped on the map (inside Nepal). */
  onPick: (point: LatLng) => void;
  /** Fixed height; omit to fill the parent (full-screen picker). */
  height?: number;
};

/*
 * Leaflet inside a WebView: the app has no native map module, and this needs
 * no new native build. Same tiles and valley outline as the website.
 */
function buildHtml(start: LatLng | null) {
  const center = start ?? KATHMANDU;

  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #eef0f4; }
  .leaflet-control-attribution { font-size: 9px; }

  .pin { filter: drop-shadow(0 4px 6px rgba(15,23,42,.35)); transform-origin: 50% 100%; animation: drop .35s cubic-bezier(.2,1.4,.4,1); }
  @keyframes drop { from { transform: translateY(-14px) scale(.8); opacity: 0; } to { transform: none; opacity: 1; } }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
  onerror="window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({type:'error'}))"></script>
<script>
  function tell(message) {
    window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }

  var bounds = L.latLngBounds([${NEPAL_BOUNDS.south}, ${NEPAL_BOUNDS.west}], [${NEPAL_BOUNDS.north}, ${NEPAL_BOUNDS.east}]);
  var map = L.map("map", {
    zoomControl: true,
    maxBounds: bounds.pad(0.05),
    minZoom: 7,
    attributionControl: true
  }).setView([${center.lat}, ${center.lng}], ${start ? 16 : 12});

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap"
  }).addTo(map);

  var icon = L.divIcon({
    className: "",
    iconSize: [30, 40],
    iconAnchor: [15, 38],
    html: '<svg class="pin" width="30" height="40" viewBox="0 0 30 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 1C7.3 1 1 7.2 1 14.9 1 25.3 15 39 15 39s14-13.7 14-24.1C29 7.2 22.7 1 15 1Z" fill="#5749da" stroke="white" stroke-width="2"/><circle cx="15" cy="15" r="5" fill="white"/></svg>'
  });

  var marker = null;

  function placePin(lat, lng) {
    if (marker) marker.setLatLng([lat, lng]);
    else marker = L.marker([lat, lng], { icon: icon }).addTo(map);
  }

  ${start ? `placePin(${start.lat}, ${start.lng});` : ""}

  map.on("click", function (event) {
    var lat = event.latlng.lat, lng = event.latlng.lng;
    if (!bounds.contains(event.latlng)) {
      tell({ type: "outside" });
      return;
    }
    placePin(lat, lng);
    tell({ type: "pick", lat: lat, lng: lng });
  });

  // From the app: a search result to show.
  window.showSpot = function (lat, lng) {
    placePin(lat, lng);
    map.flyTo([lat, lng], Math.max(map.getZoom(), 16), { duration: 0.8 });
  };

  tell({ type: "ready" });
</script>
</body>
</html>`;
}

export default function DeliveryMapPicker({ value, onPick, height }: Props) {
  const webViewRef = useRef<WebView>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [outsideHint, setOutsideHint] = useState(false);

  // Built once: later spots are sent in, so the map is not reloaded.
  const initialValue = useRef(value);
  const html = useMemo(() => buildHtml(initialValue.current), []);

  // The last spot the map itself reported, so it is not sent back to it.
  const lastFromMap = useRef<LatLng | null>(value);

  useEffect(() => {
    if (state !== "ready" || !value) return;

    const fromMap = lastFromMap.current;
    if (fromMap && fromMap.lat === value.lat && fromMap.lng === value.lng) {
      return;
    }

    lastFromMap.current = value;
    webViewRef.current?.injectJavaScript(
      `window.showSpot && window.showSpot(${value.lat}, ${value.lng}); true;`,
    );
  }, [state, value]);

  const handleMessage = (event: WebViewMessageEvent) => {
    let message: { type: string; lat?: number; lng?: number };

    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }

    if (message.type === "ready") {
      setState("ready");
      return;
    }

    if (message.type === "error") {
      setState("error");
      return;
    }

    if (message.type === "outside") {
      setOutsideHint(true);
      return;
    }

    if (
      message.type === "pick" &&
      typeof message.lat === "number" &&
      typeof message.lng === "number"
    ) {
      const point = { lat: message.lat, lng: message.lng };
      if (!isInNepal(point)) {
        setOutsideHint(true);
        return;
      }

      setOutsideHint(false);
      lastFromMap.current = point;
      onPick(point);
    }
  };

  return (
    <View style={height ? undefined : { flex: 1 }}>
      <View
        style={height ? { height } : { flex: 1 }}
        className="overflow-hidden bg-[#eef0f4]"
      >
        <WebView
          ref={webViewRef}
          source={{ html, baseUrl: "https://www.nk1steducation.com" }}
          originWhitelist={["*"]}
          javaScriptEnabled
          domStorageEnabled
          onMessage={handleMessage}
          onError={() => setState("error")}
          nestedScrollEnabled
          style={{ flex: 1, backgroundColor: "transparent" }}
        />

        {state === "loading" ? (
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center bg-[#eef0f4]"
          >
            <ActivityIndicator color="#5749da" />
            <Text className="mt-2 font-saansMedium text-xs text-black/45">
              Loading map...
            </Text>
          </View>
        ) : null}

        {state === "error" ? (
          <View className="absolute inset-0 items-center justify-center bg-[#eef0f4] px-6">
            <Text className="text-center font-saansMedium text-sm text-black/60">
              The map could not load. Check your connection, or search for your
              area above.
            </Text>
          </View>
        ) : null}
      </View>

      {outsideHint ? (
        <View
          pointerEvents="none"
          style={{ position: "absolute", top: 12, left: 12, right: 12 }}
          className="rounded-xl bg-red-600 px-3 py-2"
        >
          <Text className="text-center font-saansSemiBold text-xs text-white">
            We deliver within Nepal only. Tap a spot inside Nepal.
          </Text>
        </View>
      ) : null}
    </View>
  );
}
