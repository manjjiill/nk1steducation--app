const {
  AndroidConfig,
  withAndroidManifest,
  withDangerousMod,
} = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

module.exports = function withNetworkConfig(config) {
  config = withAndroidManifest(config, (config) => {
    const androidManifest = config.modResults;
    const manifest = androidManifest.manifest;

    manifest.$ = manifest.$ || {};
    manifest.$["xmlns:tools"] = "http://schemas.android.com/tools";

    const app =
      AndroidConfig.Manifest.getMainApplicationOrThrow(androidManifest);

    app.$ = app.$ || {};

    // Reference the generated XML resource.
    app.$["android:networkSecurityConfig"] = "@xml/network_security_config";

    // Actually enable cleartext traffic for hosts allowed by the XML.
    app.$["android:usesCleartextTraffic"] = "true";

    const existingReplace = app.$["tools:replace"] || "";

    const replaceValues = existingReplace
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

    replaceValues.push(
      "android:networkSecurityConfig",
      "android:usesCleartextTraffic",
    );

    app.$["tools:replace"] = [...new Set(replaceValues)].join(",");

    return config;
  });

  config = withDangerousMod(config, [
    "android",
    async (config) => {
      const sourceFile = path.join(
        config.modRequest.projectRoot,
        "network_security_config.xml",
      );

      const targetDirectory = path.join(
        config.modRequest.platformProjectRoot,
        "app",
        "src",
        "main",
        "res",
        "xml",
      );

      const targetFile = path.join(
        targetDirectory,
        "network_security_config.xml",
      );

      if (!fs.existsSync(sourceFile)) {
        throw new Error(`Missing network security file: ${sourceFile}`);
      }

      fs.mkdirSync(targetDirectory, {
        recursive: true,
      });

      fs.copyFileSync(sourceFile, targetFile);

      // Debug resources override main resources, allowing Metro on any LAN IP.
      // Release builds keep the HTTPS-only config above.
      const debugConfig = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="true">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
</network-security-config>
`;
      for (const variant of ["debug", "debugOptimized"]) {
        const debugDirectory = path.join(
          config.modRequest.platformProjectRoot,
          "app", "src", variant, "res", "xml",
        );
        fs.mkdirSync(debugDirectory, { recursive: true });
        fs.writeFileSync(path.join(debugDirectory, "network_security_config.xml"), debugConfig);
      }

      console.log(`[withNetworkConfig] Copied network config to ${targetFile}`);

      return config;
    },
  ]);

  return config;
};
