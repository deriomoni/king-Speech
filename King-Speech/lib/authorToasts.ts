// «Авторский тост» (Тосты → Авторский тост): the toasts Oscar wrote for the
// player, kept on the device as the player's own library, plus the free-plan
// limit — 7 written toasts (each new text, rewrite or other version counts),
// then one more for every two rewarded ads; Royal and Emperor are unlimited.
import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetch as expoFetch } from "expo/fetch";
import { getApiUrl } from "@/lib/query-client";
import { useRoyalAccess } from "@/lib/subscription";
import type { Lang } from "@/context/LangContext";

export type ToastMood = "playful" | "warm" | "solemn" | "reserved" | "touching" | "inspiring";
/** one person · two or three people (names can be given) · many, a general toast */
export type ToastAudience = "one" | "two" | "many";

export type AuthorToastParams = {
  occasion: string;
  audience: ToastAudience;
  names: string[];
  minutes: number;
  mood: ToastMood;
  /** the player's own story / context to weave in, or their own draft for Oscar to polish */
  story?: string;
};

export type AuthorToast = AuthorToastParams & {
  id: string;
  lang: Lang;
  title: string;
  text: string;
  createdAt: number;
  updatedAt: number;
};

const LIB_KEY = "@kingspeech_author_toasts_v1";
const USED_KEY = "@kingspeech_author_toasts_used_v1";
const ADS_KEY = "@kingspeech_author_toasts_ads_v1";
export const FREE_AUTHOR_TOASTS = 7;
/** rewarded ads that earn one more toast */
export const ADS_PER_TOAST = 2;

// ── library ─────────────────────────────────────────────────────────────────
export async function loadAuthorToasts(): Promise<AuthorToast[]> {
  try {
    const raw = await AsyncStorage.getItem(LIB_KEY);
    const list = raw ? (JSON.parse(raw) as AuthorToast[]) : [];
    return Array.isArray(list) ? list.sort((a, b) => b.updatedAt - a.updatedAt) : [];
  } catch {
    return [];
  }
}

export async function getAuthorToast(id: string): Promise<AuthorToast | null> {
  return (await loadAuthorToasts()).find((t) => t.id === id) ?? null;
}

export async function saveAuthorToast(t: AuthorToast): Promise<void> {
  const list = (await loadAuthorToasts()).filter((x) => x.id !== t.id);
  list.unshift({ ...t, updatedAt: Date.now() });
  try {
    await AsyncStorage.setItem(LIB_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {}
}

export async function deleteAuthorToast(id: string): Promise<void> {
  const list = (await loadAuthorToasts()).filter((x) => x.id !== id);
  try {
    await AsyncStorage.setItem(LIB_KEY, JSON.stringify(list));
  } catch {}
}

export const newToastId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// ── free-plan limit ─────────────────────────────────────────────────────────
const listeners = new Set<(n: number) => void>();

async function usedCount(): Promise<number> {
  try {
    return Math.max(0, parseInt((await AsyncStorage.getItem(USED_KEY)) ?? "0", 10) || 0);
  } catch {
    return 0;
  }
}

/** Count one written toast (only for the free plan). */
export async function consumeAuthorToast(): Promise<void> {
  const n = (await usedCount()) + 1;
  try {
    await AsyncStorage.setItem(USED_KEY, String(n));
  } catch {}
  listeners.forEach((l) => l(n));
}

/** Ads watched towards the next bonus toast (0..ADS_PER_TOAST-1). */
export async function adsTowardsToast(): Promise<number> {
  try {
    return Math.max(0, parseInt((await AsyncStorage.getItem(ADS_KEY)) ?? "0", 10) || 0);
  } catch {
    return 0;
  }
}

/**
 * Count one watched ad. Every ADS_PER_TOAST ads give one toast back (the
 * used counter goes down by one). Returns true when this ad earned the toast.
 * A half-way count is kept, so an ad that fails to load never wastes the
 * one already watched.
 */
export async function addAdTowardsToast(): Promise<boolean> {
  const n = (await adsTowardsToast()) + 1;
  if (n < ADS_PER_TOAST) {
    try {
      await AsyncStorage.setItem(ADS_KEY, String(n));
    } catch {}
    return false;
  }
  const used = Math.max(0, (await usedCount()) - 1);
  try {
    await AsyncStorage.multiSet([
      [ADS_KEY, "0"],
      [USED_KEY, String(used)],
    ]);
  } catch {}
  listeners.forEach((l) => l(used));
  return true;
}

export function useAuthorToastQuota(): { loaded: boolean; unlimited: boolean; left: number; canWrite: boolean } {
  const { hasRoyal, loaded: planLoaded } = useRoyalAccess();
  const [used, setUsed] = useState<number | null>(null);
  const refresh = useCallback(() => {
    usedCount().then(setUsed);
  }, []);
  useEffect(() => {
    refresh();
    listeners.add(setUsed);
    return () => {
      listeners.delete(setUsed);
    };
  }, [refresh]);
  const left = Math.max(0, FREE_AUTHOR_TOASTS - (used ?? 0));
  return { loaded: planLoaded && used !== null, unlimited: hasRoyal, left, canWrite: hasRoyal || left > 0 };
}

// ── the writer (server/toastWriter.ts) ──────────────────────────────────────
export async function requestToast(
  p: AuthorToastParams & {
    lang: Lang;
    age: number | null;
    gender: string;
    previous?: string;
    request?: string;
  },
  timeoutMs = 90000,
): Promise<{ title: string; text: string }> {
  const url = new URL("/api/toast/write", getApiUrl()).toString();
  const call = (async () => {
    const res = await expoFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    });
    if (!res.ok) throw new Error(`toast ${res.status}`);
    const j = await res.json();
    if (typeof j?.text !== "string" || !j.text.trim()) throw new Error("toast: empty");
    return { title: String(j.title ?? p.occasion), text: j.text as string };
  })();
  return Promise.race([
    call,
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error("toast: timeout")), timeoutMs)),
  ]);
}
