// Display labels for the age ranges (Settings → Age and its row value).
import { pickLang, type Lang } from "@/context/LangContext";
import { ageIdOf } from "@/lib/audience";

type L = { ru: string; en: string; kk: string };
export const AGE_LABEL: Record<string, L> = {
  under14: { ru: "до 14", en: "under 14", kk: "14-ке дейін" },
  "14-17": { ru: "14–17", en: "14–17", kk: "14–17" },
  "18-24": { ru: "18–24", en: "18–24", kk: "18–24" },
  "25-34": { ru: "25–34", en: "25–34", kk: "25–34" },
  "35-44": { ru: "35–44", en: "35–44", kk: "35–44" },
  "45-54": { ru: "45–54", en: "45–54", kk: "45–54" },
  "55-66": { ru: "55–66", en: "55–66", kk: "55–66" },
  "67plus": { ru: "67+", en: "67+", kk: "67+" },
};

/** Settings row value: the birthday if set (DD.MM.YYYY), else the range. */
export function ageSummary(user: { age?: string; birthday?: string } | null | undefined, lang: Lang): string {
  const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(user?.birthday ?? "");
  if (b) return `${b[3]}.${b[2]}.${b[1]}`;
  const id = ageIdOf(user);
  return id && AGE_LABEL[id] ? pickLang(lang, AGE_LABEL[id]) : "—";
}
