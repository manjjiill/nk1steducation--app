const { withAndroidManifest } = require("@expo/config-plugins");

/**
 * Permissions NK Education actually requires.
 *
 * CAMERA:
 * Used when a user intentionally takes a picture for upload/profile.
 *
 * RECORD_AUDIO:
 * Kept temporarily because Zoom's VoIP meeting audio integration
 * may require it even though students remain muted.
 *
 * FOREGROUND_SERVICE:
 * Kept temporarily while testing the Zoom SDK. We explicitly remove
 * every rejected type-specific foreground-service permission.
 */
const REQUIRED_PERMISSIONS = [
  "android.permission.CAMERA",
  "android.permission.RECORD_AUDIO",
];

/**
 * Foreground-service types/features NK Education does NOT use.
 */
const REMOVE_PERMISSIONS = [
  "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_CAMERA",
  "android.permission.FOREGROUND_SERVICE_MICROPHONE",
  "android.permission.FOREGROUND_SERVICE_CONNECTED_DEVICE",
  "android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION",
  "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",

  "android.permission.SYSTEM_ALERT_WINDOW",
  "android.permission.READ_EXTERNAL_STORAGE",
  "android.permission.WRITE_EXTERNAL_STORAGE",
];

function ensurePermission(manifest, permissionName) {
  manifest["uses-permission"] = manifest["uses-permission"] || [];

  const existingPermission = manifest["uses-permission"].find(
    (permission) => permission?.$?.["android:name"] === permissionName,
  );

  if (existingPermission) {
    existingPermission.$ = existingPermission.$ || {};

    existingPermission.$["android:name"] = permissionName;

    // Make sure another previous plugin configuration
    // is not removing this permission.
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
    existingPermission.$ = {
      ...existingPermission.$,
      "android:name": permissionName,
      "tools:node": "remove",
    };

    return;
  }

  manifest["uses-permission"].push({
    $: {
      "android:name": permissionName,
      "tools:node": "remove",
    },
  });
}

/**
 * Hardware Google Play infers from the manifest, marked optional so the app
 * stays installable everywhere:
 *
 * - android.hardware.wifi: implied by ACCESS_WIFI_STATE (from the Zoom SDK).
 * - android.hardware.screen.portrait: implied by portrait-locked activities.
 *
 * Without this, Play warns that devices lacking them (some Chromebooks,
 * TVs, Android XR) cannot install the app.
 */
const OPTIONAL_FEATURES = [
  "android.hardware.wifi",
  "android.hardware.screen.portrait",
];

function ensureOptionalFeature(manifest, featureName) {
  manifest["uses-feature"] = manifest["uses-feature"] || [];

  const existingFeature = manifest["uses-feature"].find(
    (feature) => feature?.$?.["android:name"] === featureName,
  );

  if (existingFeature) {
    existingFeature.$ = {
      ...existingFeature.$,
      "android:name": featureName,
      "android:required": "false",
    };

    return;
  }

  manifest["uses-feature"].push({
    $: {
      "android:name": featureName,
      "android:required": "false",
    },
  });
}

function removeZoomScreenShareService(application) {
  application.service = application.service || [];

  const zoomServiceName = "com.zipow.videobox.share.ScreenShareServiceForSDK";

  const existingService = application.service.find(
    (service) => service?.$?.["android:name"] === zoomServiceName,
  );

  if (existingService) {
    /**
     * Completely replace its attributes.
     *
     * Do NOT leave:
     *
     * android:foregroundServiceType="microphone|connectedDevice"
     *
     * or:
     *
     * tools:replace="android:foregroundServiceType"
     */
    existingService.$ = {
      "android:name": zoomServiceName,
      "tools:node": "remove",
    };

    return;
  }

  /**
   * Even if the service hasn't been merged yet,
   * add a manifest-merger removal rule so that if Zoom's
   * library contributes it later, Android removes it.
   */
  application.service.push({
    $: {
      "android:name": zoomServiceName,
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

    /**
     * Keep permissions actually needed by NK Education.
     */
    for (const permission of REQUIRED_PERMISSIONS) {
      ensurePermission(manifest, permission);
    }

    /**
     * Explicitly remove FGS permissions/features that Zoom
     * or another dependency could merge into the manifest.
     */
    for (const permission of REMOVE_PERMISSIONS) {
      removePermission(manifest, permission);
    }

    for (const feature of OPTIONAL_FEATURES) {
      ensureOptionalFeature(manifest, feature);
    }

    const application = manifest.application?.[0];

    if (!application) {
      throw new Error("Android application element was not found.");
    }

    /**
     * Remove Zoom's ScreenShareServiceForSDK.
     *
     * NK Education students do not:
     * - share screens
     * - transmit video
     * - use microphone FGS
     * - use connected-device FGS
     * - continue Zoom audio in the background
     */
    removeZoomScreenShareService(application);

    return config;
  });
};
