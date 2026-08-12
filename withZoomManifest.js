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
  "android.permission.FOREGROUND_SERVICE",
];

/**
 * Foreground-service types/features NK Education does NOT use.
 */
const REMOVE_PERMISSIONS = [
  "android.permission.FOREGROUND_SERVICE_CAMERA",
  "android.permission.FOREGROUND_SERVICE_MICROPHONE",
  "android.permission.FOREGROUND_SERVICE_CONNECTED_DEVICE",
  "android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION",
  "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",

  // Zoom features not used by the student application.
  "android.permission.SYSTEM_ALERT_WINDOW",

  // Legacy storage permissions.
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
