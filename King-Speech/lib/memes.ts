// Crown memes (owner's art, Dec 2026). assets/memes:
//   proud-crying.jpg    — after the rank door: «Безумно горжусь тобой»
//   avatar-default.jpg  — avatar until the player sets a photo
//   tuxedo.png          — over the «all topics need a subscription» lock
//   mustache.png, armchair-orator.jpg — a rare treat for a 10/10 level
//   scientist.png       — the deep «Oscar» analysis loader
//   thinking.png        — «nothing found» in the topic catalog
// Transparent PNGs had their white background cut (flood fill from the edges).
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ImageSourcePropType } from "react-native";

export const MEMES = {
  proudCrying: require("@/assets/memes/proud-crying.jpg") as ImageSourcePropType,
  avatarDefault: require("@/assets/memes/avatar-default.jpg") as ImageSourcePropType,
  tuxedo: require("@/assets/memes/tuxedo.png") as ImageSourcePropType,
  mustache: require("@/assets/memes/mustache.png") as ImageSourcePropType,
  armchairOrator: require("@/assets/memes/armchair-orator.jpg") as ImageSourcePropType,
  scientist: require("@/assets/memes/scientist.png") as ImageSourcePropType,
  thinking: require("@/assets/memes/thinking.png") as ImageSourcePropType,
};

/** width / height of each cut-out sticker, so it can be sized without layout jumps */
export const MEME_ASPECT = {
  tuxedo: 774 / 623,
  mustache: 598 / 624,
  scientist: 588 / 794,
  thinking: 574 / 623,
};

const PERFECT_KEY = "ks.memes.perfect.v1";
/** at most one 10/10 meme every few days — it should stay a surprise */
const PERFECT_GAP_MS = 3 * 24 * 60 * 60 * 1000;

export type PerfectMeme = "mustache" | "armchair";

/**
 * Called when a level ends with 10/10. Returns which meme to show, or null when
 * one was shown recently. The two take turns.
 */
export async function takePerfectMeme(): Promise<PerfectMeme | null> {
  try {
    const raw = await AsyncStorage.getItem(PERFECT_KEY);
    const prev = raw ? (JSON.parse(raw) as { at: number; last: PerfectMeme }) : null;
    if (prev && Date.now() - prev.at < PERFECT_GAP_MS) return null;
    const next: PerfectMeme = prev?.last === "armchair" ? "mustache" : "armchair";
    await AsyncStorage.setItem(PERFECT_KEY, JSON.stringify({ at: Date.now(), last: next }));
    return next;
  } catch {
    return null;
  }
}
