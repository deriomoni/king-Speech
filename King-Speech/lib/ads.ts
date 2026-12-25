/**
 * Ads on the free plan (Google AdMob). Royal / Emperor never see any.
 *
 *   showRewarded()        — a rewarded video; resolves true once the reward is
 *                           earned (Vocabulary hint / extra time / word swap,
 *                           «Бесплатные монеты» on the coins screen)
 *   maybeShowInterstitial() — a full-screen ad after a Show Time performance or
 *                           on leaving a finished Path level, at most once
 *                           per 2 minutes
 *
 * Real AdMob units for iOS are below. Google's public test units are used in
 * dev and whenever EXPO_PUBLIC_ADS_TEST=1 (set in EAS for TestFlight builds
 * before release — remove it for the App Store build), and on Android, which
 * has no AdMob app yet. Ads are requested non-personalised,
 * so no App Tracking Transparency prompt is needed. Every failure resolves
 * quietly — a missing ad never blocks the user.
 */
import { Platform } from "react-native";
import mobileAds, { AdsConsent, AdEventType, InterstitialAd, RewardedAd, RewardedAdEventType, TestIds } from "react-native-google-mobile-ads";

const BASE_TEST = __DEV__ || process.env.EXPO_PUBLIC_ADS_TEST === "1" || Platform.OS !== "ios";
// TestFlight testers (a sandbox subscription, lib/purchases) get Google's
// test ads: they always fill, and the developer's own views and clicks on
// real ads would break AdMob policy.
let testerAds = false;
export function setTesterAds(on: boolean) {
  if (on === testerAds) return;
  testerAds = on;
  ready = null; // a preloaded ad of the other kind
  loading = false;
}
const testMode = () => BASE_TEST || testerAds;
const rewardedId = () => (testMode() ? TestIds.REWARDED : "ca-app-pub-7603542481057850/5128103823");
const interstitialId = () => (testMode() ? TestIds.INTERSTITIAL : "ca-app-pub-7603542481057850/2178506859");
const REQUEST = { requestNonPersonalizedAdsOnly: true };

let started: Promise<unknown> | null = null;
function init() {
  // EU/UK: Google's consent form (configured in AdMob → Privacy & messaging)
  // is shown once before the first ad; elsewhere this resolves immediately.
  if (!started) started = AdsConsent.gatherConsent().catch(() => null).then(() => mobileAds().initialize()).catch(() => null);
  return started;
}

/** Show a rewarded video. Resolves true if the user earned the reward. */
export async function showRewarded(): Promise<boolean> {
  try {
    await init();
    const ad = RewardedAd.createForAdRequest(rewardedId(), REQUEST);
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

// ── interstitial after performances / finished levels ──────────────────────
// Timing rules (the old version silently skipped an ad that was still loading
// and burned the cooldown when show() failed mid-navigation):
//  · the ad is shown a moment AFTER the screen change, never during it;
//  · if it is still loading, wait for it a few seconds instead of skipping;
//  · the 2-minute cooldown starts only once an ad really opened;
//  · a preloaded ad older than 50 min is thrown away (they expire at 1 h).
const COOLDOWN_MS = 2 * 60 * 1000;
const STALE_MS = 50 * 60 * 1000;
let lastShownAt = 0;
let ready: { ad: InterstitialAd; at: number; test: boolean } | null = null;
let loading = false;
let showing = false;
const waiters = new Set<() => void>();
const wake = () => { waiters.forEach((w) => w()); waiters.clear(); };

/** Load the next interstitial in the background so it shows instantly. */
export function preloadInterstitial() {
  if (ready && (Date.now() - ready.at > STALE_MS || ready.test !== testMode())) ready = null;
  if (ready || loading) return;
  loading = true;
  const test = testMode();
  init().then(() => {
    try {
      const ad = InterstitialAd.createForAdRequest(interstitialId(), REQUEST);
      const offLoad = ad.addAdEventListener(AdEventType.LOADED, () => {
        loading = false; offLoad(); offErr();
        if (test === testMode()) ready = { ad, at: Date.now(), test };
        wake();
      });
      const offErr = ad.addAdEventListener(AdEventType.ERROR, () => { loading = false; offLoad(); offErr(); wake(); });
      ad.load();
    } catch {
      loading = false;
      wake();
    }
  });
}

function waitForAd(ms: number): Promise<void> {
  if (ready || !loading) return Promise.resolve();
  return new Promise((resolve) => {
    const t = setTimeout(() => { waiters.delete(done); resolve(); }, ms);
    const done = () => { clearTimeout(t); resolve(); };
    waiters.add(done);
  });
}

/** Called after a finished performance or level (free plan only). */
export function maybeShowInterstitial() {
  if (showing || Date.now() - lastShownAt < COOLDOWN_MS) { preloadInterstitial(); return; }
  showing = true;
  preloadInterstitial();
  // let the navigation that follows a finished level settle first
  setTimeout(async () => {
    await waitForAd(4000);
    if (ready && Date.now() - ready.at > STALE_MS) ready = null;
    const r = ready;
    if (!r) { showing = false; preloadInterstitial(); return; }
    ready = null;
    const offs: (() => void)[] = [];
    const end = () => { offs.forEach((o) => o()); showing = false; preloadInterstitial(); };
    offs.push(r.ad.addAdEventListener(AdEventType.OPENED, () => { lastShownAt = Date.now(); }));
    offs.push(r.ad.addAdEventListener(AdEventType.CLOSED, end));
    offs.push(r.ad.addAdEventListener(AdEventType.ERROR, end));
    r.ad.show().catch(end);
  }, 900);
}
