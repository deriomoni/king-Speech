/**
 * Show Time hall sounds: the audience reacting to the speaker.
 *
 *   murmur  — a soft room murmur while the hall waits behind the curtain (loop)
 *   enter   — a short round of applause as the speaker walks out
 *   ovation — the applause after the speech
 *
 * Each category has several recordings; one is picked at random each time.
 * Loudness is baked into the files (applause ≈ −24 LUFS, murmur ≈ −34 LUFS),
 * and the volumes below keep both a little under the music stings. Obeys the
 * «Звуковые эффекты» switch; every failure degrades to silence.
 */
import { Platform } from "react-native";
import { isSfxMuted } from "@/lib/sfx";

export type HallSound = "murmur" | "enter" | "ovation";

const SOURCES: Record<HallSound, number[]> = {
  murmur: [
    require("@/assets/sounds/hall/murmur-1.m4a"),
    require("@/assets/sounds/hall/murmur-2.m4a"),
  ],
  enter: [
    require("@/assets/sounds/hall/enter-1.m4a"),
    require("@/assets/sounds/hall/enter-2.m4a"),
    require("@/assets/sounds/hall/enter-3.m4a"),
  ],
  ovation: [
    require("@/assets/sounds/hall/ovation-1.m4a"),
    require("@/assets/sounds/hall/ovation-2.m4a"),
  ],
};

const VOLUME: Record<HallSound, number> = { murmur: 0.35, enter: 0.6, ovation: 0.6 };
const LOOP: Record<HallSound, boolean> = { murmur: true, enter: false, ovation: false };

export type HallHandle = { stop: (fadeMs?: number) => void };
const NOOP: HallHandle = { stop: () => {} };

export async function playHall(name: HallSound): Promise<HallHandle> {
  if (isSfxMuted()) return NOOP;
  const list = SOURCES[name];
  const src = list[Math.floor(Math.random() * list.length)];
  const vol = VOLUME[name];

  if (Platform.OS === "web") {
    try {
      const { Asset } = require("expo-asset");
      const el = new (globalThis as any).Audio(Asset.fromModule(src).uri);
      el.volume = vol;
      el.loop = LOOP[name];
      el.play?.().catch(() => {});
      return {
        stop: (fadeMs = 400) => fade((v) => { try { el.volume = v; } catch {} }, vol, fadeMs, () => {
          try { el.pause(); el.src = ""; } catch {}
        }),
      };
    } catch {
      return NOOP;
    }
  }
  try {
    const { Audio } = require("@/lib/av");
    const { sound } = await Audio.Sound.createAsync(src, { volume: vol, shouldPlay: true, isLooping: LOOP[name] });
    if (!LOOP[name]) {
      sound.setOnPlaybackStatusUpdate?.((s: any) => { if (s?.didJustFinish) sound.unloadAsync().catch(() => {}); });
    }
    return {
      stop: (fadeMs = 400) => fade((v) => { sound.setVolumeAsync(v).catch(() => {}); }, vol, fadeMs, () => {
        sound.unloadAsync().catch(() => {});
      }),
    };
  } catch {
    return NOOP;
  }
}

function fade(set: (v: number) => void, from: number, ms: number, done: () => void) {
  const steps = Math.max(1, Math.round(ms / 60));
  let i = 0;
  const id = setInterval(() => {
    i++;
    set(from * Math.max(0, 1 - i / steps));
    if (i >= steps) { clearInterval(id); done(); }
  }, ms / steps);
}
