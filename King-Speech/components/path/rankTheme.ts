import type { ComponentProps } from "react";
import type Ionicons from "@expo/vector-icons/Ionicons";
import { pickLang, type Lang } from "@/context/LangContext";

export type RankPattern = "sketch" | "pop-art" | "tech-grid" | "art-deco" | "cosmos";
export type StepShape = "circle" | "hexagon" | "rect-glass" | "octagon" | "crystal";
export type IoniconName = ComponentProps<typeof Ionicons>["name"];

export interface RankTopic {
  ru: string;
  en: string;
  kk?: string;
}

export interface RankTheme {
  index: number;          // 1..5
  fromSection: number;
  toSection: number;
  nameKey: "rank1" | "rank2" | "rank3" | "rank4" | "rank5";
  // Visual identity
  fontFamily: string;
  fontFamilyTitle: string;
  bgColors: readonly [string, string, string];
  accent: string;
  accentDark: string;
  accentSoft: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  borderColor: string;
  cardBg: string;
  stepShape: StepShape;
  pattern: RankPattern;
  isDark: boolean;
  // Portal styling
  portalIcon: IoniconName;
  portalGradient: readonly [string, string];
  portalGlow: string;
  portalLabel: { ru: string; en: string; kk?: string };
  portalCaption: { ru: string; en: string; kk?: string };
  portalShape: "door" | "neon-arch" | "hologram" | "gold-gate" | "star-crown";
  // Content
  motivationalQuote: { ru: string; en: string; kk?: string };
  motivationalAuthor: { ru: string; en: string; kk?: string };
}

export const RANK_THEMES: RankTheme[] = [
  // 1 — Новичок: cream sketch aesthetic, handwritten font, dotted circles
  {
    index: 1,
    fromSection: 1,
    toSection: 14,
    nameKey: "rank1",
    fontFamily: "Geologica_400Regular",
    fontFamilyTitle: "Geologica_700Bold",
    bgColors: ["#FFF8EC", "#FBEFD7", "#F5E5C0"] as const,
    accent: "#E0A234",
    accentDark: "#A86E14",
    accentSoft: "#FFE7B0",
    textPrimary: "#3D2A0F",
    textSecondary: "#6E5230",
    textMuted: "#8B7350",
    borderColor: "#D9B97A",
    cardBg: "#FFFBF1",
    stepShape: "crystal",
    pattern: "sketch",
    isDark: false,
    portalIcon: "leaf-outline",
    portalGradient: ["#FFE082", "#E0A234"] as const,
    portalGlow: "#E0A234",
    portalLabel: { ru: "Дверь к Любителю", en: "Door to Amateur", kk: "Әуесқойға апаратын есік" },
    portalCaption: { ru: "Следующий ранг", en: "Next rank", kk: "Келесі дәреже" },
    portalShape: "door",
    motivationalQuote: {
      ru: "«Голос — это самый сильный инструмент, который есть у каждого человека.»",
      en: "«The voice is the most powerful instrument every person owns.»",
      kk: "«Дауыс — әр адамда бар ең құдіретті құрал.»",
    },
    motivationalAuthor: { ru: "Майя Энджелоу", en: "Maya Angelou", kk: "Майя Энджелоу" },
  },
  // 2 — Любитель: retro notebook, pop-art 80s, hexagons, Fredoka
  {
    index: 2,
    fromSection: 15,
    toSection: 28,
    nameKey: "rank2",
    fontFamily: "Geologica_500Medium",
    fontFamilyTitle: "Geologica_700Bold",
    bgColors: ["#FFF4E6", "#FFE4D6", "#FFD2C2"] as const,
    accent: "#FF5C8A",
    accentDark: "#C03868",
    accentSoft: "#FFD2DD",
    textPrimary: "#2A1B3D",
    textSecondary: "#5C3A6A",
    textMuted: "#7E5A88",
    borderColor: "#FF8AB0",
    cardBg: "#FFFCF6",
    stepShape: "crystal",
    pattern: "pop-art",
    isDark: false,
    portalIcon: "radio-outline",
    portalGradient: ["#FF6FB5", "#7C3AED"] as const,
    portalGlow: "#FF6FB5",
    portalLabel: { ru: "Сцена Уверенного", en: "Confident's Stage", kk: "Сенімділер сахнасы" },
    portalCaption: { ru: "Следующий ранг", en: "Next rank", kk: "Келесі дәреже" },
    portalShape: "neon-arch",
    motivationalQuote: {
      ru: "«Не бойся ошибиться. Бойся не сказать.»",
      en: "«Don't fear making a mistake. Fear staying silent.»",
      kk: "«Қателесуден қорықпа. Айтпай қалудан қорық.»",
    },
    motivationalAuthor: { ru: "Анджела Дакворт", en: "Angela Duckworth", kk: "Анджела Дакворт" },
  },
  // 3 — Уверенный: dark tech-minimalism, glassmorphism, neon, Space Mono
  {
    index: 3,
    fromSection: 29,
    toSection: 41,
    nameKey: "rank3",
    fontFamily: "Geologica_400Regular",
    fontFamilyTitle: "Geologica_700Bold",
    bgColors: ["#04060B", "#0A0F1C", "#070A14"] as const,
    accent: "#22D3EE",
    accentDark: "#0891B2",
    accentSoft: "rgba(34,211,238,0.18)",
    textPrimary: "#E8F6FF",
    textSecondary: "rgba(232,246,255,0.72)",
    textMuted: "rgba(232,246,255,0.45)",
    borderColor: "rgba(34,211,238,0.35)",
    cardBg: "rgba(255,255,255,0.04)",
    stepShape: "crystal",
    pattern: "tech-grid",
    isDark: true,
    portalIcon: "scan-outline",
    portalGradient: ["#22D3EE", "#7C3AED"] as const,
    portalGlow: "#22D3EE",
    portalLabel: { ru: "Голограмма Мастера", en: "Master Hologram", kk: "Шебер голограммасы" },
    portalCaption: { ru: "Следующий ранг", en: "Next rank", kk: "Келесі дәреже" },
    portalShape: "hologram",
    motivationalQuote: {
      ru: "«Слова — это, конечно, наркотик. Но самый сильный.»",
      en: "«Words are, of course, a drug — but the most powerful one.»",
      kk: "«Сөз — әрине, есірткі. Бірақ ең күштісі.»",
    },
    motivationalAuthor: { ru: "Редьярд Киплинг", en: "Rudyard Kipling", kk: "Редьярд Киплинг" },
  },
  // 4 — Мастер: dark emerald + gold, art deco, octagons, Playfair
  {
    index: 4,
    fromSection: 42,
    toSection: 54,
    nameKey: "rank4",
    fontFamily: "Geologica_400Regular",
    fontFamilyTitle: "Geologica_700Bold",
    bgColors: ["#06231C", "#0B3329", "#06231C"] as const,
    accent: "#D4A24C",
    accentDark: "#9C7A2C",
    accentSoft: "rgba(212,162,76,0.18)",
    textPrimary: "#F5E9CB",
    textSecondary: "rgba(245,233,203,0.72)",
    textMuted: "rgba(245,233,203,0.45)",
    borderColor: "rgba(212,162,76,0.4)",
    cardBg: "rgba(212,162,76,0.06)",
    stepShape: "crystal",
    pattern: "art-deco",
    isDark: true,
    portalIcon: "trophy-outline",
    portalGradient: ["#F1C672", "#9C7A2C"] as const,
    portalGlow: "#D4A24C",
    portalLabel: { ru: "Золотые врата Профи", en: "Pro's Golden Gate", kk: "Кәсіпқойдың алтын қақпасы" },
    portalCaption: { ru: "Следующий ранг", en: "Next rank", kk: "Келесі дәреже" },
    portalShape: "gold-gate",
    motivationalQuote: {
      ru: "«Гений говорит — и эпоха слушает.»",
      en: "«Genius speaks — and the era listens.»",
      kk: "«Данышпан сөйлейді — дәуір тыңдайды.»",
    },
    motivationalAuthor: { ru: "Уинстон Черчилль", en: "Winston Churchill", kk: "Уинстон Черчилль" },
  },
  // 5 — Профи: cosmos, stars, crystal buttons, Cormorant Garamond
  {
    index: 5,
    fromSection: 55,
    toSection: 67,
    nameKey: "rank5",
    fontFamily: "Geologica_400Regular",
    fontFamilyTitle: "Geologica_700Bold",
    bgColors: ["#040618", "#0A0E2E", "#04061A"] as const,
    accent: "#A78BFA",
    accentDark: "#6D28D9",
    accentSoft: "rgba(167,139,250,0.18)",
    textPrimary: "#F1ECFF",
    textSecondary: "rgba(241,236,255,0.72)",
    textMuted: "rgba(241,236,255,0.45)",
    borderColor: "rgba(167,139,250,0.4)",
    cardBg: "rgba(167,139,250,0.06)",
    stepShape: "crystal",
    pattern: "cosmos",
    isDark: true,
    portalIcon: "star-outline",
    portalGradient: ["#C4B5FD", "#6D28D9"] as const,
    portalGlow: "#A78BFA",
    portalLabel: { ru: "Звезда Легенды", en: "Star of Legend", kk: "Аңыз жұлдызы" },
    portalCaption: { ru: "Финал пути", en: "End of the path", kk: "Жолдың соңы" },
    portalShape: "star-crown",
    motivationalQuote: {
      ru: "«Тот, у кого есть голос, не имеет права молчать.»",
      en: "«Those who have a voice have no right to stay silent.»",
      kk: "«Дауысы бар адамның үнсіз қалуға қақысы жоқ.»",
    },
    motivationalAuthor: { ru: "Эли Визель", en: "Elie Wiesel", kk: "Эли Визель" },
  },
];

export function getRankTheme(rankIndex: number): RankTheme {
  return RANK_THEMES[Math.max(0, Math.min(4, rankIndex - 1))];
}

export function getRankForModule(moduleNum: number): RankTheme {
  for (const r of RANK_THEMES) {
    if (moduleNum >= r.fromSection && moduleNum <= r.toSection) return r;
  }
  return RANK_THEMES[0];
}

export function pickLocalized<T extends { ru: string; en: string; kk?: string }>(o: T, lang: Lang): string {
  return pickLang(lang, o);
}
