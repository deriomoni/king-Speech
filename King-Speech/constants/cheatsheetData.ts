import { Ionicons } from "@expo/vector-icons";
import type { OscarEmotion } from "@/components/OscarMascot";
import type { OscarPose } from "@/constants/oscarPoses";
import { pickLang, type Lang } from "@/context/LangContext";

/**
 * «Шпаргалка» (Cheat Sheet) — emergency pre-performance prep content.
 *
 * A fully OFFLINE, static feature: no AI, no scoring, no camera, no recording.
 * The design principle is "not a reference, but a guide": the user is stressed,
 * has little time and attention, so every route is a pre-built sequence that
 * leads them by the hand ("do it with me"), not a menu of 40 exercises.
 *
 * All copy is trilingual (ru primary, en + kk mirrors). Use `tx(loc, lang)`.
 * Tongue-twister `text`/`sound` stay Russian for kk (the drill is the Russian
 * twister itself; EN gets a transliteration).
 */

export type IconName = keyof typeof Ionicons.glyphMap;

export interface Loc {
  ru: string;
  en: string;
  kk: string;
}

export function tx(loc: Loc | undefined, lang: Lang | string): string {
  if (!loc) return "";
  return pickLang(lang as Lang, loc);
}

// ── Step kinds ──────────────────────────────────────────────────────────────

export type PhaseType = "inhale" | "hold" | "exhale";
export interface BreathPhase {
  type: PhaseType;
  sec: number;
  label: Loc;
  cue: Loc;
}

export interface BreathingStep {
  kind: "breathing";
  id: string;
  block: BlockKind;
  title: Loc;
  intro: Loc;
  pattern: BreathPhase[];
  cycles: number;
}

/** Guided physical action (first line, shaking, humming, trill, siren) — optional timer. */
export interface ActionStep {
  kind: "action";
  id: string;
  block: BlockKind;
  emoji: string;
  title: Loc;
  intro: Loc;
  moves: Loc[];
  seconds?: number;
  /** per-stage seconds (one per move); default = seconds split evenly */
  moveSecs?: number[];
}

/**
 * Mouth warm-up with the illustrated warm-up portraits (components/warmup/
 * IllustratedDrill): the drills play one after another, animated in rhythm.
 */
export interface ArticulationStep {
  kind: "articulation";
  id: string;
  block: BlockKind;
  title: Loc;
  intro: Loc;
  /** Keys of ILLUSTRATED_EXERCISES («chest», «tubeSide», «cork», «tongueCircle»). */
  drills: string[];
  /** Seconds per drill. */
  secs: number;
}

/** Syllables lit on a background beat (warm-up «Убираем кашу во рту»). */
export interface SyllablesStep {
  kind: "syllables";
  id: string;
  block: BlockKind;
  title: Loc;
  intro: Loc;
  /** Keys of SYLLABLE_SETS (constants/voiceDrills), easy → hard. */
  sets: string[];
}

/** Vocal chant / распевка — syllables highlighted in rhythm. */
export interface ChantStep {
  kind: "chant";
  id: string;
  block: BlockKind;
  title: Loc;
  intro: Loc;
  syllables: string[];
  tempoMs: number;
}

/** Tongue twister with a difficulty marker (1 easy → 4 hellish). */
export interface TwisterStep {
  kind: "twister";
  id: string;
  block: BlockKind;
  title: Loc;
  text: Loc;
  sound: Loc;
  difficulty: 1 | 2 | 3 | 4;
}

/** Short advice ("tip") or emergency micro-fix ("fix") card. */
/** Oscar on a tip card: a Rive emotion (animated) or a vector pose. */
export type TipMascot = { rive: OscarEmotion } | { pose: OscarPose };

export interface TipStep {
  kind: "tip";
  id: string;
  block: BlockKind;
  variant: "tip" | "fix";
  icon: IconName;
  title: Loc;
  text: Loc;
  mascot?: TipMascot;
}

/** Final anchor screen — posture + one mantra + "Я готов". */
export interface FinalStep {
  kind: "final";
  id: string;
  block: BlockKind;
  title: Loc;
  lines: Loc[];
  mantra: Loc;
}

/** One «Королевские манеры» situation question (rule picked at run time). */
export interface MannersStep {
  kind: "manners";
  id: string;
  block: BlockKind;
}

export type CheatStep =
  | SyllablesStep
  | MannersStep
  | BreathingStep
  | ActionStep
  | ArticulationStep
  | ChantStep
  | TwisterStep
  | TipStep
  | FinalStep;

export type BlockKind = "nerves" | "breath" | "voice" | "twister" | "fix" | "tip" | "final";

export interface BlockMeta {
  icon: IconName;
  title: Loc;
}

export const BLOCK_META: Record<BlockKind, BlockMeta> = {
  nerves: { icon: "heart-outline", title: { ru: "Нервы", en: "Nerves", kk: "Толқу" } },
  breath: { icon: "leaf-outline", title: { ru: "Дыхание", en: "Breathing", kk: "Тыныс" } },
  voice: { icon: "musical-notes-outline", title: { ru: "Голос и дикция", en: "Voice & diction", kk: "Дауыс және дикция" } },
  twister: { icon: "flash-outline", title: { ru: "Скороговорки", en: "Tongue twisters", kk: "Тіл бұрауыштар" } },
  fix: { icon: "medkit-outline", title: { ru: "Быстрые фиксы", en: "Quick fixes", kk: "Жедел көмек" } },
  tip: { icon: "bulb-outline", title: { ru: "Советы", en: "Tips", kk: "Кеңестер" } },
  final: { icon: "sparkles-outline", title: { ru: "Настрой", en: "Mindset", kk: "Көңіл күй" } },
};

// ── Exercise pool ───────────────────────────────────────────────────────────

const physiologicalSigh: BreathingStep = {
  kind: "breathing",
  id: "sigh",
  block: "nerves",
  title: { ru: "Дыхательная разминка", en: "Breathing warm-up", kk: "Тыныс жаттығуы" },
  intro: {
    ru: "Физиологический вздох сбивает тревогу быстрее всего. Дыши вместе с кругом.",
    en: "The physiological sigh calms nerves fastest. Breathe with the circle.",
    kk: "Физиологиялық күрсіну мазасыздықты бәрінен тез басады. Шеңбермен бірге дем алыңыз.",
  },
  cycles: 3,
  pattern: [
    { type: "inhale", sec: 3, label: { ru: "Вдох", en: "Inhale", kk: "Дем алу" }, cue: { ru: "Вдох через нос", en: "Inhale through the nose", kk: "Мұрынмен дем алыңыз" } },
    { type: "inhale", sec: 1, label: { ru: "Ещё чуть", en: "A bit more", kk: "Тағы аздап" }, cue: { ru: "Доберись носом", en: "Top up through the nose", kk: "Мұрынмен тағы аздап жұтыңыз" } },
    { type: "exhale", sec: 6, label: { ru: "Выдох", en: "Exhale", kk: "Дем шығару" }, cue: { ru: "Долгий выдох ртом", en: "Long exhale through the mouth", kk: "Аузыңызбен ұзақ дем шығарыңыз" } },
  ],
};

const diaphragmatic: BreathingStep = {
  kind: "breathing",
  id: "diaphragm",
  block: "breath",
  title: { ru: "Ровное дыхание", en: "Steady breathing", kk: "Бірқалыпты тыныс" },
  intro: {
    ru: "Дыши животом, а не плечами. Выдох длиннее вдоха — это успокаивает.",
    en: "Breathe with your belly, not your shoulders. A longer exhale calms you.",
    kk: "Иықпен емес, ішпен дем алыңыз. Дем шығару дем алудан ұзағырақ болсын — бұл тыныштандырады.",
  },
  cycles: 4,
  pattern: [
    { type: "inhale", sec: 4, label: { ru: "Вдох", en: "Inhale", kk: "Дем алу" }, cue: { ru: "Вдох носом, живот наружу", en: "Inhale, belly out", kk: "Мұрынмен дем алыңыз, іш алға шықсын" } },
    { type: "hold", sec: 2, label: { ru: "Задержка", en: "Hold", kk: "Кідіріс" }, cue: { ru: "Задержи дыхание", en: "Hold", kk: "Деміңізді ұстаңыз" } },
    { type: "exhale", sec: 6, label: { ru: "Выдох", en: "Exhale", kk: "Дем шығару" }, cue: { ru: "Медленный выдох ртом", en: "Slow exhale through the mouth", kk: "Аузыңызбен баяу дем шығарыңыз" } },
  ],
};

// First line: the opening seconds are the scariest part of a talk — saying the
// first sentence out loud beforehand takes the fear out of them.
const firstLine: ActionStep = {
  kind: "action",
  id: "first-line",
  block: "nerves",
  emoji: "🎤",
  title: { ru: "Первая фраза", en: "Your first line", kk: "Алғашқы сөйлем" },
  intro: {
    ru: "Начало — самый страшный момент выступления. Отрепетируй его вслух, и дальше пойдёт легче.",
    en: "The opening is the scariest moment of a talk. Rehearse it out loud and the rest gets easier.",
    kk: "Басталуы — сөйлеудің ең қорқынышты сәті. Оны дауыстап қайталаңыз, әрі қарай жеңілдейді.",
  },
  seconds: 26,
  moveSecs: [6, 10, 10],
  moves: [
    { ru: "Встань ровно, стопы на ширине плеч", en: "Stand tall, feet shoulder-width apart", kk: "Тік тұрыңыз, табан иық деңгейінде" },
    { ru: "Скажи вслух первую фразу — медленно", en: "Say your first sentence out loud — slowly", kk: "Алғашқы сөйлемді дауыстап айтыңыз — баяу" },
    { ru: "Ещё раз — громче, взгляд в одну точку", en: "Again — louder, eyes on one point", kk: "Тағы бір рет — қаттырақ, бір нүктеге қарап" },
  ],
};

const shaking: ActionStep = {
  kind: "action",
  id: "shaking",
  block: "nerves",
  emoji: "🙆",
  title: { ru: "Сбрось напряжение", en: "Drop the tension", kk: "Кернеуді түсіріңіз" },
  intro: {
    ru: "Стресс сидит в руках, плечах и челюсти. Расслабь их по очереди.",
    en: "Stress sits in your hands, shoulders and jaw. Release them one by one.",
    kk: "Күйзеліс қолда, иықта және иекте жиналады. Оларды кезекпен босатыңыз.",
  },
  seconds: 24,
  moveSecs: [10, 7, 7],
  moves: [
    { ru: "Тряси кистями, будто стряхиваешь воду", en: "Shake your hands as if flicking off water", kk: "Су сілкігендей қолдарыңызды сілкіңіз" },
    { ru: "Плечи к ушам — задержи — резко брось", en: "Shoulders to ears — hold — drop them", kk: "Иықты құлаққа дейін көтеріп — ұстап — тастаңыз" },
    { ru: "Челюсть вниз, рот приоткрыт, язык мягкий", en: "Jaw down, mouth slightly open, tongue loose", kk: "Иек төмен, ауыз сәл ашық, тіл жұмсақ" },
  ],
};

// Humming: lips closed, teeth apart — moves the voice forward into the mask,
// then opens it onto a vowel so the placement carries into speech.
const resonators: ActionStep = {
  kind: "action",
  id: "resonators",
  block: "voice",
  emoji: "🎵",
  title: { ru: "Мычание", en: "Humming", kk: "Ыңылдау" },
  intro: {
    ru: "Губы сомкнуты, зубы разжаты. Тяни «ммм» на удобной ноте, как будто соглашаешься.",
    en: "Lips closed, teeth apart. Hum 'mmm' on a comfortable note, like you're agreeing.",
    kk: "Ерін жабық, тіс ашық. Келіскендей, ыңғайлы нотада «ммм» деп созыңыз.",
  },
  seconds: 24,
  moveSecs: [8, 8, 8],
  moves: [
    { ru: "Тяни «ммм» — губы должны щекотать", en: "Hold 'mmm' — your lips should tickle", kk: "«ммм» деп созыңыз — ерін қытықталуы керек" },
    { ru: "Не обрывая звук: «ммм-ма-а-а»", en: "Without breaking: 'mmm-maaa'", kk: "Дыбысты үзбей: «ммм-ма-а-а»" },
    { ru: "Коротко и звонко: «мма — мме — ммо»", en: "Short and ringing: 'mma — mme — mmo'", kk: "Қысқа әрі жарқын: «мма — мме — ммо»" },
  ],
};

const lipTrill: ActionStep = {
  kind: "action",
  id: "lip-trill",
  block: "voice",
  emoji: "😛",
  title: { ru: "Губная трель «бррр»", en: "Lip trill 'brrr'", kk: "Ерін дірілі «бррр»" },
  intro: {
    ru: "Губы мягкие, дуешь ровно — они вибрируют. Не выходит — прижми пальцами щёки.",
    en: "Soft lips, steady air — they flutter. Can't get it? Press your cheeks with your fingers.",
    kk: "Ерін жұмсақ, ауаны бірқалыпты үрлеңіз — ол дірілдейді. Шықпаса, саусақпен бетіңізді басыңыз.",
  },
  seconds: 24,
  moveSecs: [8, 8, 8],
  moves: [
    { ru: "Ровное «бррр» на одной ноте", en: "A steady 'brrr' on one note", kk: "Бір нотада бірқалыпты «бррр»" },
    { ru: "Не прерывая — голосом вверх", en: "Without stopping — slide your voice up", kk: "Үзбей — дауысты жоғары көтеріңіз" },
    { ru: "И плавно вниз до самого низа", en: "Then glide all the way down", kk: "Сосын баяу ең төменге түсіріңіз" },
  ],
};

const sirena: ActionStep = {
  kind: "action",
  id: "sirena",
  block: "voice",
  emoji: "🚨",
  title: { ru: "Сирена", en: "Siren", kk: "Сирена" },
  intro: {
    ru: "Звук «у» на одном выдохе: от низкой ноты до высокой и обратно.",
    en: "An 'oo' on one breath: from a low note up to a high one and back.",
    kk: "Бір демде «у» дыбысы: төменгі нотадан жоғарыға және кері.",
  },
  seconds: 24,
  moveSecs: [8, 8, 8],
  moves: [
    { ru: "«У» на самой низкой удобной ноте", en: "'Oo' on your lowest comfortable note", kk: "Ең төменгі ыңғайлы нотада «у»" },
    { ru: "Плавно вверх до самой высокой", en: "Glide up to your highest", kk: "Біртіндеп ең жоғарғысына дейін" },
    { ru: "И обратно вниз — без скачков", en: "And back down — no jumps", kk: "Және кері төмен — секірмей" },
  ],
};

const articulation: ArticulationStep = {
  kind: "articulation",
  id: "articulation",
  block: "voice",
  title: { ru: "Разомни рот", en: "Warm up your mouth", kk: "Ауыз жаттығуы" },
  intro: { ru: "Повторяй движение на экране", en: "Repeat the move on screen", kk: "Экрандағы қимылды қайталаңыз" },
  drills: ["tubeSide", "tongueCircle"],
  secs: 14,
};

const articulationTongue: ArticulationStep = {
  kind: "articulation",
  id: "articulation-tongue",
  block: "voice",
  title: { ru: "Голос и дикция", en: "Voice and diction", kk: "Дауыс пен дикция" },
  intro: { ru: "Повторяй движение на экране", en: "Repeat the move on screen", kk: "Экрандағы қимылды қайталаңыз" },
  drills: ["chest", "cork"],
  secs: 14,
};

const chant: ChantStep = {
  kind: "chant",
  id: "chant-ma",
  block: "voice",
  title: { ru: "Распевка", en: "Vocal warm-up", kk: "Дауыс жаттығуы" },
  intro: { ru: "Тяни каждый слог, будто поёшь. Веди голос за подсветкой.", en: "Draw out each syllable like a song. Follow the highlight.", kk: "Әр буынды ән салғандай созып айтыңыз. Дауысыңызды белгіленген буынмен жүргізіңіз." },
  syllables: ["МА", "МЭ", "МИ", "МО", "МУ"],
  tempoMs: 620,
};

const chantBro: ChantStep = {
  kind: "chant",
  id: "chant-bro",
  block: "voice",
  title: { ru: "Распевка на «Б»", en: "Warm-up on 'B'", kk: "«Б» дыбысына дауыс жаттығуы" },
  intro: { ru: "Чётко смыкай губы на каждом слоге. Веди голос за подсветкой.", en: "Close your lips crisply on each syllable. Follow the highlight.", kk: "Әр буында еріндеріңізді анық жұмып айтыңыз. Дауысыңызды белгіленген буынмен жүргізіңіз." },
  syllables: ["БА", "БО", "БУ", "БЭ", "БЫ"],
  tempoMs: 600,
};

const kasha: SyllablesStep = {
  kind: "syllables",
  id: "kasha",
  block: "voice",
  title: { ru: "Убираем кашу во рту", en: "Clearing the mush", kk: "Ауыздағы ботқаны кетіреміз" },
  intro: {
    ru: "Повторяй за подсветкой под бит: от простых слогов к сложным. Активно раскрывай рот.",
    en: "Repeat after the highlight on the beat, from simple syllables to hard ones. Open your mouth wide.",
    kk: "Ырғақпен белгіленген буынды қайталаңыз: жеңілден қиынға. Ауызды белсенді ашыңыз.",
  },
  sets: ["kashaB", "kashaA"],
};

// Tongue twisters, grouped conceptually by target sound, with difficulty 1..4.
// Each language gets a native twister of matching difficulty (kk from the
// жаңылтпаш collection in assets/content/kk/tonguetwisters_kk.json, en classic
// English twisters) — not a translation or a transliteration of the ru one.
const twSasha: TwisterStep = {
  kind: "twister",
  id: "tw-sasha",
  block: "twister",
  title: { ru: "Шипящие", en: "Hissing sounds", kk: "Ысқырық дыбыстар" },
  sound: { ru: "Ш · С", en: "SH · S", kk: "Ш · С" },
  difficulty: 1,
  text: { ru: "Шла Саша по шоссе и сосала сушку.", en: "She sells seashells by the seashore.", kk: "Шеше, шеше, неше кесе сынды кеше?" },
};

const twTrava: TwisterStep = {
  kind: "twister",
  id: "tw-trava",
  block: "twister",
  title: { ru: "Звук «Р»", en: "The 'R' sound", kk: "«Р» дыбысы" },
  sound: { ru: "Р · В", en: "R · L", kk: "Р · Л" },
  difficulty: 2,
  text: { ru: "На дворе трава, на траве дрова.", en: "Red lorry, yellow lorry, red lorry, yellow lorry.", kk: "Тарпаң тайлар қай қорада? Тарпаң тайлар тар қорада." },
};

const twKopyt: TwisterStep = {
  kind: "twister",
  id: "tw-kopyt",
  block: "twister",
  title: { ru: "Взрывные «п/т/к»", en: "Plosives 'p/t/k'", kk: "«п/т/қ» жарылыс дыбыстары" },
  sound: { ru: "П · Т · К", en: "P · T · K", kk: "П · Т · Қ" },
  difficulty: 3,
  text: { ru: "От топота копыт пыль по полю летит.", en: "Peter Piper picked a peck of pickled peppers.", kk: "Қапыда ит қапты, қатты қапты, қапты қатты." },
};

const twKolpak: TwisterStep = {
  kind: "twister",
  id: "tw-kolpak",
  block: "twister",
  title: { ru: "Адская", en: "Hellish", kk: "Тозақ деңгейі" },
  sound: { ru: "К · Л · П", en: "P · K · D", kk: "Т · Б · Қ" },
  difficulty: 4,
  text: {
    ru: "Колпак под колпаком, а под колпаком колпак.",
    en: "Pad kid poured curd pulled cod.",
    kk: "Тоғыз ақ баспақ тана, тоғыз ақ баспақ тана ішінде жалғыз тарғыл тайпақбас баспақ қана.",
  },
};

const twGreki: TwisterStep = {
  kind: "twister",
  id: "tw-greki",
  block: "twister",
  title: { ru: "Грека и рак", en: "The big black bug", kk: "Қырық құлып" },
  sound: { ru: "Р · К", en: "B · G", kk: "Қ · Р" },
  difficulty: 2,
  text: {
    ru: "Ехал Грека через реку, видит Грека — в реке рак.",
    en: "A big black bug bit a big black bear.",
    kk: "Қырық құлып, қырық құрық. Құлып та қырық, құрық та қырық.",
  },
};

const twOsip: TwisterStep = {
  kind: "twister",
  id: "tw-osip",
  block: "twister",
  title: { ru: "Осип и Архип", en: "Six slim saplings", kk: "Сегіз семіз серке" },
  sound: { ru: "С · Х · П", en: "S · L", kk: "С · З" },
  difficulty: 2,
  text: {
    ru: "Осип охрип, а Архип осип.",
    en: "Six slim slick saplings.",
    kk: "Сегіз семіз серке, семіз сегіз ерке. Сегізі де егіз, семізі де сегіз.",
  },
};

const twKlara: TwisterStep = {
  kind: "twister",
  id: "tw-klara",
  block: "twister",
  title: { ru: "Карл и Клара", en: "Rory and Roger", kk: "Алты арқар" },
  sound: { ru: "Р · К · Л", en: "R · W", kk: "Р · Қ" },
  difficulty: 3,
  text: {
    ru: "Карл у Клары украл кораллы, а Клара у Карла украла кларнет.",
    en: "Rory the warrior and Roger the worrier were reared wrongly in a rural brewery.",
    kk: "Арқада алты арқар бар, қырқада қырық арқар бар. Қырық арқарда ақ арқар бар, алты арқарда марқа арқар бар.",
  },
};

const twByk: TwisterStep = {
  kind: "twister",
  id: "tw-byk",
  block: "twister",
  title: { ru: "Тупогубый бычок", en: "Betty Botter", kk: "Бес мысық" },
  sound: { ru: "Б · Г", en: "B · T", kk: "П · Б · С" },
  difficulty: 3,
  text: {
    ru: "Бык тупогуб, тупогубенький бычок, у быка бела губа была тупа.",
    en: "Betty Botter bought some butter, but she said the butter's bitter.",
    kk: "Пеш үстінде бес мысық — бес күзетші, бес пысық.",
  },
};

const twCherti: TwisterStep = {
  kind: "twister",
  id: "tw-cherti",
  block: "twister",
  title: { ru: "Чертёнок", en: "Which witch", kk: "Арша мен шырша" },
  sound: { ru: "Ч · Р", en: "W · CH", kk: "Ш · Р" },
  difficulty: 4,
  text: {
    ru: "Четыре чёрненьких чумазеньких чертёнка чертили чёрными чернилами чертёж.",
    en: "Which witch wished which wicked wish?",
    kk: "Аршабек арша деп шыршаны, Шыршабек шырша деп аршаны. Шатасты күлдіріп баршаны, шырша деп, арша деп шаршады.",
  },
};

// Tips (советы)
const tipExcitement: TipStep = {
  kind: "tip", id: "tip-excite", block: "tip", variant: "tip", icon: "flash-outline", mascot: { pose: "heart" },
  title: { ru: "Волнение — это топливо", en: "Nerves are fuel", kk: "Толқу — бұл отын" },
  text: { ru: "Не гаси волнение — направь его в первую фразу. Это энергия, а не враг.", en: "Don't fight the nerves — pour them into your opening line. It's energy, not an enemy.", kk: "Толқуды басуға тырыспаңыз — оны алғашқы сөйлеміңізге бағыттаңыз. Бұл — жау емес, қуат." },
};
const tipTempo: TipStep = {
  kind: "tip", id: "tip-tempo", block: "tip", variant: "tip", icon: "speedometer-outline", mascot: { pose: "lotus" },
  title: { ru: "Чуть медленнее", en: "A touch slower", kk: "Сәл баяуырақ" },
  text: { ru: "Говори чуть медленнее, чем хочется. Спешка читается как волнение.", en: "Speak a little slower than feels natural. Rushing reads as anxiety.", kk: "Өзіңіз қалағаннан сәл баяуырақ сөйлеңіз. Асығыстық толқу сияқты көрінеді." },
};
const tipPauses: TipStep = {
  kind: "tip", id: "tip-pauses", block: "tip", variant: "tip", icon: "pause-outline", mascot: { rive: "thumbup" },
  title: { ru: "Пауза весит больше", en: "A pause carries weight", kk: "Үзілістің салмағы зор" },
  text: { ru: "Пауза после важной мысли действует сильнее, чем громкость.", en: "A pause after a key point lands harder than volume ever will.", kk: "Маңызды ойдан кейінгі үзіліс дауыс қаттылығынан да күшті әсер етеді." },
};
const tipEyes: TipStep = {
  kind: "tip", id: "tip-eyes", block: "tip", variant: "tip", icon: "eye-outline", mascot: { pose: "wink" },
  title: { ru: "Найди дружелюбные глаза", en: "Find friendly eyes", kk: "Мейірімді көздерді табыңыз" },
  text: { ru: "Выбери 2–3 доброжелательных лица и говори им, а не в пустоту.", en: "Pick 2–3 friendly faces and talk to them, not to the void.", kk: "2–3 мейірімді жүзді таңдап, бос кеңістікке емес, соларға сөйлеңіз." },
};
const tipPosture: TipStep = {
  kind: "tip", id: "tip-posture", block: "tip", variant: "tip", icon: "body-outline", mascot: { pose: "lotus" },
  title: { ru: "Тело спокойно — голос спокоен", en: "Calm body, calm voice", kk: "Дене тыныш — дауыс тыныш" },
  text: { ru: "Встань устойчиво, вес на обе ноги, плечи вниз. Опора даёт уверенный звук.", en: "Stand grounded, weight on both feet, shoulders down. Stability steadies your voice.", kk: "Нық тұрыңыз, салмақты екі аяққа салыңыз, иықты түсіріңіз. Тірек дауысқа сенімділік береді." },
};

// Encouraging one-liners to slip between exercises — reassure and de-stress.
const tipYouGotThis: TipStep = {
  kind: "tip", id: "tip-yougot", block: "tip", variant: "tip", icon: "sunny-outline", mascot: { rive: "thumbup" },
  title: { ru: "У тебя получится", en: "You've got this", kk: "Сіздің қолыңыздан келеді" },
  text: { ru: "Ты уже здесь и готовишься — это половина успеха. Осталось просто начать.", en: "You're here and preparing — that's half the battle. Now just begin.", kk: "Сіз осындасыз және дайындалып жатырсыз — бұл табыстың жартысы. Енді тек бастау қалды." },
};
const tipSmile: TipStep = {
  kind: "tip", id: "tip-smile", block: "tip", variant: "tip", icon: "happy-outline", mascot: { pose: "chin" },
  title: { ru: "Улыбнись", en: "Smile", kk: "Жымиыңыз" },
  text: { ru: "Лёгкая улыбка расслабляет лицо — и голос сразу звучит теплее и живее.", en: "A light smile relaxes your face — and your voice instantly sounds warmer.", kk: "Жеңіл жымиыс бетті босаңсытады — дауыс бірден жылырақ әрі жандырақ естіледі." },
};
const tipMistakesOk: TipStep = {
  kind: "tip", id: "tip-mistakes", block: "tip", variant: "tip", icon: "shield-checkmark-outline", mascot: { pose: "wink" },
  title: { ru: "Ошибиться — это норм", en: "Slips are fine", kk: "Қателесу — қалыпты нәрсе" },
  text: { ru: "Даже опытные ораторы оговариваются. Не останавливайся — и никто не заметит.", en: "Even seasoned speakers stumble. Just keep going — no one will notice.", kk: "Тәжірибелі шешендер де жаңылысады. Тоқтамаңыз — ешкім байқамайды." },
};
const tipShine: TipStep = {
  kind: "tip", id: "tip-shine", block: "tip", variant: "tip", icon: "sparkles-outline", mascot: { rive: "cool" },
  title: { ru: "Тебе есть что сказать", en: "You have something to say", kk: "Сіздің айтарыңыз бар" },
  text: { ru: "Люди пришли услышать именно тебя. Дыши ровно — и просто поделись.", en: "People came to hear you. Breathe steady — and simply share it.", kk: "Адамдар дәл сізді тыңдауға келді. Бірқалыпты дем алып, жай ғана бөлісіңіз." },
};

// Quick fixes (быстрые фиксы — аварии перед выходом)
const fixDry: TipStep = {
  kind: "tip", id: "fix-dry", block: "fix", variant: "fix", icon: "water-outline", mascot: { pose: "glass" },
  title: { ru: "Сухость во рту", en: "Dry mouth", kk: "Ауыздың құрғауы" },
  text: { ru: "Слегка прикуси кончик языка — вернётся слюна. Пей только тёплую воду, не ледяную.", en: "Lightly bite the tip of your tongue — saliva returns. Drink warm water only, never ice-cold.", kk: "Тіліңіздің ұшын сәл тістеп алыңыз — сілекей қайта келеді. Мұздай емес, тек жылы су ішіңіз." },
};
const fixWarm: TipStep = {
  kind: "tip", id: "fix-warm", block: "fix", variant: "fix", icon: "flame-outline", mascot: { rive: "hi" },
  title: { ru: "Согреть связки", en: "Warm the cords", kk: "Дауыс байламдарын жылыту" },
  text: { ru: "Подыши на ладони тёплым воздухом, будто греешь их — то же тепло уйдёт в связки.", en: "Breathe warm air onto your palms as if warming them — that warmth reaches your cords.", kk: "Алақандарыңызды жылытқандай оларға жылы дем үрлеңіз — сол жылу дауыс байламдарына барады." },
};

// ── More tips — every pose has its own tips that fit it; Get Ready rotates them ──
// (a tip slot in a route draws the least-recently-seen tip of its variant).
const T = (id: string, variant: "tip" | "fix", mascot: TipMascot, title: Loc, text: Loc): TipStep => ({
  kind: "tip", id, block: variant === "fix" ? "fix" : "tip", variant, icon: "bulb-outline", mascot, title, text,
});

const moreTips: TipStep[] = [
  // №1 · спокойный
  T("tip-silence-start", "tip", { rive: "idle" },
    { ru: "Тишина перед стартом", en: "Silence before you start", kk: "Бастар алдындағы үнсіздік" },
    { ru: "Вышел — встань, посмотри на зал и выдержи две секунды тишины. Только потом первое слово.", en: "Walk out, stand, look at the room and hold two seconds of silence. Then your first word.", kk: "Шықтыңыз ба — тұрып, залға қараңыз да, екі секунд үнсіз тұрыңыз. Содан кейін ғана алғашқы сөз." }),
  T("tip-exhale-speak", "tip", { rive: "idle" },
    { ru: "Говори на выдохе", en: "Speak on the exhale", kk: "Дем шығара сөйлеңіз" },
    { ru: "Вдохни перед фразой и произноси её на выдохе. Не начинай говорить на пустых лёгких.", en: "Breathe in before a phrase and say it on the exhale. Never start on empty lungs.", kk: "Сөйлем алдында дем алып, оны дем шығарғанда айтыңыз. Бос өкпемен сөйлей бастамаңыз." }),
  // №2 · машет рукой
  T("tip-greet-smile", "tip", { rive: "hi" },
    { ru: "Поздоровайся с залом", en: "Greet the room", kk: "Залмен амандасыңыз" },
    { ru: "Поздоровайся и улыбнись до первого слова — зал ответит тем же, и станет спокойнее.", en: "Say hello and smile before your first word — the room smiles back and you relax.", kk: "Алғашқы сөзге дейін амандасып, жымиыңыз — зал да солай жауап береді, өзіңіз де тынышталасыз." }),
  // №4 · радость
  T("tip-enjoy", "tip", { rive: "happy" },
    { ru: "Получай удовольствие", en: "Enjoy it", kk: "Ләззат алыңыз" },
    { ru: "Выступление — не экзамен, а возможность. Радость в голосе слышна с первой фразы.", en: "A talk is not an exam, it is a chance. Joy in your voice is heard from the first line.", kk: "Сөз сөйлеу — емтихан емес, мүмкіндік. Дауыстағы қуаныш алғашқы сөйлемнен-ақ естіледі." }),
  T("tip-small-win", "tip", { rive: "happy" },
    { ru: "Ты уже победил", en: "You have already won", kk: "Сіз жеңіп те қойдыңыз" },
    { ru: "Ты дошёл до сцены — это уже маленькая победа. Порадуйся ей перед выходом.", en: "You made it to the stage — that is a win already. Enjoy it before you go on.", kk: "Сахнаға дейін жеттіңіз — бұл кішкентай жеңіс. Шығар алдында соған қуаныңыз." }),
  // №5 · уверенный
  T("tip-power-pose", "tip", { rive: "cool" },
    { ru: "Поза силы", en: "Power pose", kk: "Күш позасы" },
    { ru: "Минуту постой: ноги на ширине плеч, руки на поясе, подбородок чуть вверх. Уверенность придёт из тела.", en: "Stand for a minute: feet shoulder-width apart, hands on hips, chin slightly up. Confidence follows the body.", kk: "Бір минут тұрыңыз: аяқ иық енінде, қол белде, иек сәл жоғары. Сенімділік денеден келеді." }),
  // №6 · сомневается
  T("fix-lost-thought", "fix", { rive: "notsure" },
    { ru: "Забыл мысль", en: "Lost your thought", kk: "Ойыңыз ұмытылды" },
    { ru: "Перескажи своими словами последнее, что сказал, — нить почти всегда возвращается.", en: "Restate your last point in your own words — the thread almost always comes back.", kk: "Соңғы айтқаныңызды өз сөзіңізбен қайталаңыз — ой жібі әдетте қайта оралады." }),
  T("fix-hard-question", "fix", { rive: "notsure" },
    { ru: "Сложный вопрос", en: "A tough question", kk: "Қиын сұрақ" },
    { ru: "«Хороший вопрос, дайте подумать» — это нормально. Лучше пауза, чем сумбурный ответ.", en: "«Good question, let me think» is fine. A pause beats a muddled answer.", kk: "«Жақсы сұрақ, ойланып алайын» — бұл қалыпты. Шатасқан жауаптан гөрі үзіліс жақсы." }),
  // №10 · стакан воды
  T("fix-water-early", "fix", { pose: "glass" },
    { ru: "Вода — заранее", en: "Water — ahead of time", kk: "Су — алдын ала" },
    { ru: "Сделай пару глотков тёплой воды минут за 10 до выхода, а не прямо перед ним.", en: "Take a few sips of warm water about 10 minutes before, not right before you go on.", kk: "Шығуға 10 минуттай қалғанда жылы судан бірер жұтым ішіңіз, дәл алдында емес." }),
  // №11 · подмигивает
  T("tip-eye-zones", "tip", { pose: "wink" },
    { ru: "Взгляд по зонам", en: "Look by zones", kk: "Көзқарас аймақтар бойынша" },
    { ru: "Раздели зал на три части и переводи взгляд между ними — каждый почувствует, что ты говоришь ему.", en: "Split the room into three zones and move your gaze between them — everyone feels you are talking to them.", kk: "Залды үш бөлікке бөліп, көзқарасыңызды солардың арасында ауыстырыңыз — әркім сіз оған сөйлеп тұрғаныңызды сезеді." }),
  // №12 · палец у рта
  T("tip-no-fillers", "tip", { pose: "chin" },
    { ru: "Без «э-э» и «ну»", en: "No «um» or «like»", kk: "«Ә-ә» мен «енді»-сіз" },
    { ru: "Хочется сказать «э-э» — просто помолчи секунду. Тишина звучит увереннее слов-паразитов.", en: "When an «um» comes, just pause for a second. Silence sounds more confident than fillers.", kk: "«Ә-ә» дегіңіз келсе — бір секунд үндемеңіз. Үнсіздік артық сөздерден сенімдірек естіледі." }),
  // №13 · с сердцем
  T("tip-love-topic", "tip", { pose: "heart" },
    { ru: "Говори о том, что любишь", en: "Talk about what you love", kk: "Өзіңіз жақсы көретін нәрсе туралы айтыңыз" },
    { ru: "Найди в теме то, что тебе по-настоящему близко. Искренность заразительна.", en: "Find the part of the topic you truly care about. Sincerity is contagious.", kk: "Тақырыптан өзіңізге шын жақын нәрсені табыңыз. Шынайылық жұқпалы." }),
  // №14 · лотос
  T("tip-three-exhales", "tip", { pose: "lotus" },
    { ru: "Три долгих выдоха", en: "Three long exhales", kk: "Үш ұзақ дем шығару" },
    { ru: "Сделай три выдоха длиннее вдоха — пульс замедлится, а голос станет ровнее.", en: "Take three exhales longer than the inhales — your pulse slows and your voice steadies.", kk: "Дем алудан ұзағырақ үш рет дем шығарыңыз — тамыр соғысы баяулап, дауыс бірқалыпты болады." }),
];

const finalStep: FinalStep = {
  kind: "final",
  id: "final",
  block: "final",
  title: { ru: "Ты готов!", en: "You're ready!", kk: "Сіз дайынсыз!" },
  lines: [
    { ru: "Плечи вниз, макушка вверх.", en: "Shoulders down, crown up.", kk: "Иық төмен, төбе жоғары." },
    { ru: "Один спокойный вдох.", en: "One calm breath.", kk: "Бір тыныш дем." },
    { ru: "Первую фразу — уверенно и не спеша.", en: "Deliver your first line with calm confidence.", kk: "Алғашқы сөйлемді — сенімді әрі асықпай." },
  ],
  mantra: { ru: "Голос разогрет, дыхание ровное. Сцена твоя.", en: "Voice warmed up, breath steady. The stage is yours.", kk: "Дауыс қызды, тыныс бірқалыпты. Сахна сіздікі." },
};

// «Ты готов!» checklist: three of these, picked fresh every time the screen
// opens — quick last-second reminders before walking out.
export const FINAL_TIPS: Loc[] = [
  { ru: "Плечи вниз, макушка вверх.", en: "Shoulders down, crown up.", kk: "Иық төмен, төбе жоғары." },
  { ru: "Один спокойный вдох.", en: "One calm breath.", kk: "Бір тыныш дем." },
  { ru: "Первую фразу — уверенно и не спеша.", en: "Deliver your first line with calm confidence.", kk: "Алғашқы сөйлемді — сенімді әрі асықпай." },
  { ru: "Найди глазами доброе лицо в зале.", en: "Find a friendly face in the room.", kk: "Залдан мейірімді жүзді тап." },
  { ru: "Пауза — твой союзник, не враг.", en: "A pause is your ally, not your enemy.", kk: "Үзіліс — жауың емес, одағың." },
  { ru: "Говори на выдохе.", en: "Speak on the out-breath.", kk: "Дем шығарып сөйле." },
  { ru: "Улыбнись перед первым словом.", en: "Smile before your first word.", kk: "Алғашқы сөз алдында күлімде." },
  { ru: "Говори медленнее, чем хочется.", en: "Speak slower than you feel like.", kk: "Қалағаныңнан баяу сөйле." },
  { ru: "Волнение — это энергия. Направь её в голос.", en: "Nerves are energy. Put them into your voice.", kk: "Толқу — бұл энергия. Оны дауысқа бағытта." },
  { ru: "Стой устойчиво, обе стопы на полу.", en: "Stand steady, both feet on the floor.", kk: "Нық тұр, екі аяқ еденде." },
  { ru: "Ошибся — просто продолжай.", en: "Slipped up? Just keep going.", kk: "Қателестің бе — жалғастыра бер." },
  { ru: "Помни главную мысль — остальное придёт.", en: "Hold on to your main point — the rest will come.", kk: "Басты ойды есте сақта — қалғаны келеді." },
  { ru: "Держи руки свободными, не прячь их.", en: "Keep your hands free, don't hide them.", kk: "Қолыңды еркін ұста, жасырма." },
  { ru: "Говори для последнего ряда.", en: "Speak to the back row.", kk: "Соңғы қатарға арнап сөйле." },
  { ru: "Тебя пришли слушать, а не судить.", en: "They came to listen, not to judge.", kk: "Олар сынау үшін емес, тыңдау үшін келді." },
];

/** Three distinct tips from FINAL_TIPS, in random order. */
export function pickFinalTips(n = 3): Loc[] {
  const pool = [...FINAL_TIPS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}

// Full tongue-twister pool (easy → hellish) — used by the karaoke twister view's
// "Замена" (replace) button to cycle to another twister.
export const TWISTERS: TwisterStep[] = [
  twSasha, twGreki, twOsip, twTrava, twByk, twKlara, twKopyt, twCherti, twKolpak,
];

// ── Routes ──────────────────────────────────────────────────────────────────

export interface CheatRoute {
  id: "warmup" | "quick" | "balanced" | "full";
  minutes: number;
  accent: string;
  icon: IconName;
  title: Loc;
  subtitle: Loc;
  steps: CheatStep[];
}

const mannersStep: MannersStep = { kind: "manners", id: "manners", block: "tip" };

export const ROUTES: CheatRoute[] = [
  {
    id: "warmup",
    minutes: 1,
    accent: "#4FD9A0",
    icon: "flame",
    title: { ru: "Разминка", en: "Warm-up", kk: "Жаттығу" },
    subtitle: { ru: "Быстрая разминка за минуту", en: "A one-minute warm-up", kk: "Бір минуттық жылдам жаттығу" },
    // ~1 min: one calming breath, mouth + voice, and one easy twister.
    steps: [
      physiologicalSigh,
      tipYouGotThis,
      articulation,
      chant,
      twSasha,
      finalStep,
    ],
  },
  {
    id: "quick",
    minutes: 2,
    accent: "#FFCF34",
    icon: "flash",
    title: { ru: "2 минуты", en: "2 minutes", kk: "2 минут" },
    subtitle: { ru: "Экстренно, перед самым выходом", en: "Emergency, right before you go on", kk: "Шұғыл, сахнаға шығар алдында" },
    // ~2 min: breath → mouth/voice → two twisters, with a tip and a fix.
    steps: [
      physiologicalSigh, tipExcitement,
      articulation,
      chant, tipSmile,
      kasha,
      lipTrill,
      twSasha,
      fixWarm,
      twGreki, tipMistakesOk,
      mannersStep,
      finalStep,
    ],
  },
  {
    id: "balanced",
    minutes: 5,
    accent: "#9468FB",
    icon: "pulse",
    title: { ru: "5 минут", en: "5 minutes", kk: "5 минут" },
    subtitle: { ru: "Сбалансированная разминка", en: "A balanced warm-up", kk: "Теңгерімді жаттығу" },
    // ~5 min: full breath + voice work and a real twister set (easy → hard).
    steps: [
      physiologicalSigh, tipExcitement,
      diaphragmatic, tipYouGotThis,
      articulation,
      lipTrill,
      chant,
      tipTempo,
      resonators,
      articulationTongue, tipSmile,
      kasha,
      twSasha,
      twGreki,
      twTrava,
      tipPauses,
      sirena,
      twKlara,
      fixWarm,
      twKopyt, tipMistakesOk,
      mannersStep,
      finalStep,
    ],
  },
  {
    id: "full",
    minutes: 10,
    accent: "#4FD9A0",
    icon: "shield-checkmark",
    title: { ru: "10 минут", en: "10 minutes", kk: "10 минут" },
    subtitle: { ru: "Полная подготовка заранее", en: "Full prep, ahead of time", kk: "Алдын ала толық дайындық" },
    // ~10 min: calm the nerves, open the breath, wake the whole apparatus, then
    // a long twister ladder from easy to hellish.
    steps: [
      physiologicalSigh, tipExcitement,
      firstLine, tipYouGotThis,
      shaking, tipPosture,
      diaphragmatic,
      articulation,
      lipTrill,
      chant,
      tipTempo,
      resonators,
      sirena, tipSmile,
      articulationTongue,
      chantBro,
      kasha,
      fixWarm,
      twSasha,
      twOsip,
      twGreki,
      tipPauses,
      twTrava,
      twByk,
      fixDry,
      twKopyt,
      tipEyes,
      twKlara,
      twCherti, tipShine,
      fixWarm,
      twKolpak, tipMistakesOk,
      mannersStep,
      finalStep,
    ],
  },
];

// ── Full reference (Полная версия) ──────────────────────────────────────────
// A flat, grouped catalogue of every distinct exercise/tip for calm browsing.

export interface RefSection {
  block: BlockKind;
  steps: CheatStep[];
}

export const REFERENCE: RefSection[] = [
  { block: "nerves", steps: [physiologicalSigh, firstLine, shaking] },
  { block: "breath", steps: [diaphragmatic] },
  { block: "voice", steps: [articulation, articulationTongue, kasha, chant, chantBro, resonators, lipTrill, sirena] },
  { block: "twister", steps: [twSasha, twGreki, twOsip, twTrava, twByk, twKlara, twKopyt, twCherti, twKolpak] },
  { block: "fix", steps: [fixDry, fixWarm] },
  { block: "tip", steps: [tipExcitement, tipTempo, tipPauses, tipEyes, tipPosture] },
  { block: "final", steps: [finalStep] },
];

export const DIFFICULTY_LABEL: Record<1 | 2 | 3 | 4, Loc> = {
  1: { ru: "Лёгкая", en: "Easy", kk: "Жеңіл" },
  2: { ru: "Средняя", en: "Medium", kk: "Орташа" },
  3: { ru: "Сложная", en: "Hard", kk: "Қиын" },
  4: { ru: "Адская", en: "Hellish", kk: "Өте қиын" },
};

/** Every tip, each bound to a pose that fits it. Tip slots in ROUTES are
 * placeholders: the runner fills each with a pool tip of the same variant. */
export const TIP_POOL: TipStep[] = [
  tipYouGotThis, tipExcitement, tipSmile, tipMistakesOk, tipTempo, tipPauses,
  tipPosture, tipEyes, tipShine, fixWarm, fixDry,
  ...moreTips,
];
