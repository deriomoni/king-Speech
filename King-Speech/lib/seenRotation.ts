// Picks items the player has seen longest ago (never-seen first, random among
// equals), remembering what was shown per pool in AsyncStorage. Used for the
// Show Time pre-stage tips and the interview hints so they differ every time.
import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "@kingspeech_seen_";
const cache: Record<string, Record<string, number>> = {};

export async function loadSeen(pool: string): Promise<Record<string, number>> {
  if (cache[pool]) return cache[pool];
  try {
    const raw = await AsyncStorage.getItem(PREFIX + pool);
    cache[pool] = raw ? JSON.parse(raw) ?? {} : {};
  } catch {
    cache[pool] = {};
  }
  return cache[pool];
}

export function markSeen(pool: string, ids: string[]) {
  const now = Date.now();
  const next = { ...(cache[pool] ?? {}) };
  ids.forEach((id, k) => (next[id] = now + k));
  cache[pool] = next;
  AsyncStorage.setItem(PREFIX + pool, JSON.stringify(next)).catch(() => {});
}

/** Synchronous pick from whatever history is already loaded. */
export function pickLeastSeen<T extends { id: string }>(pool: string, items: T[], n: number): T[] {
  const seen = cache[pool] ?? {};
  const shuffled = items
    .map((it) => ({ it, r: Math.random() }))
    .sort((a, b) => (seen[a.it.id] ?? 0) - (seen[b.it.id] ?? 0) || a.r - b.r);
  return shuffled.slice(0, n).map((x) => x.it);
}
