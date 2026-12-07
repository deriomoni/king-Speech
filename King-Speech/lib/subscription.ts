// The player's subscription plan, cached in local storage. lib/purchases.ts
// writes it from the RevenueCat entitlements on launch / purchase / restore.
// Features gated on the Royal plan (e.g. publishing a My Studio speech) check
// `hasRoyal`.
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type Plan = "free" | "royal" | "emperor";
export const PLAN_KEY = "@kingspeech_plan_v1";

export async function getPlan(): Promise<Plan> {
  try {
    const v = await AsyncStorage.getItem(PLAN_KEY);
    return v === "royal" || v === "emperor" ? v : "free";
  } catch {
    return "free";
  }
}

const listeners = new Set<(p: Plan) => void>();

export async function setPlan(plan: Plan): Promise<void> {
  try {
    await AsyncStorage.setItem(PLAN_KEY, plan);
  } catch {}
  listeners.forEach((l) => l(plan));
}

/** Current plan, live-updated when a purchase / restore changes it (null while loading). */
export function usePlan(): Plan | null {
  const [plan, setP] = useState<Plan | null>(null);
  useEffect(() => {
    let alive = true;
    getPlan().then((p) => alive && setP(p));
    listeners.add(setP);
    return () => {
      alive = false;
      listeners.delete(setP);
    };
  }, []);
  return plan;
}

/**
 * Free plan: the Path is open up to this module (paywall «5 уровней пути»);
 * Royal / Emperor get the whole path (67 modules).
 */
export const FREE_PATH_MODULES = 5;

/** Emperor: coins are unlimited (spending never lowers the balance). */
export function coinsLabel(n: number): string {
  return Number.isFinite(n) ? String(n) : "∞";
}

/** Royal or higher (Emperor includes everything Royal has). */
export function useRoyalAccess(): { hasRoyal: boolean; loaded: boolean } {
  const plan = usePlan();
  return { hasRoyal: plan === "royal" || plan === "emperor", loaded: plan !== null };
}
