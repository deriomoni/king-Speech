/**
 * Rewarded video («Бесплатные монеты» on the coins screen) has no ad SDK yet.
 * Keep false for App Store builds: a button that does nothing gets rejected in
 * review (guideline 2.1). Store purchases themselves live in lib/purchases.ts.
 */
export const ADS_ENABLED = false;
