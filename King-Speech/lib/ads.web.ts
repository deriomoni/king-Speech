/** Web has no AdMob: the rewarded flow is granted straight away, no interstitials. */
export async function showRewarded(): Promise<boolean> {
  return true;
}
export function preloadInterstitial() {}
export function maybeShowInterstitial() {}
export function setTesterAds(_on: boolean) {}
