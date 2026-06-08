const { withAndroidManifest } = require("@expo/config-plugins");

module.exports = function withZoomManifest(config) {
  return withAndroidManifest(config, async (config) => {
    const manifest = config.modResults;
    const app = manifest.manifest.application[0];

    // Ensure the Android tools namespace exists
    if (!manifest.manifest.$["xmlns:tools"]) {
      manifest.manifest.$["xmlns:tools"] = "http://schemas.android.com/tools";
    }

    // Replace Expo's backup rule with Zoom's rule
    app.$["tools:replace"] = app.$["tools:replace"]
      ? app.$["tools:replace"] + ",android:allowBackup"
      : "android:allowBackup";
    app.$["android:allowBackup"] = "false";

    // NEW: Absolutely force cleartext traffic to bypass all SDK restrictions
    app.$["android:usesCleartextTraffic"] = "true";

    return config;
  });
};
