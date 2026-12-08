/**
 * Looping background beat for the warm-up syllable drills (90 BPM, see
 * scripts/gen-syllable-beat.mjs). Obeys the «Звуковые эффекты» switch; any
 * failure degrades to silence — the drill still runs on its own clock.
 */
import { Platform } from "react-native";
import { isSfxMuted } from "@/lib/sfx";

const SRC = require("@/assets/sounds/music/syllable-beat.wav");
export const BEAT_MS = 60000 / 90;
const VOLUME = 0.55;

export type BeatHandle = { stop: () => void; setRate: (rate: number) => void };

export async function startBeat(): Promise<BeatHandle | null> {
  if (isSfxMuted()) return null;
  if (Platform.OS === "web") {
    try {
      const { Asset } = require("expo-asset");
      const el = new (globalThis as any).Audio(Asset.fromModule(SRC).uri);
      el.loop = true;
      el.volume = VOLUME;
      el.play?.().catch(() => {});
      return {
        stop: () => { try { el.pause(); el.src = ""; } catch {} },
        setRate: (r) => { try { el.playbackRate = r; } catch {} },
      };
    } catch {
      return null;
    }
  }
  try {
    const { Audio } = require("@/lib/av");
    // Play even with the iPhone's silent switch on (and through the speaker,
    // not the earpiece a previous recording session may have left on).
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, allowsRecordingIOS: false }).catch(() => {});
    const { sound } = await Audio.Sound.createAsync(SRC, { volume: VOLUME, shouldPlay: true, isLooping: true });
    return {
      stop: () => { sound.unloadAsync().catch(() => {}); },
      setRate: (r) => { sound.setRateAsync?.(r, true)?.catch?.(() => {}); },
    };
  } catch {
    return null;
  }
}
