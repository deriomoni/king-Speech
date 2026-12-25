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

export type HallOptions = {
  /** Start silent and swell to the normal level over this many ms. */
  fadeInMs?: number;
};

export async function playHall(name: HallSound, opts: HallOptions = {}): Promise<HallHandle> {
  if (isSfxMuted()) return NOOP;
  const list = SOURCES[name];
  const src = list[Math.floor(Math.random() * list.length)];
  const vol = VOLUME[name];
  const fadeInMs = opts.fadeInMs ?? 0;
  // Volume the sound currently sits at, so a stop() during the fade-in
  // fades out from where it is instead of jumping up first.
  let level = fadeInMs > 0 ? 0 : vol;
  let cancelFadeIn: () => void = () => {};

  if (Platform.OS === "web") {
    try {
      const { Asset } = require("expo-asset");
      const el = new (globalThis as any).Audio(Asset.fromModule(src).uri);
      const setVol = (v: number) => { level = v; try { el.volume = v; } catch {} };
      el.volume = level;
      el.loop = LOOP[name];
      el.play?.().catch(() => {});
      if (fadeInMs > 0) cancelFadeIn = fade(setVol, 0, vol, fadeInMs);
      return {
        stop: (fadeMs = 400) => {
          cancelFadeIn();
          fade(setVol, level, 0, fadeMs, () => {
            try { el.pause(); el.src = ""; } catch {}
          });
        },
      };
    } catch {
      return NOOP;
    }
  }
  try {
    const { Audio } = require("@/lib/av");
    const { sound } = await Audio.Sound.createAsync(src, { volume: level, shouldPlay: true, isLooping: LOOP[name] });
    const setVol = (v: number) => { level = v; sound.setVolumeAsync(v).catch(() => {}); };
    let unloaded = false;
    const unload = () => {
      if (unloaded) return;
      unloaded = true;
      sound.unloadAsync().catch(() => {});
    };
    if (!LOOP[name]) {
      sound.setOnPlaybackStatusUpdate?.((st: any) => { if (st?.didJustFinish) unload(); });
    }
    if (fadeInMs > 0) cancelFadeIn = fade(setVol, 0, vol, fadeInMs);
    return {
      stop: (fadeMs = 400) => {
        cancelFadeIn();
        fade(setVol, level, 0, fadeMs, unload);
      },
    };
  } catch {
    return NOOP;
  }
}

/**
 * Ramp the volume from `from` to `to` over `ms`. Equal-power curve (sine),
 * so a fade-out of one sound under a fade-in of another keeps the overall
 * loudness steady instead of dipping in the middle. Returns a cancel function.
 */
function fade(
  set: (v: number) => void,
  from: number,
  to: number,
  ms: number,
  done?: () => void,
): () => void {
  if (ms <= 0) {
    set(to);
    done?.();
    return () => {};
  }
  const STEP_MS = 40;
  const steps = Math.max(1, Math.round(ms / STEP_MS));
  let i = 0;
  const id = setInterval(() => {
    i++;
    const t = Math.min(1, i / steps);
    const k = to > from ? Math.sin((t * Math.PI) / 2) : 1 - Math.cos((t * Math.PI) / 2);
    set(from + (to - from) * k);
    if (i >= steps) {
      clearInterval(id);
      done?.();
    }
  }, ms / steps);
  return () => clearInterval(id);
}
