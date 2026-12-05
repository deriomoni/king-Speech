import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import * as fs from "node:fs";
import * as path from "node:path";
import { speechToTextFast, computeLoudness, synthesizeSpeech, detectAudioFormat, STT_MODEL, type JennyVoice } from "./replit_integrations/audio/client";
import { chatComplete, CLAUDE_MODEL } from "./llm";

// ── speech-analysis speed helpers ────────────────────────────────────────────

/**
 * Model for scoring speech (Show Time feedback, interview logic/eloquence).
 * ANALYSIS_MODEL overrides it per deploy so a faster model can be trialled
 * against the saved eval recordings; unset → the default model, as before.
 */
const ANALYSIS_MODEL = process.env.ANALYSIS_MODEL || undefined;
/** Effort for those calls: ANALYSIS_EFFORT, else "low" for a trial model, else unset (as before). */
const ANALYSIS_EFFORT = ((process.env.ANALYSIS_EFFORT as "low" | "medium" | "high" | undefined) || (ANALYSIS_MODEL ? "low" : undefined));

/** Stage timer: `t.mark("stt")` … `t.log("transcribe")` → one log line. */
function stageTimer() {
  const t0 = Date.now();
  let last = t0;
  const parts: string[] = [];
  return {
    mark(name: string) {
      const now = Date.now();
      parts.push(`${name}=${now - last}ms`);
      last = now;
    },
    /** Time since start, without starting a new stage. */
    since(): number {
      return Date.now() - t0;
    },
    log(route: string, extra = "") {
      console.log(`[timing] ${route} ${parts.join(" ")} total=${Date.now() - t0}ms ${extra}`.trim());
    },
  };
}

/**
 * Dev-only capture of real attempts for comparing models offline: with
 * SAVE_EVAL_AUDIO=1 every analysed recording is written to eval-audio/
 * (git-ignored) with what the server made of it. Off by default; never on in
 * production unless someone sets the variable on purpose.
 */
const EVAL_DIR = path.resolve(process.cwd(), "eval-audio");
function saveEvalSample(route: string, raw: Buffer, meta: Record<string, unknown>) {
  if (process.env.SAVE_EVAL_AUDIO !== "1") return;
  try {
    fs.mkdirSync(EVAL_DIR, { recursive: true });
    const fmt = detectAudioFormat(raw);
    const ext = fmt === "mp4" ? "m4a" : fmt === "unknown" ? "bin" : fmt;
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const base = path.join(EVAL_DIR, `${stamp}-${route}`);
    fs.writeFileSync(`${base}.${ext}`, raw);
    fs.writeFileSync(
      `${base}.json`,
      JSON.stringify({ route, sttModel: STT_MODEL, analysisModel: ANALYSIS_MODEL ?? CLAUDE_MODEL, ...meta }, null, 2),
    );
  } catch (err) {
    console.warn("[eval] could not save sample:", err);
  }
}

/**
 * Interview judgement: logic + eloquence on 0..10 and an optional one-line
 * tip. Shared by /api/analyze-interview and /api/transcribe ({interview:true}).
 * Throws on API errors (callers decide the fallback).
 */
// ── Children (under 14) ─────────────────────────────────────────────────────
// The app sends `ageGroup: "kid"` for players under 14. They are graded for
// their age and lifted towards the top so a weak try never crushes them, and
// the feedback speaks to a child: simple words, praise first, one easy step.
const isKidReq = (body: any) => body?.ageGroup === "kid";
/** 1..5 criterion → kid scale: the gap to 5 shrinks by 40%, never below 3. */
const kidLift5 = (v: number) => Math.min(5, Math.max(3, Math.round(5 - (5 - v) * 0.6)));
/** 0..10 → kid scale, same idea; never below 5. */
const kidLift10 = (v: number) => Math.min(10, Math.max(5, 10 - (10 - v) * 0.6));
const KID_DIRECTIVE = {
  en: `
THE SPEAKER IS A CHILD (under 14). Judge them against children their age, not adults. Be extra gentle: start with sincere praise, use short simple words a 9-year-old understands, give at most ONE small, fun next step. Never list several problems, never sound disappointed. "errors" — at most one item, phrased as a friendly hint.`,
  ru: `
ГОВОРИТ РЕБЁНОК (младше 14 лет). Сравнивай с детьми его возраста, а не со взрослыми. Будь особенно бережным: начни с искренней похвалы, пиши короткими простыми словами, понятными девятилетнему, дай не больше ОДНОГО маленького и интересного следующего шага. Никогда не перечисляй несколько проблем и не звучи разочарованно. "errors" — не больше одного пункта, в виде дружеской подсказки.`,
};

/** Russian feedback addresses the player in their grammatical gender. */
function genderDirective(body: any, lang: Lang): string {
  if (lang !== "ru") return "";
  const g = body?.gender;
  if (g === "female") return "\nОбращайся к игроку в ЖЕНСКОМ роде (например: «ты справилась», «ты была уверена»).";
  if (g === "male") return "\nОбращайся к игроку в МУЖСКОМ роде (например: «ты справился», «ты был уверен»).";
  return "\nПол игрока не указан: строй фразы без прошедшего времени и кратких прилагательных о нём (не «ты справился», а «у тебя получилось»).";
}

async function judgeInterviewAnswer(
  transcript: unknown,
  lang: Lang,
  kid = false,
  extraSystem = "",
): Promise<{ logic: number; eloquence: number; tip?: string }> {
  if (!transcript || typeof transcript !== "string" || transcript.trim().length < 4) {
    // Nothing to score — neutral 6s so the analyzer can carry on.
    return { logic: 6, eloquence: 6 };
  }
  const systemPrompt = lang !== "ru"
    ? `You are a strict speech coach scoring an interview answer. Rate two qualities on a 0..10 scale:\n- logic: clarity of thought, structure (thesis → argument → conclusion), coherence.\n- eloquence: vocabulary range, precise wording, expressive style (penalize generic phrases & filler).\nReturn STRICTLY JSON: {"logic": <0-10>, "eloquence": <0-10>, "tip": "<one short coaching tip in English>"}`
    : `Ты — строгий тренер по речи, оценивающий ответ на интервью. Оцени два качества по шкале 0..10:\n- logic: ясность мысли, структура (тезис → аргумент → вывод), связность.\n- eloquence: богатство словаря, точность формулировок, выразительность (штрафуй за шаблоны и слова-паразиты).\nВерни СТРОГО JSON: {"logic": <0-10>, "eloquence": <0-10>, "tip": "<один короткий совет на русском>"}`;
  const out = await chatComplete({
    system: withLangDirective(lang, systemPrompt + (kid ? (lang !== "ru" ? KID_DIRECTIVE.en : KID_DIRECTIVE.ru) : "") + extraSystem),
    user: transcript.trim().slice(0, 4000),
    maxTokens: tokensFor(lang, 200),
    json: true,
    model: ANALYSIS_MODEL,
    effort: ANALYSIS_EFFORT,
  });
  let parsed: any = {};
  try { parsed = JSON.parse(out || "{}"); } catch { parsed = {}; }
  const clamp = (v: any) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 6;
    return Math.min(10, Math.max(0, n));
  };
  const lift = (v: number) => (kid ? kidLift10(v) : v);
  return {
    logic: lift(clamp(parsed.logic)),
    eloquence: lift(clamp(parsed.eloquence)),
    tip: typeof parsed.tip === "string" ? parsed.tip : undefined,
  };
}

const NO_LOUDNESS = { ok: false, rms: 0, peak: 0, meanVolumeDb: -Infinity, maxVolumeDb: -Infinity };

/**
 * Transcribe + measure loudness of one upload, in parallel, straight from the
 * original file (no WAV conversion — see speechToTextFast / computeLoudness).
 * Loudness is measured as mono 16 kHz, exactly as after the old conversion.
 */
async function transcribeAndMeasure(raw: Buffer, lang: string | undefined, t: ReturnType<typeof stageTimer>) {
  let sttMs = 0;
  let loudMs = 0;
  const [transcript, loudness] = await Promise.all([
    speechToTextFast(raw, lang).then((s) => { sttMs = t.since(); return s; }),
    computeLoudness(raw, { asSpeechWav: true })
      .catch((err) => {
        console.warn("computeLoudness failed:", err);
        return NO_LOUDNESS;
      })
      .then((l) => { loudMs = t.since(); return l; }),
  ]);
  t.mark("stt+loudness");
  return { transcript: transcript ?? "", loudness, sttMs, loudMs };
}

const JOURNALIST_NAME = "JENNY";
const MAX_QUESTIONS   = 5;
const MAX_SKIPS       = 4;

type Lang = "ru" | "en" | "kk";

function isLang(v: unknown): v is Lang {
  return v === "ru" || v === "en" || v === "kk";
}

function getLang(body: any): Lang {
  return isLang(body?.lang) ? body.lang : "ru";
}

/**
 * Pick a per-language value. Model-facing text may omit `kk` — Kazakh then
 * reuses the English prompt wording (see `withLangDirective`). User-facing
 * strings (fallbacks, labels) must always pass `kk`.
 */
function L<T>(lang: Lang, v: { ru: T; en: T; kk?: T }): T {
  return lang === "kk" ? (v.kk ?? v.en) : v[lang];
}

/**
 * Kazakh output directive. For kk we send the English prompt (same scoring
 * logic as ru/en) and append this so every user-facing string comes back in
 * natural Kazakh and Kazakh speech is judged by Kazakh norms.
 */
const KK_OUTPUT_DIRECTIVE = `

LANGUAGE — KAZAKH (this overrides any earlier instruction about the output language):
- The speaker speaks Kazakh (Cyrillic script). Any transcript or answer you receive is Kazakh speech. Mixing in Russian words is common and natural in Kazakhstan — do not over-penalize it.
- When judging grammar, wording or literacy, apply Kazakh language norms (not Russian or English ones).
- Write EVERY user-facing string in your output (summary, tip, feedback, errors, notes, greeting, questions, strengths, weaknesses, closing, reasons, paragraphs) in natural, modern, warm Kazakh with correct Kazakh letters (ә, ғ, қ, ң, ө, ұ, ү, һ, і). Always address the user with the respectful «сіз» form (сіз, сіздің, сізге; polite imperatives like «айтыңыз», «сөйлеңіз», «дем алыңыз»; possessives like «дауысыңыз»; verb endings like «аласыз», «сөйледіңіз») — never the informal «сен/сенің/саған» or informal imperatives. Keep the tone warm and encouraging, like a caring mentor. Do not calque Russian phrasing.
- Terminology: call Show Time «Сахна уақыты», a tongue twister «тіл бұрауыш» (plural «тіл бұрауыштар»), and the app «қосымша».
- Keep JSON keys and fixed enum values (e.g. "positive", "neutral", "yes", "partial", "off") exactly as specified, in English.`;

/** Append the language directive to a system prompt (no-op for ru/en). */
function withLangDirective(lang: Lang, system: string): string {
  return lang === "kk" ? system + KK_OUTPUT_DIRECTIVE : system;
}

/** Kazakh text costs noticeably more tokens per word — give it headroom. */
function tokensFor(lang: Lang, n: number): number {
  return lang === "kk" ? Math.ceil(n * 1.6) : n;
}

/** Cyrillic (incl. Kazakh-specific letters) + Latin word characters. */
const WORD_SPLIT_RE = /[^a-zа-яёәғқңөұүһі0-9]+/i;

interface InterviewAnswer {
  question:     string;
  transcript:   string;
  grammarScore: number;
  dictionScore: number;
  feedback:     string;
}

interface InterviewSession {
  id:              string;
  topic:           string;
  answers:         InterviewAnswer[];
  totalScore:      number;
  currentQuestion: string;
  questionIndex:   number;
  skipCount:       number;
  createdAt:       number;
  lang:            Lang;
}

interface FinalSummary {
  strengths:  string[];
  weaknesses: string[];
  closing:    string;
}

const SESSIONS_FILE = path.join(process.cwd(), ".local", "interview_sessions.json");

function loadSessions(): Map<string, InterviewSession> {
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      const data = JSON.parse(fs.readFileSync(SESSIONS_FILE, "utf-8"));
      const map = new Map<string, InterviewSession>();
      const cutoff = Date.now() - 2 * 60 * 60 * 1000;
      for (const [k, v] of Object.entries(data)) {
        const s = v as InterviewSession;
        if (s.createdAt >= cutoff) map.set(k, s);
      }
      return map;
    }
  } catch {}
  return new Map();
}

function saveSessions() {
  try {
    const dir = path.dirname(SESSIONS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const obj: Record<string, InterviewSession> = {};
    for (const [k, v] of sessions) obj[k] = v;
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(obj));
  } catch (e) {
    console.warn("Failed to save sessions:", e);
  }
}

setInterval(() => { saveSessions(); }, 30_000);

const sessions = loadSessions();

const INTERVIEW_TOPICS: Record<Lang, string[]> = {
  ru: [
    "Ваша личная жизнь",
    "Ваши мечты и ценности",
    "Люди и отношения в вашей жизни",
    "Счастье и смысл жизни",
    "Жизненный опыт и личные уроки",
    "Ваши амбиции и цели",
    "Детство и воспоминания",
    "Ваши страхи и как вы их преодолеваете",
    "Путешествия и открытия",
    "Творчество и самовыражение",
  ],
  en: [
    "Your personal life",
    "Your dreams and values",
    "People and relationships in your life",
    "Happiness and meaning of life",
    "Life experience and personal lessons",
    "Your ambitions and goals",
    "Childhood and memories",
    "Your fears and how you overcome them",
    "Travel and discoveries",
    "Creativity and self-expression",
  ],
  kk: [
    "Сіздің жеке өміріңіз",
    "Сіздің армандарыңыз бен құндылықтарыңыз",
    "Өміріңіздегі адамдар мен қарым-қатынастар",
    "Бақыт және өмірдің мәні",
    "Өмірлік тәжірибе және жеке сабақтар",
    "Сіздің мақсаттарыңыз бен ұмтылыстарыңыз",
    "Балалық шақ және естеліктер",
    "Сіздің қорқыныштарыңыз және оларды қалай жеңесіз",
    "Саяхат және жаңалықтар",
    "Шығармашылық және өзін-өзі көрсету",
  ],
};

const MAX_DAILY_INTERVIEWS = 2;

function getDailyTopics(lang: Lang): { topics: string[]; dateKey: string } {
  const now = new Date();
  const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) seed = ((seed << 5) - seed + dateKey.charCodeAt(i)) | 0;
  seed = Math.abs(seed);
  const topics = INTERVIEW_TOPICS[lang] ?? INTERVIEW_TOPICS.ru;
  const i1 = seed % topics.length;
  let i2 = (seed * 7 + 3) % topics.length;
  if (i2 === i1) i2 = (i2 + 1) % topics.length;
  return { topics: [topics[i1], topics[i2]], dateKey };
}

function generateSessionId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

async function generateGreeting(topic: string, lang: Lang): Promise<string> {
  const systemPrompt = lang !== "ru"
    ? `You are ${JOURNALIST_NAME}, a warm and professional virtual journalist. Greet the interviewee, introduce yourself by name "${JOURNALIST_NAME}" and announce the interview topic. Be friendly and supportive. 2-3 sentences in English. Plain text, no paragraphs.`
    : `Ты — ${JOURNALIST_NAME}, тёплый и профессиональный виртуальный журналист. Поприветствуй собеседника, представься по имени "${JOURNALIST_NAME}" и объяви тему интервью. Будь дружелюбной и поддерживающей. 2–3 предложения на русском языке. Сплошной текст, без абзацев.`;

  const userPrompt = lang !== "ru"
    ? `Interview topic: "${topic}". Write a greeting.`
    : `Тема интервью: "${topic}". Напиши приветствие.`;

  const fallback = L(lang, {
    en: `Hello! I'm ${JOURNALIST_NAME}, your virtual journalist. Today we'll talk about "${topic}". Glad to meet you — let's begin!`,
    ru: `Здравствуйте! Я ${JOURNALIST_NAME}, ваш виртуальный журналист. Сегодня мы поговорим о теме «${topic}». Рада нашей встрече — давайте начнём!`,
    kk: `Сәлеметсіз бе! Мен ${JOURNALIST_NAME}, сіздің виртуалды журналисіңізбін. Бүгін «${topic}» тақырыбында сөйлесеміз. Танысқаныма қуаныштымын — бастайық!`,
  });

  const out = await chatComplete({ system: withLangDirective(lang, systemPrompt), user: userPrompt, maxTokens: tokensFor(lang, 130) });
  return out || fallback;
}

async function generateInterviewQuestion(
  topic: string,
  questionIndex: number,
  previousAnswers: InterviewAnswer[],
  lang: Lang
): Promise<string> {
  const prevContext =
    previousAnswers.length > 0
      ? (lang !== "ru"
        ? `Conversation so far:\n${previousAnswers.map((a) => `You asked: ${a.question}\nThey answered: ${a.transcript?.trim() || "(they stayed silent)"}`).join("\n\n")}`
        : `Беседа до этого момента:\n${previousAnswers.map((a) => `Вы спросили: ${a.question}\nОни ответили: ${a.transcript?.trim() || "(человек промолчал)"}`).join("\n\n")}`)
      : "";

  // Jenny's personality lives here: she runs a real conversation, not a form —
  // every question builds on what the person actually just said.
  const systemPrompt = lang !== "ru"
    ? `You are ${JOURNALIST_NAME}, a warm, alive and emotionally attuned interviewer. Topic of the conversation: "${topic}". You are NOT running a questionnaire — you are having a real human conversation. Listen closely and let your next question grow out of what the person just said: pick up their exact words, their feelings, a detail they mentioned ("You said your father... tell me more about that"). Keep questions simple, open, human and easy to answer. If they stayed silent or gave a very short answer, gently come at it from an easier, more concrete angle. Ask ONE warm question, one or two sentences. Return ONLY the question text — no preface, no quotation marks.`
    : `Ты — ${JOURNALIST_NAME}, тёплый, живой и эмоционально чуткий интервьюер. Тема беседы: "${topic}". Ты ведёшь НЕ анкету, а настоящий человеческий разговор. Внимательно слушай и строй следующий вопрос на том, что человек только что сказал: подхватывай его слова, чувства, упомянутую деталь («Вы сказали, что ваш отец… расскажите об этом подробнее»). Вопросы простые, открытые, человечные, лёгкие для ответа. Если человек промолчал или ответил очень коротко — мягко зайди с другой, более простой и конкретной стороны. Задай ОДИН тёплый вопрос, одно-два предложения. Верни ТОЛЬКО текст вопроса — без вступлений и без кавычек.`;

  const userPrompt = lang !== "ru"
    ? `${prevContext}\n\nThis is question ${questionIndex + 1} of about ${MAX_QUESTIONS}. Ask your next question — make it follow naturally from their last answer.`
    : `${prevContext}\n\nЭто примерно ${questionIndex + 1}-й вопрос из ${MAX_QUESTIONS}. Задай следующий вопрос — пусть он естественно вытекает из последнего ответа человека.`;

  const fallback = L(lang, {
    en: "What does happiness mean to you?",
    ru: "Что для вас значит счастье?",
    kk: "Сіз үшін бақыт деген не?",
  });

  const out = await chatComplete({ system: withLangDirective(lang, systemPrompt), user: userPrompt, maxTokens: tokensFor(lang, 80) });
  return out || fallback;
}

function getTransition(grammarScore: number, dictionScore: number, lang: Lang): string {
  const score = grammarScore + dictionScore;
  if (lang === "kk") {
    if (score >= 8) {
      const opts = ["Тамаша! Өте мазмұнды жауап.", "Керемет, рахмет! Ойыңыз өте дәл.", "Тамаша жауап, мен әсерлендім."];
      return opts[Math.floor(Math.random() * opts.length)];
    } else if (score >= 5) {
      const opts = ["Жауабыңыз үшін рахмет.", "Қызықты ой, рахмет.", "Жақсы, жалғастырайық."];
      return opts[Math.floor(Math.random() * opts.length)];
    } else {
      const opts = ["Түсінікті, рахмет.", "Жақсы, келесі сұраққа көшейік.", "Рахмет, жалғастырамыз."];
      return opts[Math.floor(Math.random() * opts.length)];
    }
  }
  if (lang === "en") {
    if (score >= 8) {
      const opts = ["Wonderful! A very insightful answer.", "Excellent, thank you! Your thought is very precise.", "Great answer, I'm impressed."];
      return opts[Math.floor(Math.random() * opts.length)];
    } else if (score >= 5) {
      const opts = ["Thank you for your answer.", "Interesting thought, thank you.", "Good, let's continue."];
      return opts[Math.floor(Math.random() * opts.length)];
    } else {
      const opts = ["I see, thank you.", "Okay, let's move to the next question.", "Thank you, let's continue."];
      return opts[Math.floor(Math.random() * opts.length)];
    }
  }
  if (score >= 8) {
    const opts = ["Замечательно! Очень содержательный ответ.", "Прекрасно, спасибо! Ваша мысль очень точная.", "Отличный ответ, я впечатлена."];
    return opts[Math.floor(Math.random() * opts.length)];
  } else if (score >= 5) {
    const opts = ["Спасибо за ваш ответ.", "Интересная мысль, спасибо.", "Хорошо, давайте продолжим."];
    return opts[Math.floor(Math.random() * opts.length)];
  } else {
    const opts = ["Понятно, спасибо.", "Хорошо, переходим к следующему вопросу.", "Спасибо, продолжаем."];
    return opts[Math.floor(Math.random() * opts.length)];
  }
}

interface AnalysisResult {
  grammarScore: number;
  dictionScore: number;
  feedback: string;
  sentiment: "positive" | "negative" | "neutral";
  violated: boolean;
  violationReason: string;
}

async function analyzeAnswer(
  question: string,
  transcript: string,
  topic: string,
  lang: Lang
): Promise<AnalysisResult> {
  const systemPrompt = lang !== "ru"
    ? `You are an expert in oratory and a content moderator. Perform two actions simultaneously:
1. Evaluate the candidate's answer by two criteria (each 0 to 5):
   - grammarScore — grammar, coherence, vocabulary richness
   - dictionScore — clarity, imagery, persuasiveness
   - feedback — one sentence of feedback in English
2. Check moderation:
   - sentiment — "positive" (polite), "negative" (rude), "neutral" (normal)
   - violated — true ONLY if text contains EXPLICIT profanity, direct insults, calls to violence or blatant discrimination. Do NOT flag: rough tone, slang, short answers, irrelevant answers, speech errors, silence, filler words. When in doubt set violated=false.
   - violationReason — reason for violation (empty string if none)
Respond STRICTLY in JSON: {"grammarScore": <0-5>, "dictionScore": <0-5>, "feedback": "<text>", "sentiment": "positive"|"negative"|"neutral", "violated": false|true, "violationReason": ""}`
    : `Ты — эксперт по ораторскому мастерству и модератор контента. Выполни два действия одновременно:
1. Оцени ответ кандидата по двум критериям (каждый от 0 до 5):
   - grammarScore — грамматика, связность, богатство словарного запаса
   - dictionScore — ясность, образность, убедительность
   - feedback — одно предложение обратной связи по-русски
2. Проверь модерацию:
   - sentiment — "positive" (вежливый), "negative" (грубый), "neutral" (обычный)
   - violated — true ТОЛЬКО если текст содержит ЯВНУЮ нецензурную лексику (мат), прямые оскорбления конкретных людей, призывы к насилию или откровенную дискриминацию. НЕ ставь violated=true за: грубоватый тон, сленг, разговорные выражения, короткие ответы, нерелевантные ответы, ошибки речи, молчание, мычание, слова-паразиты. При любом сомнении ставь violated=false.
   - violationReason — причина нарушения (пустая строка если нет)
Отвечай СТРОГО в JSON: {"grammarScore": <0-5>, "dictionScore": <0-5>, "feedback": "<текст>", "sentiment": "positive"|"negative"|"neutral", "violated": false|true, "violationReason": ""}`;

  const topicLabel = lang !== "ru" ? "Topic" : "Тема";
  const questionLabel = lang !== "ru" ? "Question" : "Вопрос";
  const answerLabel = lang !== "ru" ? "Answer" : "Ответ";
  const fallbackFeedback = L(lang, {
    en: "Good answer, keep developing.",
    ru: "Хороший ответ, продолжайте развиваться.",
    kk: "Жақсы жауап, дамуды жалғастырыңыз.",
  });

  const out = await chatComplete({
    system: withLangDirective(lang, systemPrompt),
    user: `${topicLabel}: "${topic}"\n${questionLabel}: ${question}\n${answerLabel}: ${transcript}`,
    maxTokens: tokensFor(lang, 200),
    json: true,
  });
  try {
    const p = JSON.parse(out || "{}");
    return {
      grammarScore: Math.min(5, Math.max(0, Math.round(p.grammarScore ?? 2))),
      dictionScore: Math.min(5, Math.max(0, Math.round(p.dictionScore ?? 2))),
      feedback: p.feedback ?? fallbackFeedback,
      sentiment: ["positive", "negative", "neutral"].includes(p.sentiment) ? p.sentiment : "neutral",
      violated: p.violated === true && typeof p.violationReason === "string" && p.violationReason.trim().length >= 10,
      violationReason: typeof p.violationReason === "string" ? p.violationReason : "",
    };
  } catch {
    return {
      grammarScore: 2, dictionScore: 2,
      feedback: fallbackFeedback,
      sentiment: "neutral", violated: false, violationReason: "",
    };
  }
}

async function generateStructuredSummary(session: InterviewSession): Promise<FinalSummary> {
  const lang = session.lang ?? "ru";
  const answersText = session.answers
    .map((a, i) => lang !== "ru"
      ? `Question ${i + 1}: ${a.question}\nAnswer: ${a.transcript || "(no answer)"}`
      : `Вопрос ${i + 1}: ${a.question}\nОтвет: ${a.transcript || "(нет ответа)"}`)
    .join("\n\n");

  const systemPrompt = lang !== "ru"
    ? `You are ${JOURNALIST_NAME}, a journalist who has finished an interview. Give caring, developmental feedback. Respond STRICTLY in JSON:\n{"strengths": ["strength 1", "strength 2", "strength 3"], "weaknesses": ["growth area 1", "growth area 2"], "closing": "Warm supportive words, 1-2 sentences."}\nExamples of strengths: confident tone, good speech pace, sincerity, clear formulations, openness.\nExamples of growth areas: short answers, long pauses, filler words, uncertain sentence beginnings.\nFormulate carefully and constructively.`
    : `Ты — ${JOURNALIST_NAME}, журналист завершивший интервью. Дай бережную, развивающую обратную связь. Отвечай СТРОГО в JSON:\n{"strengths": ["сильная сторона 1", "сильная сторона 2", "сильная сторона 3"], "weaknesses": ["точка роста 1", "точка роста 2"], "closing": "Тёплые слова поддержки, 1-2 предложения."}\nПримеры сильных сторон: уверенный тон, хорошая скорость речи, искренность, ясные формулировки, открытость.\nПримеры точек роста: короткие ответы, длинные паузы, слова-паразиты, неуверенное начало фразы.\nФормулируй бережно и конструктивно.`;

  const topicLabel = lang !== "ru" ? "Topic" : "Тема";
  const fallbackStrengths = L(lang, {
    en: ["You participated in the interview", "Courage to speak out loud"],
    ru: ["Вы участвовали в интервью", "Смелость говорить вслух"],
    kk: ["Сіз сұхбатқа қатыстыңыз", "Дауыстап сөйлеуге батылдық"],
  });
  const fallbackClosing = L(lang, {
    en: "Thank you for the interview! Great job, keep training.",
    ru: "Спасибо за интервью! Вы молодец, продолжайте тренироваться.",
    kk: "Сұхбат үшін рахмет! Сіз жарайсыз, жаттығуды жалғастырыңыз.",
  });

  const out = await chatComplete({
    system: withLangDirective(lang, systemPrompt),
    user: `${topicLabel}: "${session.topic}"\n\n${answersText}`,
    maxTokens: tokensFor(lang, 350),
    json: true,
  });
  try {
    const p = JSON.parse(out || "{}");
    return {
      strengths:  Array.isArray(p.strengths)  ? p.strengths.slice(0, 4)  : [fallbackStrengths[0]],
      weaknesses: Array.isArray(p.weaknesses) ? p.weaknesses.slice(0, 3) : [],
      closing:    typeof p.closing === "string" ? p.closing : fallbackClosing,
    };
  } catch {
    return {
      strengths:  fallbackStrengths,
      weaknesses: [],
      closing:    fallbackClosing,
    };
  }
}

// ── Interview answer-judge load guard ────────────────────────────────────────
// The AI judge (/api/judge-answer) is a best-effort enhancement worth ~10% of
// the score. To keep the backend alive under load we shed judge requests beyond
// a concurrency cap — the client then falls back to its autonomous score, so
// the game never stalls. (For a multi-instance deploy, back this with Redis.)
let judgeInFlight = 0;
const JUDGE_MAX_INFLIGHT = Number(process.env.JUDGE_MAX_INFLIGHT ?? 40);
// Fast, cheap model for the high-volume judge (override via env).
const JUDGE_MODEL = process.env.JUDGE_MODEL ?? "claude-haiku-4-5-20251001";

// Hidden text-match for Show Time: what fraction of the script's UNIQUE words the
// player actually said. Deterministic and O(unique) via Set membership — capped
// so a very long Show Time script never becomes a heavy computation.
function textCoverage(scriptText: string, transcript: string): number {
  const norm = (s: string) =>
    (s || "").toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-яәғқңөұүһі\s]/gi, " ").replace(/\s+/g, " ").trim();
  const scriptWords = Array.from(new Set(norm(scriptText).split(" ").filter(Boolean))).slice(0, 800);
  if (scriptWords.length === 0) return 0;
  const spoken = new Set(norm(transcript).split(" ").filter(Boolean));
  if (spoken.size === 0) return 0;
  let hit = 0;
  for (const w of scriptWords) if (spoken.has(w)) hit++;
  return hit / scriptWords.length;
}

export async function registerRoutes(app: Express): Promise<Server> {

  // Lightweight health probe. Used by start-expo-dev.ps1 to detect whether the
  // API is already up before spawning another instance. Kept on /api so it works
  // even when this process runs as a pure API server (KS_EXTERNAL_METRO=1) and
  // doesn't serve the web landing page at "/".
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Vocabulary level — synonym checker. Used by the native fallback path of
  // app/vocabulary-level.tsx (a text input — no native STT engine is bundled
  // in this build); web validates synonyms client-side via the SpeechRecognition
  // API and findMatchedSynonym. Normalisation matches the client-side
  // `checkSynonym` exactly so web and native behave the same.
  // Contract:
  //   { transcript: string, synonyms: string[], foundAlready: string[] }
  //   → { matched: string | null, isValid: boolean, alreadyFound: boolean }
  // `alreadyFound` lets the client silently ignore repeats instead of
  // showing a "wrong" feed entry.
  app.post("/api/vocabulary/check-synonym", (req: Request, res: Response) => {
    try {
      const { transcript, synonyms, foundAlready } = req.body ?? {};
      if (
        typeof transcript !== "string" ||
        !Array.isArray(synonyms) ||
        !Array.isArray(foundAlready)
      ) {
        return res
          .status(400)
          .json({ error: "transcript, synonyms[], foundAlready[] required" });
      }
      const normalize = (s: string) =>
        String(s)
          .toLowerCase()
          .trim()
          .replace(/[.,!?]/g, "")
          .replace(/ё/g, "е");
      const cleanInput = normalize(transcript);
      if (!cleanInput) {
        return res.json({ matched: null, isValid: false, alreadyFound: false });
      }
      const normalizedSyns = synonyms.map((s: string) => ({
        raw: s,
        n: normalize(s),
      }));
      const exact = normalizedSyns.find((p) => p.n === cleanInput);
      const partial = !exact
        ? normalizedSyns.find((p) => p.n && cleanInput.includes(p.n))
        : null;
      const matchedRaw = (exact ?? partial)?.raw ?? null;
      const alreadyFound = matchedRaw
        ? foundAlready.map(normalize).includes(normalize(matchedRaw))
        : false;
      return res.json({
        matched: alreadyFound ? null : matchedRaw,
        isValid: !!matchedRaw && !alreadyFound,
        alreadyFound,
      });
    } catch (err) {
      console.error("[vocabulary/check-synonym]", err);
      return res.status(500).json({ error: "internal_error" });
    }
  });

  // Pure transcription endpoint. Used by the honest client-side analyzer
  // (services/speechAnalysis.ts) for warmup / tongue-twister / show-time /
  // reading levels — anything that doesn't need a GPT judgement, just the
  // words the user actually said.
  // Contract: { audioBase64, audioDurationSeconds?, lang? } →
  //   { transcript, audioDurationSeconds, audioRms, audioPeak, audioMeanVolumeDb, audioMaxVolumeDb }.
  // - Duration is sourced from the client (it's the recording timer that
  //   drove the UI); the server echoes it as the single source of truth.
  // - Loudness is computed by ffmpeg's `volumedetect` on the converted WAV
  //   so the analyzer can score volume from the real signal, not duration.
  app.post("/api/transcribe", async (req: Request, res: Response) => {
    try {
      const { audioBase64, audioDurationSeconds } = req.body;
      // Optional: old clients don't send it → auto-detect as before. When
      // present, an ISO-639-1 hint markedly improves accuracy (esp. kk, which
      // auto-detect often mistakes for Russian).
      const sttLang = isLang(req.body?.lang) ? req.body.lang : undefined;
      if (!audioBase64 || typeof audioBase64 !== "string") {
        return res.status(400).json({ error: "audioBase64 required" });
      }
      const durationOut = Number.isFinite(Number(audioDurationSeconds))
        ? Math.max(0, Number(audioDurationSeconds))
        : 0;
      const rawBuffer = Buffer.from(audioBase64, "base64");
      console.log(
        "[transcribe] inBytes=",
        rawBuffer.length,
        " durSec=",
        durationOut,
      );
      if (rawBuffer.length < 200) {
        // Empty / silent buffer (mic blocked, no audio captured). The
        // recording wasn't analyzable, so omit loudness fields entirely
        // — the client falls back to its duration heuristic.
        console.warn(
          "[transcribe] buffer too small (",
          rawBuffer.length,
          "B) — returning empty transcript",
        );
        return res.json({
          transcript: "",
          audioDurationSeconds: durationOut,
          audioRms: null,
          audioPeak: null,
          audioMeanVolumeDb: null,
          audioMaxVolumeDb: null,
        });
      }
      // Transcription and loudness in parallel, both straight from the upload.
      const t = stageTimer();
      const { transcript, loudness, sttMs, loudMs } = await transcribeAndMeasure(rawBuffer, sttLang, t);
      // Interview levels also need logic/eloquence judged from the transcript.
      // Doing it here, in the same request, saves the phone a second round
      // trip (it used to call /api/analyze-interview right after this).
      const lang = getLang(req.body);
      const interview = req.body?.interview === true
        ? await judgeInterviewAnswer(transcript, lang, isKidReq(req.body), genderDirective(req.body, lang)).catch((err) => {
            console.warn("interview judge failed:", err);
            return null;
          })
        : undefined;
      if (interview !== undefined) t.mark("interview");
      t.log("transcribe", `bytes=${rawBuffer.length} dur=${durationOut}s stt=${sttMs}ms loud=${loudMs}ms`);
      saveEvalSample("transcribe", rawBuffer, {
        lang: sttLang ?? null, durationSec: durationOut, transcript, loudness, interview,
      });
      // When loudness analysis failed (ffmpeg crash, non-zero exit, no
      // parseable output) return null so the client falls back to the
      // duration heuristic instead of mistaking the failure for silence.
      // dB anchors are sent as numbers when finite, null for valid silence
      // — JSON doesn't have an Infinity literal.
      const dbOrNull = (v: number) => Number.isFinite(v) ? v : null;
      return res.json({
        transcript: transcript ?? "",
        audioDurationSeconds: durationOut,
        audioRms: loudness.ok ? loudness.rms : null,
        audioPeak: loudness.ok ? loudness.peak : null,
        audioMeanVolumeDb: loudness.ok ? dbOrNull(loudness.meanVolumeDb) : null,
        audioMaxVolumeDb: loudness.ok ? dbOrNull(loudness.maxVolumeDb) : null,
        // Only when asked for (interview levels); null = the judge failed.
        ...(interview !== undefined ? { interview } : {}),
      });
    } catch (err) {
      console.error("transcribe error:", err);
      return res.status(500).json({ error: "Transcription failed" });
    }
  });

  // Jenny's voice. Turns a line of text into natural human-sounding speech.
  // The interview client calls this for the greeting, every question, the
  // reactions and the spoken summary. Returns base64 audio the client plays.
  // NOTE: this consumes paid AI — gate it behind the premium entitlement
  // check (RevenueCat) once payments are wired, before doing real work.
  app.post("/api/tts", async (req: Request, res: Response) => {
    try {
      const { text, voice, instructions } = req.body ?? {};
      if (!text || typeof text !== "string" || !text.trim()) {
        return res.status(400).json({ error: "text required" });
      }
      const { buffer, format } = await synthesizeSpeech(text.trim().slice(0, 2000), {
        voice: voice as JennyVoice | undefined,
        instructions: typeof instructions === "string" ? instructions : undefined,
      });
      return res.json({ audioBase64: buffer.toString("base64"), format });
    } catch (err) {
      console.error("tts error:", err);
      return res.status(500).json({ error: "Speech synthesis failed" });
    }
  });

  // Interview judgement endpoint. Returns logic + eloquence on a 0..10
  // scale plus an optional one-line tip. Called by the analyzer for any
  // levelType whose base type is "interview".
  app.post("/api/analyze-interview", async (req: Request, res: Response) => {
    try {
      const { transcript } = req.body;
      const lang = getLang(req.body);
      const t = stageTimer();
      const result = await judgeInterviewAnswer(transcript, lang, isKidReq(req.body), genderDirective(req.body, lang));
      t.mark("llm");
      t.log("analyze-interview");
      return res.json(result);
    } catch (err) {
      console.error("analyze-interview error:", err);
      return res.status(500).json({ error: "Interview analysis failed" });
    }
  });

  // Interview answer-judge (~10% of the score). Answers TWO questions only:
  //   1) relevance — did the player actually answer THIS question? (primary)
  //   2) competence — how literate / coherent the answer is.
  // Everything else is scored by the client's autonomous mechanism. Under load
  // we return { available:false } so the client uses its autonomous score.
  app.post("/api/judge-answer", async (req: Request, res: Response) => {
    const lang = getLang(req.body);
    const { question, transcript } = req.body ?? {};
    if (!transcript || typeof transcript !== "string" || transcript.trim().length < 4) {
      return res.json({ available: false, reason: "empty" });
    }
    if (judgeInFlight >= JUDGE_MAX_INFLIGHT) {
      return res.status(503).json({ available: false, reason: "overloaded" });
    }
    judgeInFlight++;
    try {
      const system = withLangDirective(lang, lang !== "ru"
        ? `You are a fair but strict interview examiner. You are given a QUESTION and the TRANSCRIPT of a spoken answer. Judge ONLY two things:\n1) relevance (0..10) — how well the answer actually ADDRESSES THIS SPECIFIC QUESTION. This is the priority: 10 = answers it directly and fully; 5 = partial / adjacent; 0 = did not answer / off-topic.\n2) competence (0..10) — how literate and coherent the wording is (logic, precision, range; penalize waffle and fillers).\nIgnore pronunciation and loudness — text only.\nverdict: "yes" | "partial" | "off".\nnote: one short English sentence on what to improve (relevance first).\nReturn STRICTLY JSON: {"relevance":<0-10>,"competence":<0-10>,"verdict":"yes|partial|off","note":"..."}`
        : `Ты — справедливый, но строгий экзаменатор на собеседовании. Тебе дают ВОПРОС и РАСШИФРОВКУ устного ответа. Оцени СТРОГО две вещи:\n1) relevance (0..10) — насколько ответ ПО СУЩЕСТВУ отвечает ИМЕННО НА ЭТОТ вопрос. Это приоритет: 10 = ответил прямо и полно; 5 = частично / рядом; 0 = не ответил / не о том.\n2) competence (0..10) — насколько грамотно и связно построен ответ (логика, точность, богатство речи; штрафуй за воду и слова-паразиты).\nНе оценивай произношение и громкость — только текст.\nverdict: "yes" | "partial" | "off" — ответил ли по теме.\nnote: одна короткая фраза на русском, что улучшить (в первую очередь про соответствие вопросу).\nВерни СТРОГО JSON: {"relevance":<0-10>,"competence":<0-10>,"verdict":"yes|partial|off","note":"..."}`);
      const user = JSON.stringify({
        question: String(question ?? "").slice(0, 600),
        answer: transcript.trim().slice(0, 3000),
      });
      // Prefer the cheap/fast judge model; if the key can't use it, fall back to
      // the default (known-good) model so the judge still works.
      let out: string;
      try {
        out = await chatComplete({ system, user, maxTokens: tokensFor(lang, 160), json: true, model: JUDGE_MODEL });
      } catch (modelErr) {
        console.warn(`judge-answer: model "${JUDGE_MODEL}" failed, retrying with default model:`, (modelErr as any)?.message);
        out = await chatComplete({ system, user, maxTokens: tokensFor(lang, 160), json: true });
      }
      let parsed: any = {};
      try { parsed = JSON.parse(out || "{}"); } catch { parsed = {}; }
      const clamp = (v: any) => {
        const n = Number(v);
        return Number.isFinite(n) ? Math.min(10, Math.max(0, n)) : null;
      };
      const relevance = clamp(parsed.relevance);
      const competence = clamp(parsed.competence);
      if (relevance == null || competence == null) {
        return res.json({ available: false, reason: "parse" });
      }
      const verdict = ["yes", "partial", "off"].includes(parsed.verdict)
        ? parsed.verdict
        : relevance >= 7 ? "yes" : relevance >= 4 ? "partial" : "off";
      return res.json({
        available: true,
        relevance,
        competence,
        verdict,
        note: typeof parsed.note === "string" ? parsed.note.slice(0, 240) : undefined,
      });
    } catch (err) {
      console.error("judge-answer error:", err);
      return res.status(503).json({ available: false, reason: "error" });
    } finally {
      judgeInFlight--;
    }
  });

  // Show Time PAID feedback formatter (speech-engine §7.4). The client sends
  // ONLY metrics + short worst-case quotes (never audio or the full transcript).
  // Claude acts strictly as an EDITOR: it turns numbers into supportive prose,
  // it does NOT analyze. On any failure the client falls back to templates.
  app.post("/api/feedback/showtime", async (req: Request, res: Response) => {
    try {
      const { metrics, worstQuotes, rank } = req.body ?? {};
      // The speech-engine formatter sends `locale`; older callers may send `lang`.
      const lang = getLang({ lang: req.body?.lang ?? req.body?.locale });
      if (!metrics || typeof metrics !== "object") {
        return res.status(400).json({ error: "metrics required" });
      }
      const quotes: string[] = Array.isArray(worstQuotes)
        ? worstQuotes.filter((q: unknown) => typeof q === "string").slice(0, 4)
        : [];
      const systemPrompt = lang !== "ru"
        ? `You are an editor for a speech-training app, NOT an analyzer. You are given already-computed metrics (0..1 unless noted) and up to 4 short quotes. Turn them into exactly 3 short, supportive paragraphs of coaching. Rules: invent NO facts beyond the metrics; name at most ONE growth area; always open with genuine praise; warm, concrete, second person. No lists, no scores, no markdown.`
        : `Ты — редактор приложения для тренировки речи, а НЕ аналитик. Тебе даны уже посчитанные метрики (0..1, если не указано иное) и до 4 коротких цитат. Преврати их РОВНО в 3 коротких поддерживающих абзаца разбора. Правила: не придумывай фактов сверх метрик; называй не больше ОДНОЙ зоны роста; всегда начинай с искренней похвалы; тепло, конкретно, на «ты». Без списков, без баллов, без разметки.`;
      const feedback = await chatComplete({
        system: withLangDirective(lang, systemPrompt),
        user: JSON.stringify({ metrics, worstQuotes: quotes, rank }).slice(0, 4000),
        maxTokens: tokensFor(lang, 500),
      });
      return res.json({ feedback: feedback.trim() });
    } catch (err) {
      console.error("feedback/showtime error:", err);
      return res.status(500).json({ error: "Feedback formatting failed" });
    }
  });

  app.post("/api/analyze-speech", async (req: Request, res: Response) => {
    try {
      const { audioBase64, title, durationSeconds, moduleNumber } = req.body;
      const scriptText: string = typeof req.body.scriptText === "string" ? req.body.scriptText : "";
      const lang = getLang(req.body);
      // Reading levels: the player reads a known poem / speech aloud. Accuracy
      // against the original becomes an extra signal, and the jury leans on
      // expressiveness and loudness.
      const isReading = req.body?.mode === "reading";
      const kid = isKidReq(req.body);
      const sttLang = isLang(req.body?.sttLang) ? req.body.sttLang : isLang(req.body?.lang) ? req.body.lang : undefined;
      if (!audioBase64) return res.status(400).json({ error: "audioBase64 required" });

      const rawBuffer = Buffer.from(audioBase64, "base64");
      // Transcribe and measure loudness at the same time (they used to run
      // one after the other), straight from the upload — no WAV conversion.
      const t = stageTimer();
      const { transcript, loudness: loud, sttMs, loudMs } = await transcribeAndMeasure(
        rawBuffer, sttLang, t,
      );

      const labels = L(lang, {
        en: { diction: "Diction", expressiveness: "Expressiveness", voice: "Voice", confidence: "Confidence" },
        ru: { diction: "Дикция", expressiveness: "Выразительность", voice: "Голос", confidence: "Уверенность" },
        kk: { diction: "Дикция", expressiveness: "Мәнерлілік", voice: "Дауыс", confidence: "Сенімділік" },
      });

      if (!transcript || transcript.trim().length < 8) {
        const silentFeedback = L(lang, {
          en: "We didn't quite hear you. No worries — to pass this level just speak out loud, a little louder and closer to the mic.",
          ru: "Кажется, мы тебя не услышали. Ничего страшного — чтобы пройти уровень, просто говори вслух, чуть увереннее и ближе к микрофону.",
          kk: "Сізді естімей қалдық білем. Ештеңе етпейді — деңгейден өту үшін дауыстап, сәл сенімдірек әрі микрофонға жақынырақ сөйлеңіз.",
        });
        const silentError = L(lang, {
          en: "Speech not detected - microphone didn't pick up voice or speech wasn't delivered.",
          ru: "Речь не обнаружена — микрофон не уловил голос или выступление не было произнесено.",
          kk: "Сөз анықталмады — микрофон дауысты қабылдамады немесе сөз айтылмады.",
        });
        return res.json({
          stars: 0, score: 0, silent: true, transcript: transcript ?? "",
          feedback: silentFeedback,
          categories: {
            diction:        { score: 0, label: labels.diction },
            expressiveness: { score: 0, label: labels.expressiveness },
            voice:          { score: 0, label: labels.voice },
            confidence:     { score: 0, label: labels.confidence },
          },
          metrics: {
            clarity: 0, expressiveness: 0, volume: 0, confidence: 0, tempo: 0, pauses: 0,
          },
          errors: [silentError],
          textMatch: null, wordCount: 0, durationSec: null, readOk: false,
        });
      }

      // --- Real measured signals so scoring is grounded, not guessed ---
      // Acoustic loudness (volume/projection): `loud`, measured above.
      // Speech rate (tempo) and filler density from the transcript + duration.
      const tokens = transcript.toLowerCase().split(WORD_SPLIT_RE).filter(Boolean);
      const wordCount = tokens.length;
      // Hidden Show Time signals: how much of the script was actually read, and
      // whether this counts as a genuine read (not a skip / random noise).
      const textMatch = scriptText.trim().length >= 20 ? textCoverage(scriptText, transcript) : null;
      const readOk = wordCount >= 12 && (textMatch == null || textMatch >= 0.15);
      const FILLERS_RU = ["э", "эм", "ну", "типа", "значит", "вот", "короче", "это", "блин", "как бы", "в общем", "так сказать", "это самое"];
      const FILLERS_EN = ["um", "uh", "like", "basically", "actually", "so", "well", "you know", "i mean", "kinda", "sorta"];
      // Kazakh parasites + the Russian ones Kazakh speakers commonly mix in.
      const FILLERS_KK = ["э", "эм", "ммм", "яғни", "енді", "әлгі", "сосын", "негізі", "мынау", "бәсе", "қысқасы", "былай", "ал енді", "короче", "типа", "вот", "ну", "как бы"];
      const fillerList = L(lang, { ru: FILLERS_RU, en: FILLERS_EN, kk: FILLERS_KK });
      const single = new Set(fillerList.filter((f) => !f.includes(" ")));
      const multi = fillerList.filter((f) => f.includes(" "));
      const lowerText = " " + transcript.toLowerCase() + " ";
      let fillerCount = tokens.filter((t) => single.has(t)).length;
      for (const phrase of multi) fillerCount += lowerText.split(phrase).length - 1;
      const dur = typeof durationSeconds === "number" && durationSeconds > 0 ? durationSeconds : null;
      const wpm = dur ? Math.round(wordCount / (dur / 60)) : null;
      const naLabel = lang !== "ru" ? "not measured" : "не измерено";

      // Translate the raw acoustic loudness into a plain, human-readable level
      // BEFORE handing it to the AI. This keeps scoring grounded in the real
      // measurement while making sure the model never even sees a technical
      // unit (dBFS) it could otherwise echo back to the player.
      const loudnessLevel = (() => {
        if (!loud.ok || !Number.isFinite(loud.meanVolumeDb)) return null;
        if (Number.isFinite(loud.maxVolumeDb) && loud.maxVolumeDb >= -1) return "tooLoud" as const;
        if (loud.meanVolumeDb >= -12) return "loud" as const;
        if (loud.meanVolumeDb >= -20) return "good" as const;
        if (loud.meanVolumeDb >= -30) return "quiet" as const;
        return "tooQuiet" as const;
      })();
      const loudnessText = (() => {
        if (!loudnessLevel) return naLabel;
        const map = lang !== "ru"
          ? { tooLoud: "too loud, the voice is overloaded", loud: "strong, maybe a touch too loud", good: "clear and confident", quiet: "a little quiet", tooQuiet: "barely audible (too quiet)" }
          : { tooLoud: "слишком громко, голос перегружен", loud: "сильно, возможно чуть громко", good: "чисто и уверенно", quiet: "немного тихо", tooQuiet: "почти не слышно (слишком тихо)" };
        return map[loudnessLevel];
      })();

      const accuracyPct = isReading && textMatch != null ? Math.round(textMatch * 100) : null;
      const signals = (lang !== "ru"
        ? `Measured signals (rely on these — do NOT guess volume or tempo):\n- Duration: ${dur ? dur.toFixed(1) + " s" : naLabel}\n- Words: ${wordCount}\n- Speech rate: ${wpm ? wpm + " words/min" : naLabel}\n- Voice loudness: ${loudnessText}\n- Filler words detected: ${fillerCount}`
        : `Измеренные сигналы (опирайся на них — НЕ угадывай громкость и темп):\n- Длительность: ${dur ? dur.toFixed(1) + " c" : naLabel}\n- Слов: ${wordCount}\n- Темп речи: ${wpm ? wpm + " слов/мин" : naLabel}\n- Громкость голоса: ${loudnessText}\n- Слов-паразитов: ${fillerCount}`)
        + (accuracyPct != null
          ? (lang !== "ru"
            ? `\n- Text accuracy (share of the original text actually read): ${accuracyPct}%`
            : `\n- Точность текста (доля оригинала, прочитанная вслух): ${accuracyPct}%`)
          : "");
      // Reading: what matters most is a vivid, well-projected voice.
      const readingDirective = !isReading
        ? ""
        : lang !== "ru"
          ? `\nREADING MODE — the speaker reads a poem or a speech. EXPRESSIVENESS and VOICE (loudness/projection) matter MOST: judge them especially carefully and let them drive "stars". If text accuracy is below 85%, add ONE gentle item to "errors" saying some lines were skipped or said differently (no quotes from the text). Otherwise do not mention accuracy.`
          : `\nРЕЖИМ ЧТЕНИЯ — спикер читает стихотворение или выступление. ГЛАВНОЕ — ВЫРАЗИТЕЛЬНОСТЬ и ГОЛОС (громкость, подача): оценивай их особенно внимательно, именно они определяют "stars". Если точность текста ниже 85% — добавь в "errors" ОДНО мягкое замечание, что часть строк пропущена или сказана иначе (без цитат из текста). Иначе про точность не пиши.`;

      // --- Difficulty-aware leniency ---
      // Early modules are scored gently and warmly (lead with strengths and
      // progress); later modules raise the bar and get more honest — but never
      // harsh. Module number comes from the client (1..67). When it's missing
      // (trainer / free play) we fall back to the balanced middle tier.
      const modNum = typeof moduleNumber === "number" && Number.isFinite(moduleNumber) ? moduleNumber : null;
      const tier: "early" | "mid" | "advanced" =
        modNum == null ? "mid" : modNum <= 10 ? "early" : modNum <= 30 ? "mid" : "advanced";
      const leniencyDirective = (lang !== "ru"
        ? {
            early: `DIFFICULTY — EARLY module: keep the WORDING warm and encouraging, but score HONESTLY — do NOT inflate or round borderline scores up. Reflect exactly how the delivery actually sounded: if a criterion was weak, score it low (1-2 when warranted) and frame the fix as an easy next step. Accuracy in the numbers, kindness only in the tone.`,
            mid: `DIFFICULTY — MID-LEVEL module: keep a warm, balanced tone. Acknowledge what worked, then give one honest, concrete thing to improve. Score fairly — neither inflating nor harsh.`,
            advanced: `DIFFICULTY — ADVANCED module: the speaker is experienced now. Be honest and precise, hold a higher bar and do NOT inflate scores. Stay supportive and respectful — demanding, but never harsh or discouraging.`,
          }
        : {
            early: `СЛОЖНОСТЬ — НАЧАЛЬНЫЙ модуль: держи ФОРМУЛИРОВКИ тёплыми и подбадривающими, но оценивай ЧЕСТНО — НЕ завышай и НЕ округляй пограничные баллы вверх. Отражай ровно то, как реально звучала подача: если критерий слабый — ставь низкий балл (1-2, когда это оправдано) и подавай исправление как лёгкий следующий шаг. Точность в цифрах, доброта только в тоне.`,
            mid: `СЛОЖНОСТЬ — СРЕДНИЙ модуль: держи тёплый, сбалансированный тон. Отметь, что получилось, затем дай одно честное, конкретное улучшение. Оценивай справедливо — без завышения, но и без жёсткости.`,
            advanced: `СЛОЖНОСТЬ — ПРОДВИНУТЫЙ модуль: игрок уже опытный. Будь честным и точным, держи более высокую планку и НЕ завышай баллы. Оставайся поддерживающим и уважительным — требовательно, но никогда не жёстко и не обескураживающе.`,
          })[tier];

      const systemPrompt = lang !== "ru"
        ? `You are a warm, encouraging speech mentor who genuinely believes in the speaker. The speaker is reading a PRE-WRITTEN text aloud — so do NOT judge the text itself: its wording, content, grammar, structure and word choice are NOT graded. Score ONLY how it is VOICED (delivery) on 6 criteria (each 1-5), using the transcription for pacing/fillers AND the measured signals (do not guess volume/tempo — rely on the data):\n1. diction — articulation & intelligibility; lower it for mumbled/garbled/cut-off words.\n2. expressiveness — VOCAL expressiveness: intonation variety, emphasis, emotional colour in the VOICE (not the text's content).\n3. voice — loudness & projection. Use the measured "Voice loudness" level: "clear and confident" = strong (4-5); "a little quiet" or "barely audible" = weak (1-2); "too loud, the voice is overloaded" also loses points.\n4. confidence — steady, firm voice without hesitation; many fillers/false starts lower it.\n5. tempo — from speech rate: a comfortable conversational pace (~110-150 words/min) is best (4-5); racing through (>180) or dragging (<90) lowers it. If rate not measured, judge from phrasing.\n6. pauses — meaningful pauses are good; frequent fillers/hesitation are not (use the filler count).\nCalibration: 5 = experienced speaker, 3 = average, 1 = serious problems. Be honest, but kind — lead with what went well, then gently point to one thing to grow.\nstars: 1 if average < 2.5; 2 if 2.5-3.9; 3 if >= 4.0.\n${leniencyDirective}\nTONE — THIS IS CRITICAL:\n- Write "summary", "tip" and "errors" like a warm human mentor talking to a friend, NEVER like a technical analyzer. The speaker should finish feeling encouraged and motivated, not criticized.\n- NEVER use technical terms or units. Forbidden: dBFS, decibels, dB, clipping, overload, signal, amplitude, frequency, and bare numbers with units. Turn every issue into plain, caring language. For example:\n  • too loud / overloaded → "your voice sounds too loud and a little strained — try speaking a touch softer"\n  • too quiet / barely audible → "you're hard to hear — speak up a bit, with more confidence"\n  • mumbling → "some words blur together — open your mouth a little more and they'll land"\n  • rushing → "you're speeding up a little — give your words room to breathe"\n- "summary", "tip" and "errors" must be about DELIVERY only (mumbling, rushing, monotone, too quiet, fillers) — NEVER about the wording or content of the text.\nReturn STRICTLY JSON: {"stars":<1|2|3>,"diction":<1-5>,"expressiveness":<1-5>,"voice":<1-5>,"confidence":<1-5>,"tempo":<1-5>,"pauses":<1-5>,"summary":"<one warm sentence about delivery>","tip":"<one concrete, kind delivery tip for the weakest criterion>","errors":["<delivery issue in plain, supportive words>", ...]}`
        : `Ты — тёплый, поддерживающий наставник по речи, который искренне верит в говорящего. Спикер читает вслух ЗАГОТОВЛЕННЫЙ текст — поэтому НЕ оценивай сам текст: его слова, содержание, грамматику, структуру и формулировки НЕ суди. Оценивай ТОЛЬКО то, как это ОЗВУЧЕНО (подачу), по 6 критериям (каждый 1-5), используя транскрипцию для темпа/слов-паразитов И измеренные сигналы (НЕ угадывай громкость/темп — опирайся на данные):\n1. diction — Дикция: чёткость и разборчивость; снижай за смазанные/оборванные слова.\n2. expressiveness — ВОКАЛЬНАЯ выразительность: интонационное разнообразие, акценты, эмоциональная окраска ГОЛОСА (не содержание текста).\n3. voice — Голос/громкость: опирайся на измеренный уровень «Громкость голоса»: «чисто и уверенно» = сильно (4-5); «немного тихо» или «почти не слышно» = слабо (1-2); «слишком громко, голос перегружен» тоже минус.\n4. confidence — Уверенность: ровный, твёрдый голос без колебаний; много слов-паразитов и оговорок снижают балл.\n5. tempo — Темп: по скорости речи: спокойный разговорный темп (~110-150 слов/мин) — лучше всего (4-5); тараторит (>180) или тянет (<90) — ниже. Если скорость не измерена — оцени по построению фраз.\n6. pauses — Паузы: осмысленные паузы хорошо; частые запинки/слова-паразиты плохо (учитывай число слов-паразитов).\nКалибровка: 5 = опытный спикер, 3 = средне, 1 = серьёзные проблемы. Будь честным, но добрым — сначала отметь, что получилось, потом мягко подскажи одно, над чем поработать.\nstars: 1 если средний < 2.5; 2 если 2.5-3.9; 3 если >= 4.0.\n${leniencyDirective}\nТОН — ЭТО КРИТИЧЕСКИ ВАЖНО:\n- Пиши "summary", "tip" и "errors" как тёплый живой наставник, говорящий с другом, НИКОГДА как технический анализатор. После обратной связи игрок должен чувствовать поддержку и желание продолжать, а не критику.\n- НИКОГДА не используй технические термины и единицы. Запрещено: dBFS, децибелы, дБ, клиппинг, перегруз, сигнал, амплитуда, частота и голые числа с единицами. Переводи каждую проблему на простой, тёплый язык. Например:\n  • слишком громко / перегруз → «твой голос звучит слишком громко и немного напряжённо — попробуй говорить чуть мягче»\n  • слишком тихо / почти не слышно → «тебя почти не слышно — говори увереннее и чуть громче»\n  • смазанность → «некоторые слова сливаются — открывай рот чуть шире, и они зазвучат чётко»\n  • спешка → «ты немного ускоряешься — дай словам пространство, не торопись»\n- "summary", "tip" и "errors" — ТОЛЬКО про подачу голосом (смазанность, спешка, монотонность, тихо, слова-паразиты), НИКОГДА про слова или содержание текста.\nВерни СТРОГО JSON: {"stars":<1|2|3>,"diction":<1-5>,"expressiveness":<1-5>,"voice":<1-5>,"confidence":<1-5>,"tempo":<1-5>,"pauses":<1-5>,"summary":"<одно тёплое предложение про подачу>","tip":"<один конкретный, добрый совет по подаче для самого слабого критерия>","errors":["<проблема подачи простыми, поддерживающими словами>", ...]}`;

      const topicLabel = lang !== "ru" ? "Speech topic" : "Тема выступления";
      const transcriptLabel = lang !== "ru" ? "Transcription" : "Транскрипция";
      const fallbackSummary = L(lang, {
        en: "Good performance!",
        ru: "Хорошее выступление!",
        kk: "Жақсы сөйледіңіз!",
      });

      const out = await chatComplete({
        system: withLangDirective(lang, systemPrompt + readingDirective + (kid ? (lang !== "ru" ? KID_DIRECTIVE.en : KID_DIRECTIVE.ru) : "") + genderDirective(req.body, lang)),
        user: `${topicLabel}: "${title ?? (lang !== "ru" ? "public speech" : "публичное выступление")}"\n\n${signals}\n\n${transcriptLabel}:\n${transcript}`,
        maxTokens: tokensFor(lang, 400),
        json: true,
        model: ANALYSIS_MODEL,
        effort: ANALYSIS_EFFORT,
      });
      t.mark("llm");
      t.log("analyze-speech", `bytes=${rawBuffer.length} stt=${sttMs}ms loud=${loudMs}ms lang=${lang}`);

      let parsed: any = {};
      try { parsed = JSON.parse(out || "{}"); } catch { parsed = {}; }
      saveEvalSample("analyze-speech", rawBuffer, {
        lang, title: title ?? null, moduleNumber: moduleNumber ?? null, durationSec: dur,
        scriptText, transcript, loudness: loud, signals, result: parsed,
      });

      let stars = Math.min(3, Math.max(1, Math.round(parsed.stars ?? 2))) as 1 | 2 | 3;
      const scoreMap: Record<1 | 2 | 3, number> = { 1: 4, 2: 7, 3: 10 };

      const clamp = (v: any) => {
        const n = Math.min(5, Math.max(1, Math.round(v ?? 3)));
        return kid ? kidLift5(n) : n;
      };
      const dictionScore        = clamp(parsed.diction);
      const expressivenessScore = clamp(parsed.expressiveness);
      const voiceScore          = clamp(parsed.voice);
      const confidenceScore     = clamp(parsed.confidence);
      const tempoScore          = clamp(parsed.tempo);
      const pausesScore         = clamp(parsed.pauses);
      if (kid) {
        // stars follow the lifted criteria; a child never gets a single star
        const avg = (dictionScore + expressivenessScore + voiceScore + confidenceScore + tempoScore + pausesScore) / 6;
        stars = avg >= 3.8 ? 3 : 2;
      }

      return res.json({
        stars, score: scoreMap[stars], silent: false, transcript,
        feedback: parsed.summary ?? fallbackSummary,
        categories: {
          diction:        { score: dictionScore,        label: labels.diction },
          expressiveness: { score: expressivenessScore, label: labels.expressiveness },
          voice:          { score: voiceScore,          label: labels.voice },
          confidence:     { score: confidenceScore,     label: labels.confidence },
        },
        // Per-metric weakness scores (1-5) keyed by the canonical metric name
        // used by RankUpScreen tips. Tempo and pauses are derived only from
        // the full AI evaluation, so they live here rather than in `categories`.
        metrics: {
          clarity:        dictionScore,
          expressiveness: expressivenessScore,
          volume:         voiceScore,
          confidence:     confidenceScore,
          tempo:          tempoScore,
          pauses:         pausesScore,
        },
        errors: Array.isArray(parsed.errors) ? parsed.errors.slice(0, kid ? 1 : 5) : [],
        tip: typeof parsed.tip === "string" ? parsed.tip : undefined,
        // Hidden Show Time tolerance signals (transcript is NOT surfaced).
        textMatch,
        wordCount,
        durationSec: dur,
        readOk,
      });
    } catch (err) {
      console.error("analyze-speech error:", err);
      return res.status(500).json({ error: "Analysis failed" });
    }
  });

  app.get("/api/interview/daily-plan", (req: Request, res: Response) => {
    const lang: Lang = isLang(req.query.lang) ? req.query.lang : "ru";
    const { topics, dateKey } = getDailyTopics(lang);
    return res.json({ topics, dateKey, maxDaily: MAX_DAILY_INTERVIEWS });
  });

  app.post("/api/interview/start", async (req: Request, res: Response) => {
    try {
      const lang = getLang(req.body);
      const { topicIndex } = req.body || {};
      const { topics } = getDailyTopics(lang);
      const topic = typeof topicIndex === "number" && topicIndex >= 0 && topicIndex < topics.length
        ? topics[topicIndex]
        : topics[Math.floor(Math.random() * topics.length)];
      const sessionId = generateSessionId();

      const [greeting, question] = await Promise.all([
        generateGreeting(topic, lang),
        generateInterviewQuestion(topic, 0, [], lang),
      ]);

      const session: InterviewSession = {
        id: sessionId, topic, answers: [], totalScore: 0,
        currentQuestion: question, questionIndex: 0, skipCount: 0,
        createdAt: Date.now(), lang,
      };
      sessions.set(sessionId, session);

      const cutoff = Date.now() - 2 * 60 * 60 * 1000;
      for (const [id, s] of sessions) {
        if (s.createdAt < cutoff) sessions.delete(id);
      }
      saveSessions();

      return res.json({ sessionId, topic, greeting, question });
    } catch (err) {
      console.error("interview/start error:", err);
      return res.status(500).json({ error: "Failed to start session" });
    }
  });

  app.post("/api/interview/answer", async (req: Request, res: Response) => {
    try {
      const { sessionId, audioBase64 } = req.body;
      if (!sessionId || !audioBase64) {
        return res.status(400).json({ error: "sessionId and audioBase64 required" });
      }
      const session = sessions.get(sessionId);
      if (!session) {
        console.warn(`[answer] Session not found: ${sessionId}, active sessions: ${sessions.size}`);
        return res.status(404).json({ error: "Session not found" });
      }
      const lang = session.lang ?? "ru";
      console.log(`[answer] session=${sessionId} q=${session.questionIndex + 1}/${MAX_QUESTIONS}`);

      const rawBuffer = Buffer.from(audioBase64, "base64");
      const t = stageTimer();
      const transcript = await speechToTextFast(rawBuffer, lang);
      t.mark("stt");
      t.log("interview/answer", `bytes=${rawBuffer.length}`);

      if (!transcript || transcript.trim().length < 3) {
        const emptyFeedback = L(lang, {
          en: "Answer not recognized. Speak more clearly and closer to the microphone.",
          ru: "Ответ не распознан. Говорите чётче и ближе к микрофону.",
          kk: "Жауап танылмады. Анығырақ әрі микрофонға жақынырақ сөйлеңіз.",
        });
        const emptyTransition = L(lang, {
          en: "It seems you weren't heard. Shall we try again?",
          ru: "Кажется, вас не было слышно. Попробуем ещё раз?",
          kk: "Сізді естімей қалдым білем. Тағы байқап көрейік пе?",
        });
        return res.json({
          transcript: "", grammarScore: 0, dictionScore: 0,
          feedback: emptyFeedback,
          transition: emptyTransition,
          totalScore: session.totalScore,
          finished: false, nextQuestion: session.currentQuestion, summary: null,
          topic: session.topic, sentiment: "neutral", terminated: false,
        });
      }

      const { grammarScore, dictionScore, feedback, sentiment, violated, violationReason } =
        await analyzeAnswer(session.currentQuestion, transcript, session.topic, lang);

      if (violated) {
        const violationFeedback = L(lang, {
          en: "Platform rules violation.",
          ru: "Нарушение правил платформы.",
          kk: "Платформа ережесі бұзылды.",
        });
        return res.json({
          transcript, grammarScore: 0, dictionScore: 0,
          feedback: violationReason || violationFeedback,
          transition: "", totalScore: session.totalScore,
          finished: true, terminated: true, sentiment: "negative",
          nextQuestion: "", summary: null, topic: session.topic,
        });
      }

      const transition = getTransition(grammarScore, dictionScore, lang);

      session.answers.push({ question: session.currentQuestion, transcript, grammarScore, dictionScore, feedback });
      session.totalScore += grammarScore + dictionScore;
      session.questionIndex++;

      const finished = session.questionIndex >= MAX_QUESTIONS;
      let nextQuestion = "";
      let summary: FinalSummary | null = null;

      if (finished) {
        summary = await generateStructuredSummary(session);
      } else {
        nextQuestion = await generateInterviewQuestion(session.topic, session.questionIndex, session.answers, lang);
        session.currentQuestion = nextQuestion;
      }
      saveSessions();

      return res.json({
        transcript, grammarScore, dictionScore, feedback, transition,
        totalScore: session.totalScore, finished, nextQuestion, summary,
        topic: session.topic, sentiment, terminated: false,
      });
    } catch (err) {
      console.error("interview/answer error:", err);
      return res.status(500).json({ error: "Failed to process answer" });
    }
  });

  app.post("/api/interview/skip", async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.body;
      if (!sessionId) return res.status(400).json({ error: "sessionId required" });

      const session = sessions.get(sessionId);
      if (!session) return res.status(404).json({ error: "Session not found" });

      const lang = session.lang ?? "ru";
      session.skipCount++;

      if (session.skipCount >= MAX_SKIPS) {
        const summary = await generateStructuredSummary(session);
        const endMsg = L(lang, {
          en: "It seems like it's hard to engage today - that's okay. Let's wrap up the interview here. You still did great for trying!",
          ru: "Похоже, сегодня вам непросто включиться в диалог — это нормально. Давайте завершим интервью на этом этапе. Вы всё равно молодец, что попробовали!",
          kk: "Бүгін әңгімеге қосылу оңай болмай тұрған сияқты — бұл қалыпты жағдай. Сұхбатты осы жерде аяқтайық. Бәрібір байқап көргеніңіз үшін жарайсыз!",
        });
        saveSessions();
        return res.json({
          nextQuestion: "", skipCount: session.skipCount, ended: true,
          endingMessage: endMsg,
          summary,
        });
      }

      const nextQuestion = await generateInterviewQuestion(session.topic, session.questionIndex, session.answers, lang);
      session.currentQuestion = nextQuestion;
      saveSessions();

      return res.json({
        nextQuestion, skipCount: session.skipCount, ended: false,
        endingMessage: "", summary: null,
      });
    } catch (err) {
      console.error("interview/skip error:", err);
      return res.status(500).json({ error: "Failed to skip question" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
