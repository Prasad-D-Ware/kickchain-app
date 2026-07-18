import type { ConfigContext, ExpoConfig } from "expo/config";

const APP_NAME = "Kickchain";
const APP_SLUG = "kickchain";
const BUNDLE_ID = "com.kickchain.app";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: APP_NAME,
  slug: APP_SLUG,
  version: "1.0.0",
  orientation: "portrait",
  scheme: APP_SLUG,
  userInterfaceStyle: "automatic",
  ios: {
    supportsTablet: true,
    icon: "./assets/oddwells-icon.icon",
    bundleIdentifier: BUNDLE_ID,
  },
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/images/adaptive-icon.png",
      backgroundColor: "#ffffff",
    },
    softwareKeyboardLayoutMode: "resize",
    package: BUNDLE_ID,
  },
  web: {
    bundler: "metro",
    output: "server",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    [
      "expo-router",
      {
        unstable_useServerMiddleware: true,
        headers: {
          "Cross-Origin-Embedder-Policy": "credentialless",
          "Cross-Origin-Opener-Policy": "same-origin",
        },
      },
    ],
    [
      "expo-splash-screen",
      {
        backgroundColor: "#0DA51B",
        image: "./assets/images/kickchain-splash.png",
        imageWidth: 64,
        resizeMode: "contain",
        dark: {
          backgroundColor: "#000000",
          image: "./assets/images/kickchain-splash.png",
        },
      },
    ],
    "expo-font",
    "expo-web-browser",
    "expo-image",
    "expo-sqlite",
    "expo-status-bar",
    "./plugins/with-fix-dev-launcher-cycle",
    "./plugins/with-ios-embedded-framework-dsyms",
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    router: {
      unstable_useServerMiddleware: true,
    },
    eas: {
      projectId: "2ce380bd-c094-4a47-9fb8-b5ceac31005b",
    },
  },
});
