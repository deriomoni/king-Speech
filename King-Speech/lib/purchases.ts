// In-app purchases via RevenueCat (react-native-purchases).
//
// App Store Connect products (create them with exactly these IDs):
//   consumables  com.kingspeech.app.coins100 / coins300 / coins700 / coins1500
//   auto-renew   com.kingspeech.app.royal.monthly / royal.yearly
//                com.kingspeech.app.emperor.monthly / emperor.yearly  (not on sale at launch — EMPEROR_ON in app/subscription.tsx)
//                (one subscription group; Emperor ranked above Royal)
// RevenueCat entitlements:
//   «royal»    ← all four subscriptions (Emperor includes Royal)
//   «emperor»  ← the two Emperor subscriptions
//
// The public iOS SDK key (appl_…) comes from EXPO_PUBLIC_REVENUECAT_IOS_KEY
// (eas.json build env). Without it — web, Expo Go without a key — purchases
// report «unavailable» and the app keeps working on the free plan.
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Purchases, {
  LOG_LEVEL,
  PRODUCT_CATEGORY,
  PURCHASES_ERROR_CODE,
  type CustomerInfo,
  type PurchasesStoreProduct,
} from "react-native-purchases";
import { setPlan, type Plan } from "@/lib/subscription";
import { setTesterAds } from "@/lib/ads";

const P = "com.kingspeech.app";

export const COIN_PRODUCTS: Record<string, number> = {
  [`${P}.coins100`]: 100,
  [`${P}.coins300`]: 300,
  [`${P}.coins700`]: 700,
  [`${P}.coins1500`]: 1500,
};

export const SUB_PRODUCTS = {
  royal: { month: `${P}.royal.monthly`, year: `${P}.royal.yearly` },
  emperor: { month: `${P}.emperor.monthly`, year: `${P}.emperor.yearly` },
} as const;

const ENT_ROYAL = "royal";
const ENT_EMPEROR = "emperor";

const IOS_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? "";
const ANDROID_KEY = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? "";
const API_KEY = Platform.OS === "ios" ? IOS_KEY : Platform.OS === "android" ? ANDROID_KEY : "";

// Coin purchases already credited, by store transaction id. Lets us credit a
// purchase exactly once even if the app dies between payment and crediting.
const GRANTED_KEY = "@kingspeech_iap_coins_granted_v1";

let configured = false;
let coinSink: ((amount: number) => void) | null = null;

export function purchasesAvailable(): boolean {
  return configured;
}

// TestFlight testers: a sandbox subscription can be switched off in Settings
// to see the app as a free player (ads, limits). Real App Store purchases are
// never sandbox, so paying users can't reach this.
const TESTER_FREE_KEY = "@kingspeech_tester_free_v1";
let lastInfo: CustomerInfo | null = null;
let testerFree = false;
let testerLoaded: Promise<void> | null = null;
const sandboxListeners = new Set<(on: boolean) => void>();

function loadTesterFree() {
  if (!testerLoaded) testerLoaded = AsyncStorage.getItem(TESTER_FREE_KEY).then((v) => { testerFree = v === "1"; }).catch(() => {});
  return testerLoaded;
}

function sandboxSub(info: CustomerInfo | null): boolean {
  return !!info && Object.values(info.entitlements.active).some((e) => e.isSandbox);
}

/** True when the active subscription is a TestFlight / sandbox one. */
export function hasSandboxSubscription(): boolean {
  return sandboxSub(lastInfo);
}

export function onSandboxSubscription(cb: (on: boolean) => void): () => void {
  sandboxListeners.add(cb);
  return () => sandboxListeners.delete(cb);
}

export async function getTesterFree(): Promise<boolean> {
  await loadTesterFree();
  return testerFree;
}

/** Tester switch: play as a free user while a sandbox subscription is active. */
export async function setTesterFree(on: boolean): Promise<void> {
  testerFree = on;
  await AsyncStorage.setItem(TESTER_FREE_KEY, on ? "1" : "0").catch(() => {});
  if (lastInfo) await setPlan(planFrom(lastInfo));
}

function planFrom(info: CustomerInfo): Plan {
  const active = info.entitlements.active;
  setTesterAds(sandboxSub(info));
  if (testerFree && sandboxSub(info)) return "free";
  if (active[ENT_EMPEROR]) return "emperor";
  if (active[ENT_ROYAL]) return "royal";
  return "free";
}

async function applyCustomerInfo(info: CustomerInfo): Promise<Plan> {
  await loadTesterFree();
  lastInfo = info;
  sandboxListeners.forEach((l) => l(sandboxSub(info)));
  const plan = planFrom(info);
  await setPlan(plan);
  await creditCoins(info);
  return plan;
}

async function creditCoins(info: CustomerInfo): Promise<void> {
  if (!coinSink) return;
  let granted: string[] = [];
  try {
    granted = JSON.parse((await AsyncStorage.getItem(GRANTED_KEY)) ?? "[]");
  } catch {}
  const seen = new Set(granted);
  let total = 0;
  for (const t of info.nonSubscriptionTransactions) {
    const coins = COIN_PRODUCTS[t.productIdentifier];
    if (!coins || seen.has(t.transactionIdentifier)) continue;
    seen.add(t.transactionIdentifier);
    total += coins;
  }
  if (total > 0) {
    await AsyncStorage.setItem(GRANTED_KEY, JSON.stringify([...seen])).catch(() => {});
    coinSink(total);
  }
}

/** Called once from the root layout (inside GameProvider). */
export function initPurchases(addCoins: (amount: number) => void): void {
  coinSink = addCoins;
  if (configured || !API_KEY) return;
  try {
    if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.WARN).catch(() => {});
    Purchases.configure({ apiKey: API_KEY });
    configured = true;
    Purchases.addCustomerInfoUpdateListener((info) => {
      applyCustomerInfo(info).catch(() => {});
    });
    Purchases.getCustomerInfo()
      .then(applyCustomerInfo)
      .catch(() => {});
  } catch (e) {
    console.warn("[purchases] configure failed:", e);
  }
}

/** Store products by id (localized prices). Empty map if the store is unavailable. */
export async function loadProducts(ids: string[], kind: "coins" | "subs"): Promise<Record<string, PurchasesStoreProduct>> {
  if (!configured) return {};
  try {
    const list = await Purchases.getProducts(
      ids,
      kind === "coins" ? PRODUCT_CATEGORY.NON_SUBSCRIPTION : PRODUCT_CATEGORY.SUBSCRIPTION,
    );
    return Object.fromEntries(list.map((p) => [p.identifier, p]));
  } catch (e) {
    console.warn("[purchases] getProducts failed:", e);
    return {};
  }
}

export type BuyResult =
  | { ok: true; plan: Plan }
  | { ok: false; reason: "cancelled" | "unavailable" | "pending" | "error"; message?: string };

function failure(e: any): BuyResult {
  const code = e?.code;
  if (e?.userCancelled || code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return { ok: false, reason: "cancelled" };
  if (code === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) return { ok: false, reason: "pending" };
  return { ok: false, reason: "error", message: e?.message };
}

/** Buy a product (coins are credited via the customer-info reconciliation). */
export async function buy(product: PurchasesStoreProduct | undefined): Promise<BuyResult> {
  if (!configured || !product) return { ok: false, reason: "unavailable" };
  try {
    const { customerInfo } = await Purchases.purchaseStoreProduct(product);
    return { ok: true, plan: await applyCustomerInfo(customerInfo) };
  } catch (e) {
    return failure(e);
  }
}

export async function restore(): Promise<BuyResult> {
  if (!configured) return { ok: false, reason: "unavailable" };
  try {
    return { ok: true, plan: await applyCustomerInfo(await Purchases.restorePurchases()) };
  } catch (e) {
    return failure(e);
  }
}

/** Apple's own offer-code sheet (iOS only). Returns false where unsupported. */
export async function redeemCode(): Promise<boolean> {
  if (!configured || Platform.OS !== "ios") return false;
  try {
    await Purchases.presentCodeRedemptionSheet();
    return true;
  } catch {
    return false;
  }
}
