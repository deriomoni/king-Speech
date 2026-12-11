/**
 * Ads on the free plan (Google AdMob). Royal / Emperor never see any.
 *
 *   showRewarded()        — a rewarded video; resolves true once the reward is
 *                           earned (Vocabulary hint / extra time / word swap,
 *                           «Бесплатные монеты» on the coins screen)
 *   maybeShowInterstitial() — a full-screen ad after a Show Time performance,
 *                           capped: never on the first performance of a launch,
 *                           then every 2nd one and at most once per 3 minutes
 *
 * Ad unit ids come from EXPO_PUBLIC_ADMOB_IOS_REWARDED / _INTERSTITIAL (and the
 * _ANDROID_ pair); until they are set Google's public test units are used, so
 * TestFlight shows the «Test Ad» banners. Ads are requested non-personalised,
 * so no App Tracking Transparency prompt is needed. Every failure resolves
 * quietly — a missing ad never blocks the user.
 */
import { Platform } from "react-native";
import mobileAds, { AdEventType, InterstitialAd, RewardedAd, RewardedAdEventType, TestIds } from "react-native-google-mobile-ads";

const env = (ios?: string, android?: string) => (Platform.OS === "ios" ? ios : android) || "";
const REWARDED_ID =
  env(process.env.EXPO_PUBLIC_ADMOB_IOS_REWARDED, process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED) || TestIds.REWARDED;
const INTERSTITIAL_ID =
  env(process.env.EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL, process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL) || TestIds.INTERSTITIAL;
const REQUEST = { requestNonPersonalizedAdsOnly: true };

let started: Promise<unknown> | null = null;
function init() {
  if (!started) started = mobileAds().initialize().catch(() => null);
  return started;
}

/** Show a rewarded video. Resolves true if the user earned the reward. */
export async function showRewarded(): Promise<boolean> {
  try {
    await init();
    const ad = RewardedAd.createForAdRequest(REWARDED_ID, REQUEST);
    return await new Promise<boolean>((resolve) => {
      let earned = false;
      let done = false;
      const finish = (v: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        offs.forEach((off) => off());
        resolve(v);
      };
      // no fill / no network: give up after 12 s instead of hanging
      const timer = setTimeout(() => finish(false), 12000);
      const offs = [
        ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
          clearTimeout(timer);
          ad.show().catch(() => finish(false));
        }),
        ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => { earned = true; }),
        ad.addAdEventListener(AdEventType.CLOSED, () => finish(earned)),
        ad.addAdEventListener(AdEventType.ERROR, () => finish(false)),
      ];
      ad.load();
    });
  } catch {
    return false;
  }
}

// ── interstitial after performances ─────────────────────────────────────────
let performances = 0;
let lastShownAt = 0;
let ready: InterstitialAd | null = null;
let loading = false;

/** Load the next interstitial in the background so it shows instantly. */
export function preloadInterstitial() {
  if (ready || loading) return;
  loading = true;
  init().then(() => {
    try {
      const ad = InterstitialAd.createForAdRequest(INTERSTITIAL_ID, REQUEST);
      const offLoad = ad.addAdEventListener(AdEventType.LOADED, () => { ready = ad; loading = false; offLoad(); offErr(); });
      const offErr = ad.addAdEventListener(AdEventType.ERROR, () => { loading = false; offLoad(); offErr(); });
      ad.load();
    } catch {
      loading = false;
    }
  });
}

/** Called after a finished performance (free plan only). */
export function maybeShowInterstitial() {
  performances += 1;
  const due = performances >= 2 && performances % 2 === 0 && Date.now() - lastShownAt > 3 * 60 * 1000;
  if (!due || !ready) { preloadInterstitial(); return; }
  const ad = ready;
  ready = null;
  lastShownAt = Date.now();
  const off = ad.addAdEventListener(AdEventType.CLOSED, () => { off(); preloadInterstitial(); });
  ad.show().catch(() => preloadInterstitial());
}
