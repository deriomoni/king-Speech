/**
 * «Речевое дыхание» — texts for the high-rank Reading levels. Before each
 * block the player takes a breath and reads the whole block on ONE exhale.
 * Cumulative verses grow by a line every block, so each breath has to last a
 * little longer; the counting text works the same way; the «сложные слова»
 * text trains long, consonant-heavy words.
 *
 * Shown as a pre-step of the Reading level on BREATH_MODULES (ranks 4–5, odd
 * modules — the even ones are «Медленное чтение»).
 */
import type { Lang } from "@/context/LangContext";

export interface BreathText {
  id: string;
  title: string;
  author?: string;
  /** One block = one breath. */
  blocks: string[];
}

const RU_NUM = [
  "Раз", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять",
  "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать",
  "семнадцать", "восемнадцать", "девятнадцать", "двадцать",
];
const ruNum = (n: number) =>
  n <= 20 ? RU_NUM[n - 1] : (n < 30 ? "двадцать" : "тридцать") + (n % 10 ? " " + (n % 10 === 1 ? "один" : RU_NUM[(n % 10) - 1]) : "");
const EN_NUM = [
  "One", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
];
const enNum = (n: number) =>
  n <= 20 ? EN_NUM[n - 1] : (n < 30 ? "twenty" : "thirty") + (n % 10 ? "-" + EN_NUM[(n % 10) - 1].toLowerCase() : "");
const KK_NUM = ["Бір", "екі", "үш", "төрт", "бес", "алты", "жеті", "сегіз", "тоғыз", "он"];
const kkNum = (n: number) =>
  n <= 10 ? KK_NUM[n - 1] : ["", "он", "жиырма", "отыз"][Math.floor(n / 10)] + (n % 10 ? " " + KK_NUM[(n % 10) - 1].toLowerCase() : "");

/** 1–11, 1–22, 1–33: every breath counts further than the last. */
function countingBlocks(item: (n: number) => string, intro: string): string[] {
  const run = (to: number) => Array.from({ length: to }, (_, i) => item(i + 1)).join(", ") + ".";
  return [intro, run(11), run(22), run(33)];
}

const EGORKI_RU: BreathText = {
  id: "egorki",
  title: "Тридцать три Егорки",
  author: "Народная потешка",
  blocks: countingBlocks((n) => `${n === 1 ? "Раз" : ruNum(n).toLowerCase()} — Егорка`, "Как на горке, на пригорке\nСтоят тридцать три Егорки:"),
};
const EGORKI_EN: BreathText = {
  id: "egorki",
  title: "Thirty-three Georgies",
  author: "Counting rhyme",
  blocks: countingBlocks(
    (n) => `${n === 1 ? "One" : enNum(n).toLowerCase()} Georgie`,
    "On a hill, upon a hillside,\nThirty-three young Georgies stand:",
  ),
};
const EGORKI_KK: BreathText = {
  id: "egorki",
  title: "Отыз үш батыр",
  author: "Санамақ",
  blocks: countingBlocks(
    (n) => `${n === 1 ? "Бір" : kkNum(n).toLowerCase()} батыр`,
    "Төбенің басында, биік белесте\nОтыз үш батыр тұр:",
  ),
};

/** Cumulative blocks: block k = its own new lines + the tail of block k-1. */
function cumulative(heads: string[][], base: string[]): string[] {
  const blocks: string[] = [];
  let tail = base;
  for (const h of heads) {
    blocks.push([...h, ...tail].join("\n"));
    tail = [...h.slice(1), ...tail];
  }
  return blocks;
}

const JACK_RU: BreathText = {
  id: "jack",
  title: "Дом, который построил Джек",
  author: "Самуил Маршак",
  blocks: [
    "Вот дом,\nКоторый построил Джек.",
    ...cumulative(
      [
        ["А это пшеница,", "Которая в тёмном чулане хранится"],
        ["А это весёлая птица-синица,", "Которая часто ворует пшеницу,"],
        ["Вот кот,", "Который пугает и ловит синицу,"],
        ["Вот пёс без хвоста,", "Который за шиворот треплет кота,"],
        ["А это корова безрогая,", "Лягнувшая старого пса без хвоста,"],
        ["А это старушка, седая и строгая,", "Которая доит корову безрогую,"],
        ["А это ленивый и толстый пастух,", "Который бранится с коровницей строгою,"],
        ["Вот два петуха,", "Которые будят того пастуха,"],
      ],
      ["В доме,", "Который построил Джек."],
    ),
  ],
};
// Marshak's text has «Лягнувшую» (accusative) once the old woman milks the cow.
JACK_RU.blocks = JACK_RU.blocks.map((b, i) => (i >= 6 ? b.replace("Лягнувшая старого", "Лягнувшую старого") : b));

const JACK_EN: BreathText = {
  id: "jack",
  title: "This Is the House That Jack Built",
  author: "English nursery rhyme",
  blocks: [
    "This is the house that Jack built.",
    ...cumulative(
      [
        ["This is the malt", "That lay in"],
        ["This is the rat", "That ate the malt"],
        ["This is the cat", "That killed the rat,"],
        ["This is the dog", "That worried the cat,"],
        ["This is the cow with the crumpled horn", "That tossed the dog,"],
        ["This is the maiden all forlorn", "That milked the cow with the crumpled horn,"],
        ["This is the man all tattered and torn", "That kissed the maiden all forlorn,"],
        ["This is the priest all shaven and shorn", "That married the man all tattered and torn,"],
        ["This is the cock that crowed in the morn", "That waked the priest all shaven and shorn,"],
      ],
      ["the house that Jack built."],
    ),
  ],
};

const HARD_RU: BreathText = {
  id: "hard",
  title: "Сверхъестественный эксперимент",
  author: "Текст для трудных слов",
  blocks: [
    "Высокоинтеллектуальный исследователь-естествоиспытатель систематизировал многочисленные противоречивые наблюдения.",
    "Взаимоисключающие предположения переосмысливались, перепроверялись и перегруппировывались.",
    "Неудовлетворительные промежуточные результаты разочаровывали лаборантов-экспериментаторов.",
    "Но безукоризненная последовательность и всесторонняя аргументированность выводов превзошли ожидания профессионального сообщества.",
    "Сверхъестественный эксперимент засвидетельствовали и задокументировали квалифицированные специалисты-криптографы.",
  ],
};
const HARD_EN: BreathText = {
  id: "hard",
  title: "An Extraordinary Experiment",
  author: "A text of tricky words",
  blocks: [
    "The thoroughly enthusiastic statistician systematically scrutinised innumerable contradictory observations.",
    "Mutually exclusive hypotheses were reconsidered, rechecked and comprehensively reorganised.",
    "Unsatisfactory preliminary results disheartened the particularly conscientious laboratory assistants.",
    "Yet the irreproachable consistency and the exceptionally thorough argumentation surpassed the expectations of the scientific establishment.",
    "The extraordinary experiment was authenticated and meticulously documented by qualified cryptographers.",
  ],
};
const HARD_KK: BreathText = {
  id: "hard",
  title: "Күрделі сөздер",
  author: "Қиын сөздерге арналған мәтін",
  blocks: [
    "Ұйымдастырушылардың ұсыныстарын жан-жақты қарастырған мамандар жауапкершіліктің маңыздылығын түсіндірді.",
    "Қолжетімділік пен тиімділікті арттыру үшін ғылыми-зерттеу жұмыстары жүйеленіп, мұқият талданды.",
    "Тәжірибелік нәтижелердің қанағаттанарлықсыз болуы зертханашыларды алаңдатты.",
    "Дегенмен қорытындылардың жүйелілігі мен дәлелділігі кәсіби қауымдастықтың күткенінен асып түсті.",
    "Ерекше тәжірибені білікті мамандар растап, құжаттандырды.",
  ],
};

const BY_LANG: Record<Lang, Record<string, BreathText>> = {
  ru: { egorki: EGORKI_RU, jack: JACK_RU, hard: HARD_RU },
  en: { egorki: EGORKI_EN, jack: JACK_EN, hard: HARD_EN },
  kk: { egorki: EGORKI_KK, hard: HARD_KK },
};

/** Reading modules (ranks 4–5, odd) that open with a breath-reading block. */
export const BREATH_MODULES: Record<number, string> = {
  43: "egorki",
  49: "hard",
  55: "jack",
  61: "egorki",
  65: "hard",
};

export function getBreathText(moduleId: number, lang: Lang): BreathText | null {
  const id = BREATH_MODULES[moduleId];
  if (!id) return null;
  return BY_LANG[lang]?.[id] ?? (lang === "kk" ? BY_LANG.kk.hard : null);
}

/** Even modules: «Медленное чтение» (word by word, no recording). */
export function isSlowReadingModule(moduleId: number): boolean {
  return moduleId % 2 === 0;
}
