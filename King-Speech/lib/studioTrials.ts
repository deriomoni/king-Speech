// My Studio on the free plan: three trial runs on the stage, then the
// subscription. Royal and Emperor are unlimited. A run is counted when the
// performance actually starts (showtime-stage handleStart), not when the
// stage is merely opened.
import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRoyalAccess } from "@/lib/subscription";

export const FREE_STUDIO_RUNS = 3;
const KEY = "@kingspeech_studio_runs_v1";

const listeners = new Set<(n: number) => void>();

export async function studioRunsUsed(): Promise<number> {
  try {
    return Math.max(0, parseInt((await AsyncStorage.getItem(KEY)) ?? "0", 10) || 0);
  } catch {
    return 0;
  }
}

/** Count one My Studio performance (call for free-plan players only). */
export async function consumeStudioRun(): Promise<void> {
  const n = (await studioRunsUsed()) + 1;
  try {
    await AsyncStorage.setItem(KEY, String(n));
  } catch {}
  listeners.forEach((l) => l(n));
}

export function useStudioTrials(): { loaded: boolean; unlimited: boolean; left: number; canRun: boolean } {
  const { hasRoyal, loaded: planLoaded } = useRoyalAccess();
  const [used, setUsed] = useState<number | null>(null);
  const refresh = useCallback(() => {
    studioRunsUsed().then(setUsed);
  }, []);
  useEffect(() => {
    refresh();
    listeners.add(setUsed);
    return () => {
      listeners.delete(setUsed);
    };
  }, [refresh]);
  const left = Math.max(0, FREE_STUDIO_RUNS - (used ?? 0));
  return {
    loaded: planLoaded && used !== null,
    unlimited: hasRoyal,
    left,
    canRun: hasRoyal || left > 0,
  };
}
