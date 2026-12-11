import type { ImageSourcePropType } from "react-native";

// Catalogue of backgrounds for the profile plate (cover banner). The player
// doesn't upload a photo — they pick one of these. The artwork lives in Figma
// (page «Фоны таблички», file MSlyvSMGBE73ZTdKrhsmBL, frames «RECT Plate · …»)
// and is exported at 3× (1068×378) as a full rectangle — the plate has no
// avatar notch any more (Dec 2026); the old notch area is filled with pattern.
// `bg` is the colour around the notch — it is laid under the picture so the
// plate never shows a gap when the banner is wider than the artwork.

export type CoverPattern = {
  id: string;
  ru: string;
  en: string;
  kk?: string;
  bg: string;
  /** raster artwork (Figma export) … */
  image?: ImageSourcePropType;
  /** … or the vector logo-crown ornament in `ink` on `bg` (neutral plates) */
  crown?: { ink: string; opacity: number };
};

export const COVER_PATTERNS: CoverPattern[] = [
  // Neutral plates (Dec 2026): the logo crown tiled on a calm solid colour.
  { id: "crown-sand", ru: "Песочный", en: "Sand", kk: "Құмды", bg: "#E8DDCB", crown: { ink: "#8A7652", opacity: 0.22 } },
  { id: "crown-sage", ru: "Шалфей", en: "Sage", kk: "Шалфей", bg: "#C9D3C1", crown: { ink: "#55654F", opacity: 0.2 } },
  { id: "crown-graphite", ru: "Графит", en: "Graphite", kk: "Графит", bg: "#2B2D33", crown: { ink: "#D9C08A", opacity: 0.18 } },
  { id: "paper-cosmos", ru: "Волшебный сон", en: "Magic dream", kk: "Ғажайып түс", bg: "#B97A57", image: require("@/assets/profile-covers/paper-cosmos.png") },
  { id: "constellations", ru: "Созвездия", en: "Constellations", kk: "Шоқжұлдыздар", bg: "#24263A", image: require("@/assets/profile-covers/constellations.png") },
  { id: "crowns-rainbow", ru: "Короны", en: "Crowns", kk: "Тәждер", bg: "#FF639C", image: require("@/assets/profile-covers/crowns-rainbow.png") },
  { id: "crowns-gold", ru: "Золотые короны", en: "Gold crowns", kk: "Алтын тәждер", bg: "#5A34B8", image: require("@/assets/profile-covers/crowns-gold.png") },
  { id: "sparks", ru: "Искры", en: "Sparks", kk: "Ұшқындар", bg: "#8FD6C8", image: require("@/assets/profile-covers/sparks.png") },
  { id: "premiere", ru: "Премьера", en: "Premiere", kk: "Премьера", bg: "#7D4B27", image: require("@/assets/profile-covers/premiere.png") },
  { id: "deep", ru: "Глубина", en: "Deep sea", kk: "Тереңдік", bg: "#0C0C10", image: require("@/assets/profile-covers/deep.png") },
  { id: "horses", ru: "Лошадки", en: "Horses", kk: "Тайлар", bg: "#0F2148", image: require("@/assets/profile-covers/horses.png") },
  { id: "tulips", ru: "Тюльпаны", en: "Tulips", kk: "Қызғалдақтар", bg: "#F4EADB", image: require("@/assets/profile-covers/tulips.png") },
  { id: "meadow", ru: "Цветочный луг", en: "Meadow", kk: "Гүлді шалғын", bg: "#4FA04A", image: require("@/assets/profile-covers/meadow.png") },
  { id: "lucky", ru: "На удачу", en: "Lucky", kk: "Сәттілік", bg: "#55A661", image: require("@/assets/profile-covers/lucky.png") },
  { id: "clouds", ru: "Облака", en: "Clouds", kk: "Бұлттар", bg: "#8EC5EE", image: require("@/assets/profile-covers/clouds.png") },
  { id: "apples", ru: "Яблоки", en: "Apples", kk: "Алмалар", bg: "#4A3513", image: require("@/assets/profile-covers/apples.png") },
  { id: "terrazzo", ru: "Терраццо", en: "Terrazzo", kk: "Терраццо", bg: "#F4EEE3", image: require("@/assets/profile-covers/terrazzo.png") },
];

/** Aspect ratio of the exported artwork (= the plate at the design width). */
export const COVER_ART_RATIO = 356 / 126;

export const coverPatternById = (id: string | null | undefined) =>
  COVER_PATTERNS.find((p) => p.id === id) ?? null;
