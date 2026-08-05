// const { withAndroidManifest } = require("@expo/config-plugins");

// module.exports = function withZoomManifest(config) {
//   return withAndroidManifest(config, async (config) => {
//     const manifest = config.modResults;
//     const app = manifest.manifest.application[0];

//     // Ensure the Android tools namespace exists
//     if (!manifest.manifest.$["xmlns:tools"]) {
//       manifest.manifest.$["xmlns:tools"] = "http://schemas.android.com/tools";
//     }

//     // Replace Expo's backup rule with Zoom's rule
//     app.$["tools:replace"] = app.$["tools:replace"]
//       ? app.$["tools:replace"] + ",android:allowBackup"
//       : "android:allowBackup";
//     app.$["android:allowBackup"] = "false";

//     // NEW: Absolutely force cleartext traffic to bypass all SDK restrictions
//     app.$["android:usesCleartextTraffic"] = "true";

//     return config;
//   });
// };

const { withAndroidManifest } = require("@expo/config-plugins");

const REMOVE_PERMISSIONS = [
  "android.permission.CAMERA",
  "android.permission.FOREGROUND_SERVICE_CAMERA",
  "android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION",
  "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",
];

const REQUIRED_PERMISSIONS = [
  "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_MICROPHONE",
  "android.permission.FOREGROUND_SERVICE_CONNECTED_DEVICE",
];

function ensurePermission(manifest, permissionName) {
  manifest["uses-permission"] = manifest["uses-permission"] || [];

  const existingPermission = manifest["uses-permission"].find(
    (permission) => permission?.$?.["android:name"] === permissionName,
  );

  if (existingPermission) {
    delete existingPermission.$["tools:node"];
    return;
  }

  manifest["uses-permission"].push({
    $: {
      "android:name": permissionName,
    },
  });
}

function removePermission(manifest, permissionName) {
  manifest["uses-permission"] = manifest["uses-permission"] || [];

  const existingPermission = manifest["uses-permission"].find(
    (permission) => permission?.$?.["android:name"] === permissionName,
  );

  if (existingPermission) {
    existingPermission.$["tools:node"] = "remove";
    return;
  }

  manifest["uses-permission"].push({
    $: {
      "android:name": permissionName,
      "tools:node": "remove",
    },
  });
}

module.exports = function withZoomManifest(config) {
  return withAndroidManifest(config, async (config) => {
    const manifest = config.modResults.manifest;

    manifest.$ = manifest.$ || {};
    manifest.$["xmlns:tools"] =
      manifest.$["xmlns:tools"] || "http://schemas.android.com/tools";

    for (const permission of REQUIRED_PERMISSIONS) {
      ensurePermission(manifest, permission);
    }

    for (const permission of REMOVE_PERMISSIONS) {
      removePermission(manifest, permission);
    }

    const application = manifest.application?.[0];

    if (!application) {
      throw new Error("Android application element was not found.");
    }

    application.service = application.service || [];

    const zoomServiceName = "com.zipow.videobox.share.ScreenShareServiceForSDK";

    let zoomService = application.service.find(
      (service) => service?.$?.["android:name"] === zoomServiceName,
    );

    if (!zoomService) {
      zoomService = {
        $: {
          "android:name": zoomServiceName,
        },
      };

      application.service.push(zoomService);
    }

    zoomService.$ = {
      ...zoomService.$,
      "android:name": zoomServiceName,
      "android:exported": "false",
      "android:label": "Zoom",

      // Retain only the service types required for classroom audio.
      "android:foregroundServiceType": "microphone|connectedDevice",

      "tools:replace": "android:foregroundServiceType",
    };

    // Do not remove this service because Zoom uses it for audio FGS too.
    delete zoomService.$["tools:node"];

    return config;
  });
};
