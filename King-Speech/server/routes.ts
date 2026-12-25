import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import * as fs from "node:fs";
import { spawnSync } from "node:child_process";
import * as path from "node:path";
import { speechToTextFast, computeLoudness, detectAudioFormat, STT_MODEL, type AudioLoudness } from "./audio";
import { chatComplete, CLAUDE_MODEL } from "./llm";
import { analyzeOscarDeep, levelKindOf } from "./oscarDeep";
import { parseToastRequest, writeToast } from "./toastWriter";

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

const NO_LOUDNESS: AudioLoudness = { ok: false, rms: 0, peak: 0, meanVolumeDb: -Infinity, maxVolumeDb: -Infinity };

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

const hasFfmpeg = (() => {
  try { return spawnSync("ffmpeg", ["-version"]).status === 0; } catch { return false; }
})();

export async function registerRoutes(app: Express): Promise<Server> {

  // Lightweight health probe. Used by start-expo-dev.ps1 to detect whether the
  // API is already up before spawning another instance. Kept on /api so it works
  // even when this process runs as a pure API server (KS_EXTERNAL_METRO=1) and
  // doesn't serve the web landing page at "/".
  app.get("/api/health", (_req: Request, res: Response) => {
    // presence only, never values: lets you check a deploy in the browser
    res.json({ ok: true, anthropic: !!process.env.ANTHROPIC_API_KEY, openai: !!(process.env.OPENAI_API_KEY || process.env.AI_INTEGRATIONS_OPENAI_API_KEY), ffmpeg: hasFfmpeg });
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

  // Interview: a hint for THIS question — how to build and phrase the answer
  // (structure, what to mention, an opening line), never a ready answer.
  // Cached per question+lang in memory; on any failure the client shows its
  // generic hint.
  const hintCache = new Map<string, { title: string; body: string }>();
  app.post("/api/answer-hint", async (req: Request, res: Response) => {
    const lang = getLang(req.body);
    const question = String(req.body?.question ?? "").trim().slice(0, 600);
    if (question.length < 4) return res.json({ available: false, reason: "empty" });
    const key = lang + "|" + question.toLowerCase();
    const hit = hintCache.get(key);
    if (hit) return res.json({ available: true, ...hit });
    if (judgeInFlight >= JUDGE_MAX_INFLIGHT) return res.status(503).json({ available: false, reason: "overloaded" });
    judgeInFlight++;
    try {
      const system = withLangDirective(lang, lang === "ru"
        ? "Ты — коуч по публичным выступлениям. Игрок должен устно ответить на вопрос собеседования. Дай СОВЕТ, как построить ответ именно на этот вопрос: с чего начать, какую структуру взять, что конкретно упомянуть, чего избегать. НЕ давай готовый ответ и не отвечай за игрока. Можно предложить одну начальную фразу-заготовку в кавычках «…». Обращайся на «ты». title — 2–5 слов (суть совета), body — 2–3 коротких предложения, до 280 символов. Верни СТРОГО JSON: {\"title\":\"...\",\"body\":\"...\"}"
        : lang === "kk"
          ? "Сіз — шешендік өнер коучысыз. Ойыншы сұхбат сұрағына ауызша жауап беруі керек. Дәл осы сұраққа жауапты қалай құруға КЕҢЕС беріңіз: неден бастау, қандай құрылым, нақты не айту, неден аулақ болу. Дайын жауап БЕРМЕҢІЗ. Тырнақшаға «…» алынған бір бастау сөйлемін ұсынуға болады. «Сіз» деп сөйлеңіз. title — 2–5 сөз, body — 2–3 қысқа сөйлем, 280 таңбаға дейін. Тек JSON қайтарыңыз: {\"title\":\"...\",\"body\":\"...\"}"
          : "You are a public-speaking coach. The player must answer an interview question aloud. Give ADVICE on how to build the answer to THIS question: how to open, what structure to use, what to mention, what to avoid. Do NOT give a ready answer. You may suggest one opening line in quotes. title — 2–5 words, body — 2–3 short sentences, up to 280 chars. Return STRICTLY JSON: {\"title\":\"...\",\"body\":\"...\"}");
      let out: string;
      try {
        out = await chatComplete({ system, user: question, maxTokens: tokensFor(lang, 220), json: true, model: JUDGE_MODEL });
      } catch {
        out = await chatComplete({ system, user: question, maxTokens: tokensFor(lang, 220), json: true });
      }
      let parsed: any = {};
      try { parsed = JSON.parse(out || "{}"); } catch { parsed = {}; }
      const title = typeof parsed.title === "string" ? parsed.title.trim().slice(0, 60) : "";
      const body = typeof parsed.body === "string" ? parsed.body.trim().slice(0, 400) : "";
      if (!title || !body) return res.json({ available: false, reason: "parse" });
      if (hintCache.size > 2000) hintCache.clear();
      hintCache.set(key, { title, body });
      return res.json({ available: true, title, body });
    } catch (err) {
      console.error("answer-hint error:", err);
      return res.status(503).json({ available: false, reason: "error" });
    } finally {
      judgeInFlight--;
    }
  });

  // Show Time PAID feedback formatter (speech-engine §7.4). The client sends
  // ONLY metrics + short worst-case quotes (never audio or the full transcript).
  // Claude acts strictly as an EDITOR: it turns numbers into supportive prose,
  // it does NOT analyze. On any failure the client falls back to templates.
  // Oscar v6.7 (Royal / Emperor): the deep review of one level's takes —
  // loudness + pitch over time from the real wave, word timestamps, fillers,
  // a timeline of breaks / quiet spots / wobbles / pauses, tips and drills.
  // Contract: { clips: [{ audioBase64, label, text? }] (1..8), lang, kind,
  //   ageGroup?, gender? } → OscarReport (server/oscarDeep.ts).
  // «Авторский тост»: Claude writes / rewrites a toast (server/toastWriter.ts).
  // The free-plan limit (7 toasts) is counted on the device.
  let toastInFlight = 0;
  app.post("/api/toast/write", async (req: Request, res: Response) => {
    const r = parseToastRequest(req.body, getLang(req.body));
    if (!r) return res.status(400).json({ error: "occasion" });
    if (toastInFlight >= 12) return res.status(503).json({ error: "overloaded" });
    toastInFlight++;
    try {
      return res.json(await writeToast(r));
    } catch (err) {
      console.error("toast/write error:", err);
      return res.status(503).json({ error: "failed" });
    } finally {
      toastInFlight--;
    }
  });

  app.post("/api/oscar/deep", async (req: Request, res: Response) => {
    try {
      const lang = getLang(req.body);
      const raw = Array.isArray(req.body?.clips) ? req.body.clips : [];
      const clips = raw
        .filter((c: any) => c && typeof c.audioBase64 === "string" && c.audioBase64.length > 300)
        .slice(0, 8)
        .map((c: any, i: number) => ({
          audio: Buffer.from(c.audioBase64, "base64"),
          label: typeof c.label === "string" ? c.label.slice(0, 80) : String(i + 1),
          text: typeof c.text === "string" ? c.text.slice(0, 2000) : undefined,
        }));
      if (!clips.length) return res.status(400).json({ error: "clips required" });
      const t = stageTimer();
      const report = await analyzeOscarDeep({
        clips,
        lang,
        kind: levelKindOf(req.body?.kind),
        kid: isKidReq(req.body),
        gender: typeof req.body?.gender === "string" ? req.body.gender : undefined,
      });
      t.mark("deep");
      t.log("oscar-deep", `clips=${clips.length} events=${report.events.length}`);
      return res.json(report);
    } catch (err) {
      console.error("oscar/deep error:", err);
      return res.status(500).json({ error: "Deep analysis failed" });
    }
  });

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
      // Dec 2026: judged on the speech-gated loudness (pauses excluded). The
      // plain file mean is dragged down by every pause, which made almost
      // every take read as "quiet" and every tip about volume.
      const loudnessLevel = (() => {
        if (!loud.ok || !Number.isFinite(loud.meanVolumeDb)) return null;
        if (Number.isFinite(loud.maxVolumeDb) && loud.maxVolumeDb >= -0.5 && (loud.speechLufs ?? loud.meanVolumeDb) >= -16) return "tooLoud" as const;
        if (typeof loud.speechLufs === "number") {
          if (loud.speechLufs >= -12) return "loud" as const;
          if (loud.speechLufs >= -31) return "good" as const;
          if (loud.speechLufs >= -40) return "quiet" as const;
          return "tooQuiet" as const;
        }
        if (loud.meanVolumeDb >= -12) return "loud" as const;
        if (loud.meanVolumeDb >= -27) return "good" as const;
        if (loud.meanVolumeDb >= -37) return "quiet" as const;
        return "tooQuiet" as const;
      })();

      // Where in the take it was weak — measured, not guessed.
      //  • fade: the voice in the last third vs the first third
      //  • long pauses inside the speech (leading/trailing silence ignored)
      const profile = (() => {
        const m = (loud.momentary ?? []).filter((v) => v > -60);
        let fade: "fades" | "grows" | "steady" | null = null;
        if (m.length >= 30) {
          const third = Math.floor(m.length / 3);
          const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
          const diff = avg(m.slice(-third)) - avg(m.slice(0, third));
          fade = diff <= -5 ? "fades" : diff >= 5 ? "grows" : "steady";
        }
        const total = dur ?? 0;
        const inner = (loud.pauses ?? []).filter((p) => p.start > 0.8 && (!total || p.start + p.dur < total - 0.8));
        const longPauses = inner.filter((p) => p.dur >= 1.5);
        const longest = longPauses.reduce((mx, p) => Math.max(mx, p.dur), 0);
        const where = (t: number) => (!total ? null : t < total / 3 ? "start" : t < (2 * total) / 3 ? "middle" : "end");
        return { fade, longPauses: longPauses.length, longest, firstLongAt: longPauses[0] ? where(longPauses[0].start) : null };
      })();
      const loudnessText = (() => {
        if (!loudnessLevel) return naLabel;
        const map = lang !== "ru"
          ? { tooLoud: "too loud, the voice is overloaded", loud: "strong, maybe a touch too loud", good: "clear and confident", quiet: "a little quiet", tooQuiet: "barely audible (too quiet)" }
          : { tooLoud: "слишком громко, голос перегружен", loud: "сильно, возможно чуть громко", good: "чисто и уверенно", quiet: "немного тихо", tooQuiet: "почти не слышно (слишком тихо)" };
        return map[loudnessLevel];
      })();

      const accuracyPct = textMatch != null ? Math.round(textMatch * 100) : null;
      const placeWord = (w: string | null) =>
        w == null ? "" : lang !== "ru" ? ` (first one near the ${w})` : ` (первая — ${w === "start" ? "в начале" : w === "middle" ? "в середине" : "ближе к концу"})`;
      const fadeText = profile.fade == null
        ? naLabel
        : lang !== "ru"
          ? { fades: "noticeably fades towards the end", grows: "gets stronger towards the end", steady: "steady from start to end" }[profile.fade]
          : { fades: "заметно затихает к концу", grows: "к концу становится сильнее", steady: "ровный от начала до конца" }[profile.fade];
      const paceText = wpm == null
        ? naLabel
        : lang !== "ru"
          ? (wpm > 175 ? "racing — too fast" : wpm > 155 ? "a bit fast" : wpm < 90 ? "slow, dragging" : "comfortable")
          : (wpm > 175 ? "тараторит — слишком быстро" : wpm > 155 ? "немного быстро" : wpm < 90 ? "медленно, затянуто" : "комфортный");
      const profileLines = lang !== "ru"
        ? `\n- Pace verdict: ${paceText}\n- Voice across the take: ${fadeText}\n- Long pauses (1.5 s+) inside the speech: ${profile.longPauses}${profile.longPauses ? placeWord(profile.firstLongAt) : ""}`
        : `\n- Оценка темпа: ${paceText}\n- Голос по ходу выступления: ${fadeText}\n- Длинных пауз (1.5 c+) внутри речи: ${profile.longPauses}${profile.longPauses ? placeWord(profile.firstLongAt) : ""}`;
      const signals = (lang !== "ru"
        ? `Measured signals (rely on these — do NOT guess volume or tempo):\n- Duration: ${dur ? dur.toFixed(1) + " s" : naLabel}\n- Words: ${wordCount}\n- Speech rate: ${wpm ? wpm + " words/min" : naLabel}\n- Voice loudness: ${loudnessText}\n- Filler words detected: ${fillerCount}`
        : `Измеренные сигналы (опирайся на них — НЕ угадывай громкость и темп):\n- Длительность: ${dur ? dur.toFixed(1) + " c" : naLabel}\n- Слов: ${wordCount}\n- Темп речи: ${wpm ? wpm + " слов/мин" : naLabel}\n- Громкость голоса: ${loudnessText}\n- Слов-паразитов: ${fillerCount}`)
        + profileLines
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
        ? `You are a warm, encouraging speech mentor who genuinely believes in the speaker. The speaker is reading a PRE-WRITTEN text aloud — so do NOT judge the text itself: its wording, content, grammar, structure and word choice are NOT graded. Score ONLY how it is VOICED (delivery) on 6 criteria (each 1-5), using the transcription for pacing/fillers AND the measured signals (do not guess volume/tempo — rely on the data):\n1. diction — articulation & intelligibility; lower it for mumbled/garbled/cut-off words.\n2. expressiveness — VOCAL expressiveness: intonation variety, emphasis, emotional colour in the VOICE (not the text's content).\n3. voice — loudness & projection. Use the measured "Voice loudness" level: "clear and confident" = strong (4-5); "a little quiet" or "barely audible" = weak (1-2); "too loud, the voice is overloaded" also loses points.\n4. confidence — steady, firm voice without hesitation; many fillers/false starts lower it. Rushing is a sign of nerves: if the pace verdict is "a bit fast" confidence is at most 3, if "racing" at most 2.\n5. tempo — from speech rate: a comfortable conversational pace (~110-150 words/min) is best (4-5); racing through (>180) or dragging (<90) lowers it. If rate not measured, judge from phrasing.\n6. pauses — meaningful pauses are good; frequent fillers/hesitation are not (use the filler count).\nCalibration: 5 = experienced speaker, 3 = average, 1 = serious problems. Be honest, but kind — lead with what went well, then gently point to one thing to grow.\nstars: 1 if average < 2.5; 2 if 2.5-3.9; 3 if >= 4.0.\n${leniencyDirective}\nTONE — THIS IS CRITICAL:\n- Write "summary", "tip" and "errors" like a warm human mentor talking to a friend, NEVER like a technical analyzer. The speaker should finish feeling encouraged and motivated, not criticized.\n- NEVER use technical terms or units. Forbidden: dBFS, decibels, dB, clipping, overload, signal, amplitude, frequency, and bare numbers with units. Turn every issue into plain, caring language. For example:\n  • too loud / overloaded → "your voice sounds too loud and a little strained — try speaking a touch softer"\n  • too quiet / barely audible → "you're hard to hear — speak up a bit, with more confidence"\n  • mumbling → "some words blur together — open your mouth a little more and they'll land"\n  • rushing → "you're speeding up a little — give your words room to breathe"\n- "summary", "tip" and "errors" must be about DELIVERY only (mumbling, rushing, monotone, too quiet, fillers) — NEVER about the wording or content of the text.\nReturn STRICTLY JSON: {"stars":<1|2|3>,"diction":<1-5>,"expressiveness":<1-5>,"voice":<1-5>,"confidence":<1-5>,"tempo":<1-5>,"pauses":<1-5>,"summary":"<one warm sentence about delivery>","tip":"<one concrete, kind delivery tip for the weakest criterion>","errors":["<delivery issue in plain, supportive words>", ...]}\nFEEDBACK MUST BE SPECIFIC TO THIS TAKE:\n- "tip" targets the LOWEST-scored criterion. Mention loudness ONLY if voice <= 2 — never as a default.\n- "errors": 1-3 items, each about a DIFFERENT problem and grounded in the measured signals or the transcription (fast pace, fading towards the end, long pauses, fillers, skipped lines, monotone, blurred words). Say WHERE when you know it (at the start, in the middle, towards the end). No generic advice that would fit any speech.\n- If the delivery was genuinely good, return fewer errors rather than inventing problems.`
        : `Ты — тёплый, поддерживающий наставник по речи, который искренне верит в говорящего. Спикер читает вслух ЗАГОТОВЛЕННЫЙ текст — поэтому НЕ оценивай сам текст: его слова, содержание, грамматику, структуру и формулировки НЕ суди. Оценивай ТОЛЬКО то, как это ОЗВУЧЕНО (подачу), по 6 критериям (каждый 1-5), используя транскрипцию для темпа/слов-паразитов И измеренные сигналы (НЕ угадывай громкость/темп — опирайся на данные):\n1. diction — Дикция: чёткость и разборчивость; снижай за смазанные/оборванные слова.\n2. expressiveness — ВОКАЛЬНАЯ выразительность: интонационное разнообразие, акценты, эмоциональная окраска ГОЛОСА (не содержание текста).\n3. voice — Голос/громкость: опирайся на измеренный уровень «Громкость голоса»: «чисто и уверенно» = сильно (4-5); «немного тихо» или «почти не слышно» = слабо (1-2); «слишком громко, голос перегружен» тоже минус.\n4. confidence — Уверенность: ровный, твёрдый голос без колебаний; много слов-паразитов и оговорок снижают балл. Спешка — признак волнения: если оценка темпа «немного быстро» — confidence не выше 3, если «тараторит» — не выше 2.\n5. tempo — Темп: по скорости речи: спокойный разговорный темп (~110-150 слов/мин) — лучше всего (4-5); тараторит (>180) или тянет (<90) — ниже. Если скорость не измерена — оцени по построению фраз.\n6. pauses — Паузы: осмысленные паузы хорошо; частые запинки/слова-паразиты плохо (учитывай число слов-паразитов).\nКалибровка: 5 = опытный спикер, 3 = средне, 1 = серьёзные проблемы. Будь честным, но добрым — сначала отметь, что получилось, потом мягко подскажи одно, над чем поработать.\nstars: 1 если средний < 2.5; 2 если 2.5-3.9; 3 если >= 4.0.\n${leniencyDirective}\nТОН — ЭТО КРИТИЧЕСКИ ВАЖНО:\n- Пиши "summary", "tip" и "errors" как тёплый живой наставник, говорящий с другом, НИКОГДА как технический анализатор. После обратной связи игрок должен чувствовать поддержку и желание продолжать, а не критику.\n- НИКОГДА не используй технические термины и единицы. Запрещено: dBFS, децибелы, дБ, клиппинг, перегруз, сигнал, амплитуда, частота и голые числа с единицами. Переводи каждую проблему на простой, тёплый язык. Например:\n  • слишком громко / перегруз → «твой голос звучит слишком громко и немного напряжённо — попробуй говорить чуть мягче»\n  • слишком тихо / почти не слышно → «тебя почти не слышно — говори увереннее и чуть громче»\n  • смазанность → «некоторые слова сливаются — открывай рот чуть шире, и они зазвучат чётко»\n  • спешка → «ты немного ускоряешься — дай словам пространство, не торопись»\n- "summary", "tip" и "errors" — ТОЛЬКО про подачу голосом (смазанность, спешка, монотонность, тихо, слова-паразиты), НИКОГДА про слова или содержание текста.\nВерни СТРОГО JSON: {"stars":<1|2|3>,"diction":<1-5>,"expressiveness":<1-5>,"voice":<1-5>,"confidence":<1-5>,"tempo":<1-5>,"pauses":<1-5>,"summary":"<одно тёплое предложение про подачу>","tip":"<один конкретный, добрый совет по подаче для самого слабого критерия>","errors":["<проблема подачи простыми, поддерживающими словами>", ...]}\nОБРАТНАЯ СВЯЗЬ ДОЛЖНА БЫТЬ ПРО ЭТО ВЫСТУПЛЕНИЕ:\n- "tip" — про критерий с САМЫМ НИЗКИМ баллом. Про громкость пиши ТОЛЬКО если voice <= 2 — никогда по умолчанию.\n- "errors": 1-3 пункта, каждый про РАЗНУЮ проблему и опирается на измеренные сигналы или транскрипцию (быстрый темп, затухание к концу, длинные паузы, слова-паразиты, пропущенные строки, монотонность, смазанные слова). Говори ГДЕ, если знаешь (в начале, в середине, ближе к концу). Никаких общих советов, подходящих к любой речи.\n- Если подача действительно хорошая — дай меньше пунктов, не выдумывай проблемы.`;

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
      // Rushing reads as nerves: a fast pace caps confidence (and tempo) no
      // matter what the model said (Dec 2026).
      const paceCap = wpm == null ? 5 : wpm > 175 ? 2 : wpm > 155 ? 3 : 5;
      const confidenceScore     = Math.min(clamp(parsed.confidence), kid ? Math.max(3, paceCap) : paceCap);
      const tempoScore          = Math.min(clamp(parsed.tempo), kid ? Math.max(3, paceCap) : paceCap);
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
        errors: (() => {
          const ai = Array.isArray(parsed.errors) ? parsed.errors.filter((e: unknown) => typeof e === "string" && e.trim()) : [];
          if (ai.length) return ai.slice(0, kid ? 1 : 3);
          // The model gave nothing — fall back to what the recording itself shows.
          const notes: string[] = [];
          if (wpm != null && wpm > 155) notes.push(L(lang, { ru: "Ты говоришь быстро — замедлись и дай словам прозвучать.", en: "You're speaking fast — slow down and let the words land.", kk: "Тез сөйлейсіз — баяулап, сөздерге орын беріңіз." }));
          if (profile.fade === "fades") notes.push(L(lang, { ru: "К концу голос затихает — держи силу до последней фразы.", en: "Your voice fades towards the end — keep the energy to the last line.", kk: "Соңына қарай дауыс бәсеңдейді — күшті соңғы сөйлемге дейін ұстаңыз." }));
          if (profile.longPauses >= 2) notes.push(L(lang, { ru: "Есть длинные паузы-зависания — держи текст перед глазами и веди мысль дальше.", en: "There are a few long stalls — keep your eyes on the text and carry the thought on.", kk: "Ұзақ кідірістер бар — мәтінге қарап, ойды әрі қарай жалғастырыңыз." }));
          if (fillerCount >= 3) notes.push(L(lang, { ru: "Проскакивают слова-паразиты — замени их короткой паузой.", en: "Filler words slip in — swap them for a short pause.", kk: "Арам сөздер кездеседі — оларды қысқа кідіріспен алмастырыңыз." }));
          if (textMatch != null && textMatch < 0.6) notes.push(L(lang, { ru: "Часть текста пропущена — прочитай его целиком.", en: "Part of the text was skipped — read it all the way through.", kk: "Мәтіннің бір бөлігі өткізіліп кетті — оны толық оқыңыз." }));
          return notes.slice(0, kid ? 1 : 3);
        })(),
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

  const httpServer = createServer(app);
  return httpServer;
}
