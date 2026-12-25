import type { ConfigContext, ExpoConfig } from "expo/config";
import { withAppDelegate, withEntitlementsPlist, type ConfigPlugin } from "expo/config-plugins";

// expo-notifications always adds the push entitlement (aps-environment), but the
// app only schedules local reminders — no push server. The App Store profile has
// no Push capability, so the entitlement broke build 7; drop it.
// iOS keeps a snapshot of the launch screen in Library/SplashBoard and often
// doesn't redraw it after an update, so testers who installed an early build
// kept seeing the old mascot art. Dropping the snapshot on every launch makes
// iOS draw the current (blank) launch screen next time.
const withFreshLaunchSnapshot: ConfigPlugin = (config) =>
  withAppDelegate(config, (c) => {
    const line = 'try? FileManager.default.removeItem(atPath: NSHomeDirectory() + "/Library/SplashBoard")';
    if (c.modResults.language === "swift" && !c.modResults.contents.includes("Library/SplashBoard")) {
      c.modResults.contents = c.modResults.contents.replace(
        /(didFinishLaunchingWithOptions[^{]*\{\n)/,
        `$1    ${line}\n`,
      );
    }
    return c;
  });

const withoutPushEntitlement: ConfigPlugin = (config) =>
  withEntitlementsPlist(config, (c) => {
    delete c.modResults["aps-environment"];
    return c;
  });

/**
 * EAS / TestFlight config.
 * EAS project @deriomoni/king-speech (created 2026-12-04).
 * EAS_PROJECT_ID env overrides it if ever needed.
 */
// "123-abc.apps.googleusercontent.com" → "com.googleusercontent.apps.123-abc"
const GOOGLE_IOS_URL_SCHEME = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
  ? process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID.split(".").reverse().join(".")
  : "";

const EAS_PROJECT_ID = process.env.EAS_PROJECT_ID ?? "334c307b-5269-41e7-bdf5-1c6e2247608f";

const plugins: ExpoConfig["plugins"] = [
  [
    "expo-router",
    {
      origin: process.env.EXPO_PUBLIC_API_URL
        ? new URL(process.env.EXPO_PUBLIC_API_URL).origin
        : "https://replit.com/",
    },
  ],
  "expo-font",
  "expo-web-browser",
  "expo-apple-authentication",
  "expo-image",
  "expo-sharing",
  // Local reminders (lib/notifications) — scheduled on the device, no push server.
  // listed before expo-notifications: mods run last-registered-first, so this one runs after it
  // ExpoConfig types accept only string plugins, but function plugins are supported.
  withoutPushEntitlement as unknown as string,
  withFreshLaunchSnapshot as unknown as string,
  "expo-notifications",
  [
    "expo-splash-screen",
    {
      image: "./assets/images/splash-icon.png", // blank: BrandSplash draws the animated logo
      resizeMode: "contain",
      backgroundColor: "#18181A", // = theme bg (dark, the default)
      dark: { backgroundColor: "#18181A" },
    },
  ],
  "expo-status-bar",
  "expo-video",
  [
    // Google AdMob (lib/ads): rewarded videos and the occasional interstitial
    // on the free plan. iOS = the real King Speech AdMob app; Android has no
    // AdMob app yet, so Google's public test app id stands in.
    "react-native-google-mobile-ads",
    {
      iosAppId: process.env.ADMOB_IOS_APP_ID || "ca-app-pub-7603542481057850~8991006411",
      androidAppId: process.env.ADMOB_ANDROID_APP_ID || "ca-app-pub-3940256099942544~3347511713",
      // Google's SKAdNetwork id: lets iOS attribute installs from AdMob ads
      // without tracking (required by Google for full iOS fill).
      skAdNetworkItems: ["cstr6suwn9.skadnetwork"],
    },
  ],
  // Own dev client — needed for the native face-tracking modules (no Expo Go).
  "expo-dev-client",
  [
    // Camera + mic permission texts (RU base; EN via `locales` below). Also used
    // by the expo-camera fallback path. VisionCamera v5 ships no config plugin,
    // so these strings / Android permissions come from here.
    "expo-camera",
    {
      cameraPermission:
        "King Speech использует камеру, чтобы снимать тебя в упражнениях «Роли» и подсказывать, как встать в кадр. Видео остаётся на телефоне.",
      microphonePermission:
        "King Speech использует микрофон, чтобы записывать твою речь в упражнениях.",
      recordAudioAndroid: true,
    },
  ],
  [
    // Face tracking: ML Kit FaceDetection pod needs iOS ≥ 15.5 (Expo modules
    // already require 16.4); react-native-vision-camera-face-detector needs
    // Android minSdk 26.
    "expo-build-properties",
    {
      ios: { deploymentTarget: "16.4" },
      android: { minSdkVersion: 26 },
    },
  ],
  [
    "expo-audio",
    {
      microphonePermission:
        "King Speech использует микрофон, чтобы записывать твою речь в упражнениях.",
    },
  ],
  [
    "expo-image-picker",
    {
      photosPermission:
        "King Speech использует доступ к фото, чтобы установить твой аватар.",
    },
  ],
  [
    "expo-speech-recognition",
    {
      microphonePermission:
        "King Speech использует микрофон для распознавания твоей речи в упражнениях.",
      speechRecognitionPermission:
        "King Speech использует распознавание речи, чтобы сверять сказанные слова с текстом и словарём.",
      androidSpeechServicePackages: ["com.google.android.googlequicksearchbox"],
    },
  ],
];

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "King Speech",
  slug: "king-speech",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "kingspeech",
  userInterfaceStyle: "automatic",
  ios: {
    supportsTablet: false,
    // Portrait-only on iPad needs full-screen (no Split View) for App Store review.
    requireFullScreen: true,
    bundleIdentifier: "com.kingspeech.app",
    usesAppleSignIn: true,
    // buildNumber is managed by EAS (eas.json: appVersionSource "remote" +
    // autoIncrement) — every store build gets the next unique number.
    // Only HTTPS + hashing (expo-crypto SHA-256 nonce): exempt from export rules.
    config: { usesNonExemptEncryption: false },
    infoPlist: {
      // Lets iOS pick the RU/EN InfoPlist.strings from `locales` (permission texts).
      CFBundleAllowMixedLocalizations: true,
      // Google Sign-In returns to the app via the reversed iOS client ID. Setting
      // CFBundleURLTypes replaces the ones `scheme` generates, so list them too.
      ...(GOOGLE_IOS_URL_SCHEME
        ? { CFBundleURLTypes: [{ CFBundleURLSchemes: ["kingspeech", "com.kingspeech.app", GOOGLE_IOS_URL_SCHEME] }] }
        : {}),
    },
    // Required-reason APIs used by React Native / Expo core. VisionCamera and
    // Google ML Kit pods ship their own PrivacyInfo.xcprivacy, which Xcode
    // merges into the app's report. Face tracking collects no data: frames are
    // processed on device and never leave the phone.
    privacyManifests: {
      NSPrivacyAccessedAPITypes: [
        { NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults", NSPrivacyAccessedAPITypeReasons: ["CA92.1"] },
        { NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryFileTimestamp", NSPrivacyAccessedAPITypeReasons: ["C617.1"] },
        { NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategorySystemBootTime", NSPrivacyAccessedAPITypeReasons: ["35F9.1"] },
        { NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryDiskSpace", NSPrivacyAccessedAPITypeReasons: ["E174.1"] },
      ],
    },
  },
  // Localised iOS permission texts (InfoPlist.strings).
  locales: {
    ru: "./locales/ru.json",
    en: "./locales/en.json",
    kk: "./locales/kk.json",
  },
  android: {
    package: "com.kingspeech.app",
    permissions: ["android.permission.CAMERA", "android.permission.RECORD_AUDIO"],
    adaptiveIcon: {
      backgroundColor: "#FFD857",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      monochromeImage: "./assets/images/android-icon-foreground.png",
    },
  },
  web: {
    favicon: "./assets/images/favicon.png",
  },
  plugins,
  experiments: {
    typedRoutes: true,
    reactCompiler: false,
  },
  ...(EAS_PROJECT_ID
    ? {
        updates: {
          url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
          enabled: true,
          checkAutomatically: "ON_LOAD",
          fallbackToCacheTimeout: 0,
        },
        runtimeVersion: {
          policy: "appVersion",
        },
      }
    : {}),
  extra: {
    ...config.extra,
    eas: {
      projectId: EAS_PROJECT_ID || undefined,
    },
  },
});
