/**
 * Store purchases (coin packs, rewarded video) are not wired yet.
 * Keep this false for App Store builds: visible prices with no-op buttons get
 * rejected in review (guidelines 2.1 / 3.1.1). Flip to true once IAP works.
 */
export const PAYMENTS_ENABLED = false;
