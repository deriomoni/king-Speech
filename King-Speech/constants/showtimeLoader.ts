import { z } from "zod";
import showtimeRaw from "@/assets/content/king_speech_showtime_content.json";
import showtimeKk1 from "@/assets/content/kk/showtime_kk_1.json";
import showtimeKk2 from "@/assets/content/kk/showtime_kk_2.json";
import showtimeEn1 from "@/assets/content/en/showtime_en_1.json";
import showtimeEn2 from "@/assets/content/en/showtime_en_2.json";
import showtimeKid1 from "@/assets/content/audience/showtime_kid_1.json";
import showtimeKid2 from "@/assets/content/audience/showtime_kid_2.json";
import showtimeKidEn1 from "@/assets/content/audience/showtime_kid_en_1.json";
import showtimeKidEn2 from "@/assets/content/audience/showtime_kid_en_2.json";
import showtimeKidKk1 from "@/assets/content/audience/showtime_kid_kk_1.json";
import showtimeKidKk2 from "@/assets/content/audience/showtime_kid_kk_2.json";
import type { Lang } from "@/context/LangContext";
import { isKid } from "@/lib/audience";
import { gx } from "@/lib/gender";

/**
 * Loader for Show Time speech content (variant B).
 *
 * Content lives in `assets/content/king_speech_showtime_content.json`
 * (one entry per module, 1..67), generated from the author's docx
 * "King_Speech_ShowTime_все_модули.docx". To change a Show Time speech or a
 * module name, edit ONLY the JSON.
 *
 * The JSON carries the speech text + the canonical module name (`title`).
 * The visual theme (gradients, colors, stage interior, timer) stays in
 * `SPEECH_THEMES` inside `app/showtime-stage.tsx`; this content is merged
 * over it for every language (Kazakh and English versions live in
 * assets/content/kk and assets/content/en).
 */

const PartSchema = z.object({
  title: z.string(),
  lines: z.array(z.string()).min(1),
});

const ShowtimeModuleSchema = z.object({
  module: z.number().int().positive(),
  rank: z.number().int().min(1).max(5),
  title: z.string(), // canonical module name, e.g. "Первый шаг"
  parts: z.array(PartSchema).min(1),
});

export type ShowtimePart = z.infer<typeof PartSchema>;
export type ShowtimeModule = z.infer<typeof ShowtimeModuleSchema>;

const parsed = z.array(ShowtimeModuleSchema).safeParse(showtimeRaw);
if (!parsed.success) {
  console.warn(
    "[showtimeLoader] invalid Show Time content JSON:",
    parsed.error.issues.slice(0, 3),
  );
}

const SHOWTIME: ShowtimeModule[] = parsed.success ? parsed.data : [];
const BY_MODULE = new Map<number, ShowtimeModule>(
  SHOWTIME.map((m) => [m.module, m]),
);

// Kazakh speeches (same structure, line-for-line). Missing/invalid modules
// fall back to the Russian text.
const parsedKk = z
  .array(ShowtimeModuleSchema)
  .safeParse([...(showtimeKk1 as unknown[]), ...(showtimeKk2 as unknown[])]);
if (!parsedKk.success) {
  console.warn("[showtimeLoader] invalid KK Show Time JSON:", parsedKk.error.issues.slice(0, 3));
}
const BY_MODULE_KK = new Map<number, ShowtimeModule>(
  (parsedKk.success ? parsedKk.data : []).map((m) => [m.module, m]),
);

// English speeches (same structure, translated from the Russian line-for-line).
const parsedEn = z
  .array(ShowtimeModuleSchema)
  .safeParse([...(showtimeEn1 as unknown[]), ...(showtimeEn2 as unknown[])]);
if (!parsedEn.success) {
  console.warn("[showtimeLoader] invalid EN Show Time JSON:", parsedEn.error.issues.slice(0, 3));
}
const BY_MODULE_EN = new Map<number, ShowtimeModule>(
  (parsedEn.success ? parsedEn.data : []).map((m) => [m.module, m]),
);

// Kids' speeches (players under 14): same modules and ranks, a child's world
// instead of the adult topics. Russian only for now — other languages fall
// back to their regular text.
const parsedKid = z
  .array(ShowtimeModuleSchema)
  .safeParse([...(showtimeKid1 as unknown[]), ...(showtimeKid2 as unknown[])]);
if (!parsedKid.success) {
  console.warn("[showtimeLoader] invalid kids Show Time JSON:", parsedKid.error.issues.slice(0, 3));
}
const BY_MODULE_KID = new Map<number, ShowtimeModule>(
  (parsedKid.success ? parsedKid.data : []).map((m) => [m.module, m]),
);

// Kids' speeches in English and Kazakh (line-for-line translations).
function kidMap(raw: unknown[], label: string): Map<number, ShowtimeModule> {
  const p = z.array(ShowtimeModuleSchema).safeParse(raw);
  if (!p.success) console.warn(`[showtimeLoader] invalid kids ${label} JSON:`, p.error.issues.slice(0, 3));
  return new Map((p.success ? p.data : []).map((m) => [m.module, m]));
}
const BY_MODULE_KID_EN = kidMap([...(showtimeKidEn1 as unknown[]), ...(showtimeKidEn2 as unknown[])], "EN");
const BY_MODULE_KID_KK = kidMap([...(showtimeKidKk1 as unknown[]), ...(showtimeKidKk2 as unknown[])], "KK");

/** "showtime" → 1, "showtime2" → 2, … "showtime67" → 67. */
export function getModuleFromShowtimeId(levelId: string): number {
  const m = /^showtime(\d*)$/.exec(levelId);
  if (!m) return 1;
  return m[1] ? parseInt(m[1], 10) : 1;
}

/** Show Time entry for a module (1..67), or null if missing/invalid. */
/** Russian speeches: the speaker's own words in the player's gender. */
function gendered(m: ShowtimeModule | null | undefined): ShowtimeModule | null {
  if (!m) return null;
  return { ...m, title: gx(m.title), parts: m.parts.map((p) => ({ title: gx(p.title), lines: p.lines.map((l) => gx(l)) })) };
}

export function getShowtimeModule(moduleId: number, lang: Lang = "ru"): ShowtimeModule | null {
  if (lang === "ru") return gendered(ruModule(moduleId));
  return rawModule(moduleId, lang);
}

function ruModule(moduleId: number): ShowtimeModule | null {
  if (isKid()) {
    const kid = BY_MODULE_KID.get(moduleId);
    if (kid) return kid;
  }
  return BY_MODULE.get(moduleId) ?? null;
}

function rawModule(moduleId: number, lang: Lang): ShowtimeModule | null {
  if (isKid()) {
    const kid = (lang === "kk" ? BY_MODULE_KID_KK : BY_MODULE_KID_EN).get(moduleId);
    if (kid) return kid;
  }
  if (lang === "kk") return BY_MODULE_KK.get(moduleId) ?? gendered(BY_MODULE.get(moduleId));
  if (lang === "en") return BY_MODULE_EN.get(moduleId) ?? null;
  return gendered(BY_MODULE.get(moduleId));
}

/** Canonical module display name ("Первый шаг", …), or null if unknown. */
export function getModuleName(moduleId: number, lang: Lang = "ru"): string | null {
  if (isKid()) {
    const kid = (lang === "kk" ? BY_MODULE_KID_KK : lang === "en" ? BY_MODULE_KID_EN : BY_MODULE_KID).get(moduleId);
    if (kid) return gx(kid.title);
  }
  if (lang === "kk") return BY_MODULE_KK.get(moduleId)?.title ?? BY_MODULE.get(moduleId)?.title ?? null;
  if (lang === "en") return BY_MODULE_EN.get(moduleId)?.title ?? null;
  return BY_MODULE.get(moduleId)?.title ?? null;
}
