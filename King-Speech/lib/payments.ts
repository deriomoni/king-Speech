/**
 * Rewarded video («Бесплатные монеты» on the coins screen). Shown on the
 * owner's request (Dec 2026); there is no ad SDK yet, so a tap explains that
 * the video isn't available instead of doing nothing. Wire the SDK (or set
 * this to false) before an App Store review — guideline 2.1.
 * Store purchases themselves live in lib/purchases.ts.
 */
export const ADS_ENABLED = true;
