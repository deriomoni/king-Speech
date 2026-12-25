// «Авторский тост» (Show Time → Тосты): Claude writes a toast for the
// player's own occasion — who it is for, how long, in what mood — and then
// rewrites it on request («сделай смешнее», «другой вариант»).
// Contract: POST /api/toast/write
//   { lang, occasion, audience: "one"|"two"|"many", names?: string[],
//     minutes, mood, age?, gender?, previous?, request? } → { title, text }
import { chatComplete } from "./llm";

type Lang = "ru" | "en" | "kk";
export type ToastMood = "playful" | "warm" | "solemn" | "reserved" | "touching" | "inspiring";
export type ToastAudience = "one" | "two" | "many";

export interface ToastRequest {
  lang: Lang;
  occasion: string;
  audience: ToastAudience;
  names: string[];
  minutes: number;
  mood: ToastMood;
  age?: number | null;
  gender?: "male" | "female" | "unspecified";
  /** the current text, when the player asks for a change or another version */
  previous?: string;
  /** what to change; empty with `previous` = «другой вариант» */
  request?: string;
}

/** spoken pace the app's timer uses (≈1.7 words a second) */
const WORDS_PER_MIN = 100;

const LANG_NAME: Record<Lang, string> = { ru: "Russian", en: "English", kk: "Kazakh" };

const MOOD: Record<ToastMood, string> = {
  playful: "Playful and funny: real jokes that land at a table — light irony, a funny observation, an unexpected turn — but never mocking anyone, no vulgarity. Still end on a warm, sincere wish.",
  warm: "Warm and heartfelt: sincere, personal, gentle humour at most; the listeners should feel loved.",
  solemn: "Solemn and elevated: festive, beautiful rhythm, a strong image or metaphor, a proud raised-glass ending.",
  reserved: "Reserved and formal: restrained, respectful, precise, no jokes; suitable for an official or business setting or elders.",
  touching: "Touching and sentimental: built around one moving memory or small personal story, tender words, a lump-in-the-throat moment — but never gloomy; ends with a heartfelt wish.",
  inspiring: "Inspiring and uplifting: energy and belief in the people being toasted and in their future, a bold image of what lies ahead, a rousing ending that makes everyone want to stand up.",
};

function clean(s: unknown, max: number): string {
  return typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

export function parseToastRequest(body: any, lang: Lang): ToastRequest | null {
  const occasion = clean(body?.occasion, 120);
  if (occasion.length < 2) return null;
  const audience: ToastAudience = body?.audience === "two" || body?.audience === "many" ? body.audience : "one";
  const names = Array.isArray(body?.names)
    ? body.names.map((n: unknown) => clean(n, 40)).filter(Boolean).slice(0, audience === "many" ? 0 : 3)
    : [];
  const minutes = Math.min(5, Math.max(0.5, Number(body?.minutes) || 1));
  const mood: ToastMood = ["playful", "warm", "solemn", "reserved", "touching", "inspiring"].includes(body?.mood) ? body.mood : "warm";
  const age = Number.isFinite(Number(body?.age)) ? Math.round(Number(body.age)) : null;
  const gender = body?.gender === "male" || body?.gender === "female" ? body.gender : "unspecified";
  const previous = typeof body?.previous === "string" ? body.previous.trim().slice(0, 6000) : undefined;
  const request = clean(body?.request, 400) || undefined;
  return { lang, occasion, audience, names, minutes, mood, age, gender, previous, request };
}

/** «короче» / «длиннее» in the request → a concrete word target (models shave off only a few words otherwise) */
function resize(r: ToastRequest): string {
  const now = (r.previous ?? "").split(/\s+/).filter(Boolean).length;
  const req = (r.request ?? "").toLowerCase();
  if (/коро[тч]|сократ|short|қысқа/.test(req)) return `The toast must become SHORTER: about ${Math.round(now * 0.6)} words (it has ${now} now) — this overrides the LENGTH rule. `;
  if (/длинн|подробн|longer|ұзар|ұзын/.test(req)) return `The toast must become LONGER: about ${Math.round(now * 1.4)} words (it has ${now} now) — this overrides the LENGTH rule. `;
  return "";
}

export async function writeToast(r: ToastRequest): Promise<{ title: string; text: string }> {
  const words = Math.round(r.minutes * WORDS_PER_MIN);
  const kid = r.age != null && r.age < 14;
  const teen = r.age != null && r.age >= 14 && r.age < 18;
  const who =
    r.audience === "one"
      ? `ONE person${r.names[0] ? ` named ${r.names[0]}` : " (no name given — address them warmly without inventing a name)"}`
      : r.audience === "two"
        ? `a pair of people${r.names.length ? `: ${r.names.join(" and ")}` : " (no names given — do not invent names)"}`
        : "a whole group / everyone present — a general toast, do not name individuals";

  const system = `You are a brilliant toast writer — the person everyone asks to speak at weddings, birthdays and family celebrations. You write toasts that are alive, talented and genuinely moving or genuinely funny, never generic greeting-card filler.

Write in ${LANG_NAME[r.lang]} only${r.lang === "kk" ? " (natural modern Kazakh, Cyrillic)" : ""}.

CRAFT
- Capture the real meaning and spirit of THIS occasion: what it is about, its traditions and feelings. If the occasion is a national or cultural holiday, use its real customs and greetings correctly.
- Structure: a hook in the first line (a vivid image, a short story, a surprising thought or a joke) → the heart: concrete, specific details and images rather than abstract praise → a clear, rhythmic closing line that invites everyone to raise a glass (or simply ends the toast, see age).
- Specific beats generic: instead of «ты добрый человек» show a small scene. Vary sentence length, write for the ear — it will be spoken aloud.
- Banned: clichés like «счастья, здоровья, всего наилучшего» as the main content, lists of wishes, bureaucratic words, emoji, hashtags, stage directions, quotes from famous people.
- Respect everyone: no stereotypes about gender roles (women cook and clean, men only fix things or fish), no jokes about weight, looks, age or money troubles. Address women as «девушки»/«дорогие» (never «женщины» in a toast), Kazakh «арулар».
- Use «ты» for one close person, «вы» for a pair or group (adapt naturally in English and Kazakh).

AUDIENCE: the toast is dedicated to ${who}.
MOOD: ${MOOD[r.mood]}
LENGTH: about ${words} words (±15%) — that is ${r.minutes} min spoken. Respect it.
SPEAKER: ${r.age != null ? `the speaker is ${r.age} years old${r.gender !== "unspecified" ? `, ${r.gender}` : ""}.` : "an adult."} ${
    kid
      ? "A child is speaking: simple, sincere child's words, no alcohol, no glasses raised — end with a wish or «Ура!»; nothing about work, money or romance beyond the occasion."
      : teen
        ? "A teenager is speaking: natural for their age, no alcohol — say «давайте поздравим» / a cheer instead of raising glasses."
        : "Age is a light background factor only: keep the voice natural for the speaker."
  }${r.gender && r.gender !== "unspecified" && r.lang !== "en" ? " Use grammatical forms of the speaker's gender where the speaker refers to themself." : ""}

OUTPUT FORMAT (plain text, no JSON, no markdown): the first line is a 2–4 word name for the toast; then one empty line; then the toast itself in one or a few paragraphs.`;

  let user = `Occasion: ${r.occasion}`;
  if (r.previous) {
    user += `\n\nCurrent toast:\n"""${r.previous}"""\n\n`;
    user += r.request
      ? `Rewrite it following this request from the speaker. Do EVERY part of the request. ${resize(r)}Keep the parts that work and that the request does not touch. Request: ${r.request}`
      : "Write a completely different version: a new hook, new images and a new ending — not a paraphrase.";
  }

  const maxTokens = Math.min(4000, Math.round(words * (r.lang === "en" ? 2 : 3.2)) + 300);
  const out = await chatComplete({ system, user, maxTokens });
  // «title\n\ntext»; a model that skipped the title line still gives a usable toast
  const lines = out.replace(/\r/g, "").trim().split("\n");
  const first = lines[0].replace(/[#*«»"„“”]/g, "").trim();
  const hasTitle = lines.length > 2 && first.length <= 60 && first.split(/\s+/).length <= 6 && !/[.!?]$/.test(first);
  const text = (hasTitle ? lines.slice(1) : lines).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length < 40) throw new Error("toast: empty");
  const title = (hasTitle ? first : "") || r.occasion;
  return { title, text: text.slice(0, 8000) };
}
