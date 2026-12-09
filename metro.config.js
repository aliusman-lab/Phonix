const path = require("path");
const { loadEnvFiles } = require("@expo/env");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

// Expo CLI loads .env from the repo root (where package.json lives); also load
// mobile/.env without overwriting shell or root env values.
loadEnvFiles([path.join(__dirname, "mobile", ".env")], {
  force: true,
  silent: true,
});

const config = getDefaultConfig(__dirname);

if (!config.resolver.sourceExts.includes("cjs")) {
  config.resolver.sourceExts.push("cjs");
}

module.exports = withNativeWind(config, { input: "./global.css" });
