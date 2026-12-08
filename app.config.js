const fs = require("fs");
const path = require("path");

module.exports = ({ config }) => {
  const servicesFile =
    process.env.GOOGLE_SERVICES_JSON || "./google-services.json";
  const absolutePath = path.resolve(__dirname, servicesFile);

  if (!fs.existsSync(absolutePath)) {
    if (process.env.GOOGLE_SERVICES_JSON) {
      throw new Error("GOOGLE_SERVICES_JSON points to a missing Firebase config file.");
    }
    console.warn(
      "[Push setup] Android push requires google-services.json for com.nk1steducation.app in the project root. Add it and run Android prebuild before rebuilding.",
    );
    return config;
  }

  const services = JSON.parse(fs.readFileSync(absolutePath, "utf8"));
  const matchesPackage = services.client?.some(
    (client) =>
      client.client_info?.android_client_info?.package_name ===
      config.android?.package,
  );

  if (!matchesPackage) {
    throw new Error(
      `Firebase config must contain an Android client for ${config.android?.package}.`,
    );
  }

  return {
    ...config,
    android: { ...config.android, googleServicesFile: servicesFile },
  };
};
