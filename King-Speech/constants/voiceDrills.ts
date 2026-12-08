/**
 * Warm-up voice & diction drills (owner's task list, Dec 2026).
 *
 * VOICE_DRILLS — run in «циклы»: each cycle is a 3-second cue, the next one
 * replaces it; every drill lasts ≥ 25 s (9 cycles = 27 s). Curve drills draw a
 * line the voice follows: the ball travels it while the player glides the
 * sound up and down (зевок: «А» down into the crater on «Х» and back up).
 *
 * SYLLABLE_SETS — syllables lit one by one on a 90 BPM beat.
 *
 * RU uses «ты», KK uses «сіз».
 */
import type { LText } from "@/constants/speechTips";

export const CYCLE_MS = 3000;

export type CurveShape = "crater" | "hill" | "slide";

export interface VoiceDrill {
  key: string;
  title: LText;
  /** One cue per 3-second cycle. */
  cycles: LText[];
  /** Curve drills: the cycles (0-based, inclusive) during which the ball runs, two cycles per pass. */
  curve?: { shape: CurveShape; letters: [string, string, string]; fromCycle: number; passes: number };
}

const passCue = (n: number): LText => ({
  ru: `Веди голос по линии · ${n}/3`,
  en: `Follow the line with your voice · ${n}/3`,
  kk: `Дауысты сызық бойымен жүргізіңіз · ${n}/3`,
});
const passCycles = (): LText[] => [1, 1, 2, 2, 3, 3].map(passCue);

export const HUM: VoiceDrill = {
  key: "hum",
  title: { ru: "Мычок", en: "The hum", kk: "Ыңылдау" },
  cycles: [
    { ru: "Положи ладонь на грудь и мычи «ммм» из груди", en: "Put your palm on your chest and hum \"mmm\" from the chest", kk: "Алақаныңызды кеудеңізге қойып, «ммм» деп кеудеден ыңылдаңыз" },
    { ru: "Не из носа и не из подбородка — из груди", en: "Not from the nose or the chin — from the chest", kk: "Мұрыннан да, иектен де емес — кеудеден" },
    { ru: "Ладонью чувствуешь вибрацию", en: "Feel the vibration under your palm", kk: "Алақаныңызбен дірілді сезініңіз" },
    { ru: "Звук из гортани опускается вниз", en: "The sound sinks down from the throat", kk: "Дыбыс көмейден төмен түседі" },
    { ru: "Немного наклони голову вперёд", en: "Tilt your head slightly forward", kk: "Басыңызды сәл алға еңкейтіңіз" },
    { ru: "Продолжай мычать", en: "Keep humming", kk: "Ыңылдауды жалғастырыңыз" },
    { ru: "Верни голову вверх", en: "Bring your head back up", kk: "Басыңызды жоғары көтеріңіз" },
    { ru: "Вдох — и снова «ммм» из груди", en: "Breathe in — and \"mmm\" from the chest again", kk: "Дем алып — қайтадан кеудеден «ммм»" },
    { ru: "Почувствуй вибрацию ещё раз", en: "Feel the vibration once more", kk: "Дірілді тағы бір рет сезініңіз" },
  ],
};

export const YAWN: VoiceDrill = {
  key: "yawn",
  title: { ru: "Зевок", en: "The yawn", kk: "Есінеу" },
  cycles: [
    { ru: "Зевни максимально объёмно и громко", en: "Yawn as wide and loud as you can", kk: "Барынша кең әрі қатты есінеңіз" },
    { ru: "Не выходит зевнуть? Тяни «А—Х—А», каждый звук протяжно", en: "Can't yawn? Stretch out \"A—H—A\", every sound long", kk: "Есінеу шықпай ма? «А—Х—А» деп әр дыбысты созыңыз" },
    ...passCycles(),
    { ru: "Голос бархатный, связки расслаблены", en: "Velvet voice, relaxed vocal cords", kk: "Дауыс жұмсақ, байламдар босаңсыған" },
  ],
  curve: { shape: "crater", letters: ["А", "Х", "А"], fromCycle: 2, passes: 3 },
};

export const SIREN: VoiceDrill = {
  key: "siren",
  title: { ru: "Сирена", en: "The siren", kk: "Сирена" },
  cycles: [
    { ru: "Губы трубочкой, тяни «у» низким голосом", en: "Lips in a tube, hum \"oo\" in a low voice", kk: "Ерінді түтік етіп, «у» дыбысын төмен дауыспен созыңыз" },
    { ru: "Плавно вверх до самой высокой ноты и обратно вниз", en: "Glide up to your highest note and back down", kk: "Ең жоғары нотаға дейін баяу көтеріліп, қайта түсіңіз" },
    ...passCycles(),
    { ru: "Горло свободно, без напряжения", en: "Throat free, no strain", kk: "Көмей еркін, кернеусіз" },
  ],
  curve: { shape: "hill", letters: ["У", "У", "У"], fromCycle: 2, passes: 3 },
};

export const SIGH: VoiceDrill = {
  key: "sigh",
  title: { ru: "Вздох облегчения", en: "The sigh of relief", kk: "Жеңілдеу күрсінісі" },
  cycles: [
    { ru: "Глубокий вдох носом", en: "A deep breath in through the nose", kk: "Мұрынмен терең дем алыңыз" },
    { ru: "На выдохе скользи голосом сверху вниз: «А-ах», как с облегчением", en: "On the exhale slide your voice from top to bottom: \"Ah-h\", with relief", kk: "Дем шығарғанда дауысты жоғарыдан төмен сырғытыңыз: «А-ах», жеңілдеп қалғандай" },
    ...passCycles(),
    { ru: "Плечи опущены, связки отдыхают", en: "Shoulders down, vocal cords at rest", kk: "Иық түсірулі, байламдар демалады" },
  ],
  curve: { shape: "slide", letters: ["А", "а", "х"], fromCycle: 2, passes: 3 },
};

/** Warm-up «Голос»: the hum every time + one curve drill, rotating by module. */
export function voiceDrillsForModule(moduleId: number): VoiceDrill[] {
  const curve = [YAWN, SIREN, SIGH][(Math.max(1, moduleId) - 1) % 3];
  return [HUM, curve];
}

// ── Syllables on the beat ──────────────────────────────────────────────────

export interface SyllableSet {
  key: string;
  title: LText;
  hint: LText;
  /** Rows of items; each item is lit for `beatsPerItem` beats. */
  rows: string[][];
  beatsPerItem: number;
}

export const KASHA_A: SyllableSet = {
  key: "kashaA",
  title: { ru: "Убираем кашу во рту", en: "Clearing the mush", kk: "Ауыздағы ботқаны кетіреміз" },
  hint: { ru: "Повторяй за словами на экране — каждое будет загораться", en: "Repeat after the screen — each item lights up in turn", kk: "Экрандағы сөздерді қайталаңыз — әрқайсысы кезекпен жанады" },
  rows: [["Рлу-лру", "Рло-лро", "Рла-лра"], ["Рлэ-лрэ", "Рли-лри", "Рлы-лры"]],
  beatsPerItem: 2, // normal tempo; «Ускорить» on screen speeds it up
};

export const KASHA_B: SyllableSet = {
  key: "kashaB",
  title: { ru: "Убираем кашу во рту", en: "Clearing the mush", kk: "Ауыздағы ботқаны кетіреміз" },
  hint: { ru: "Активно раскрывай рот на слогах", en: "Open your mouth wide on every syllable", kk: "Буындарда ауызды белсенді ашыңыз" },
  rows: [["У — И", "А — Э", "И — Ы"], ["Ру-ро", "Ра-рэ", "Ри-ры"], ["Рлу-рло", "Рла-рлэ", "Рли-рлы"]],
  beatsPerItem: 2, // normal tempo; «Ускорить» on screen speeds it up
};

export const ZONES_A: SyllableSet = {
  key: "zonesA",
  title: { ru: "Все зоны артикуляции", en: "Every articulation zone", kk: "Барлық артикуляция аймағы" },
  hint: { ru: "Прорабатывает все зоны артикуляции — лучше перед зеркалом", en: "Works every articulation zone — best in front of a mirror", kk: "Барлық артикуляция аймағын жаттықтырады — айна алдында жасаған жақсы" },
  rows: [["ГБДА", "ГБДО", "ГБДУ"], ["ГБДЭ", "ГБДИ", "ГБДЫ"]],
  beatsPerItem: 2, // normal tempo; «Ускорить» on screen speeds it up
};

export const ZONES_TPK: SyllableSet = {
  key: "zonesTpk",
  title: { ru: "ТПКА — ТПКО — ТПКУ", en: "TPKA — TPKO — TPKU", kk: "ТПКА — ТПКО — ТПКУ" },
  hint: { ru: "Губы, кончик и корень языка — каждый звук отдельно и чётко", en: "Lips, tongue tip and back — every sound crisp and separate", kk: "Ерін, тілдің ұшы мен түбі — әр дыбыс бөлек әрі анық" },
  rows: [["ТПКА", "ТПКО", "ТПКУ"], ["ТПКЭ", "ТПКИ", "ТПКЫ"]],
  beatsPerItem: 2,
};

export const ZONES_B: SyllableSet = {
  key: "zonesB",
  title: { ru: "ПРА — ТРА — КРА", en: "PRA — TRA — KRA", kk: "ПРА — ТРА — КРА" },
  hint: { ru: "Чётко, на каждый удар — один слог", en: "Crisp, one syllable per beat", kk: "Анық, әр соққыға — бір буын" },
  rows: [
    ["ПРА", "ТРА", "КРА"], ["ПРА", "ТРА", "КРА"],
    ["БРА", "ДРА", "ГРА"], ["БРА", "ДРА", "ГРА"],
    ["ПРО", "ТРО", "КРО"], ["ПРО", "ТРО", "КРО"],
  ],
  beatsPerItem: 2,
};

const LATIN: Record<string, string> = {
  А: "A", Б: "B", В: "V", Г: "G", Д: "D", Е: "E", И: "I", К: "K", Л: "L", О: "O", П: "P", Р: "R", Т: "T", У: "U", Ы: "Y", Э: "E",
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", и: "i", к: "k", л: "l", о: "o", п: "p", р: "r", т: "t", у: "u", ы: "y", э: "e",
};
/** EN players get the same syllables in Latin letters. */
export function syllableLabel(s: string, lang: "ru" | "en" | "kk"): string {
  return lang === "en" ? s.replace(/[А-Яа-я]/g, (c) => LATIN[c] ?? c) : s;
}

export const SYLLABLE_SETS: Record<string, SyllableSet> = {
  kashaA: KASHA_A,
  kashaB: KASHA_B,
  zonesA: ZONES_A,
  zonesB: ZONES_B,
  zonesTpk: ZONES_TPK,
};

/** A syllable task: the sets played back to back, looped until `seconds` pass. */
export interface SyllableTask {
  sets: SyllableSet[];
  seconds: number;
  /** from module 3: from the second pass on, the tempo is a little faster */
  speedUp?: boolean;
}

/** From module 3: the second and later passes go this much faster (once). */
export const SPEED_STEP = 0.1;
/** «Ускорить» button: tempo multiplier while it is on. */
export const BOOST_RATE = 1.25;

/** One syllable family per level, easy → hard, then round again. */
const SYLLABLE_ROTATION: SyllableSet[] = [KASHA_B, ZONES_A, ZONES_TPK, KASHA_A, ZONES_B];
/** Drill length grows module by module up to 3 minutes. */
const SYLLABLE_BASE_SEC = 40;
const SYLLABLE_STEP_SEC = 15;
const SYLLABLE_MAX_SEC = 180;

/**
 * Each level drills ONE syllable family (e.g. only ГБДА…ГБДЫ). From module 3
 * the second and later passes speed up; the drill gets longer every module
 * (40 s, 55 s, 70 s … capped at 3 minutes).
 */
export function syllableTaskForModule(moduleId: number): SyllableTask {
  const m = Math.max(1, moduleId);
  const set = SYLLABLE_ROTATION[(m - 1) % SYLLABLE_ROTATION.length];
  const seconds = Math.min(SYLLABLE_MAX_SEC, SYLLABLE_BASE_SEC + (m - 1) * SYLLABLE_STEP_SEC);
  return { sets: [set], seconds, speedUp: m >= 3 };
}
