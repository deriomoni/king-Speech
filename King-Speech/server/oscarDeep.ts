// ─────────────────────────────────────────────────────────────────────────────
// Oscar v6.7 — the deep speech review (Royal / Emperor).
//
// It listens to the actual sound of each take:
//   • ffmpeg decodes the upload to mono 16 kHz PCM;
//   • every 50 ms: loudness (RMS dB) and pitch (autocorrelation);
//   • Whisper gives word timestamps (nudged to keep «эм», «ну», «ээ»).
//
// Every level type checks its own four things (KIND_SETS):
//   interview — filler words, long pauses, rushing, quiet stretches;
//   tongue    — slips (words said wrong), pauses, rushing, quiet stretches;
//   reading / showtime / studio — the player reads a given text, so fillers
//     make no sense there: accents (did they stress the words that carry the
//     meaning?), pauses, rushing, quiet stretches.
// Accents: each word's loudness and pitch against its neighbours tell which
// words were stressed by sound; the LLM picks the words that carry the
// meaning; a key word that was stressed is a hit, one that wasn't — a miss.
// The LLM also writes the short summary, one piece of advice and one task
// (plain text, no emoji). Deterministic fallbacks cover an LLM failure.
// ─────────────────────────────────────────────────────────────────────────────
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { toFile } from "openai";
import { getOpenAI } from "./audio";
import { chatComplete } from "./llm";

type Lang = "ru" | "en" | "kk";

export type OscarEventKind = "filler" | "pause" | "rush" | "quiet" | "accent" | "slip";
export type OscarLevelKind = "interview" | "tongue" | "reading" | "showtime" | "studio";

export const KIND_SETS: Record<OscarLevelKind, OscarEventKind[]> = {
  interview: ["filler", "pause", "rush", "quiet"],
  tongue: ["slip", "pause", "rush", "quiet"],
  reading: ["accent", "pause", "rush", "quiet"],
  showtime: ["accent", "pause", "rush", "quiet"],
  studio: ["accent", "pause", "rush", "quiet"],
};

export interface OscarEvent {
  /** which clip (0-based) and seconds from its start */
  clip: number;
  t: number;
  dur: number;
  kind: OscarEventKind;
  /** the word(s) concerned */
  word?: string;
  /** accent only: true = the key word was stressed, false = it wasn't */
  good?: boolean;
  severity: 1 | 2 | 3;
}

export interface OscarWord {
  w: string;
  s: number;
  e: number;
  /** a flag for the live captions */
  f?: "filler" | "slip" | "accent" | "miss";
}

export interface OscarReport {
  version: "6.7";
  kind: OscarLevelKind;
  /** the four kinds this level is checked on, in display order */
  kinds: OscarEventKind[];
  score: number;
  summary: string;
  clips: { label: string; durationSec: number; envelope: number[]; words: OscarWord[] }[];
  events: OscarEvent[];
  advice: string;
  task: { title: string; text: string };
  stats: { durationSec: number; words: number; wpm: number; counts: Partial<Record<OscarEventKind, number>> };
}

const SR = 16000;
const HOP = 800; // 50 ms
const FPS = SR / HOP;
const ENVELOPE_POINTS = 90;
const MAX_CLIP_SEC = 240;

const FILLERS: Record<Lang, string[]> = {
  ru: ["ну", "эм", "эээ", "ээ", "э", "мм", "ммм", "типа", "как бы", "это самое", "короче", "блин", "значит", "вот", "так сказать", "в общем"],
  en: ["um", "uh", "uhm", "er", "erm", "hmm", "like", "you know", "i mean", "sort of", "kind of", "basically", "actually"],
  kk: ["яғни", "енді", "әлгі", "сосын", "негізі", "мынау", "бәсе", "ал енді", "қысқасы", "әлгіндей", "былай", "короче", "типа", "вот", "как бы", "ну", "ммм", "эээ", "ээ", "эм", "э"],
};
const SOFT_FILLERS = new Set(["вот", "значит", "like", "actually", "енді", "сосын", "в общем"]);

// Whisper drops hesitations unless the prompt itself contains them.
const VERBATIM_PROMPT: Record<Lang, string> = {
  ru: "Эм, ну, ээ... как бы, типа, вот. Ммм, значит, короче.",
  en: "Um, uh... like, you know, I mean. Hmm, so, basically.",
  kk: "Эм, ну, ээ... яғни, енді, әлгі. Ммм, сосын, негізі.",
};

// ── decoding ────────────────────────────────────────────────────────────────

/**
 * Decode an upload to mono 16 kHz PCM.
 *
 * The upload goes through a temp file, not stdin: iPhone takes are m4a (MP4),
 * whose `moov` index sits at the END of the file, and ffmpeg cannot seek a
 * pipe — it would "succeed" with zero samples and Oscar would review silence.
 */
async function decodePcm(raw: Buffer): Promise<Float32Array> {
  const input = join(tmpdir(), `oscar-${randomUUID()}`);
  await writeFile(input, raw);
  try {
    const pcm = await new Promise<Float32Array>((resolve, reject) => {
      const ff = spawn("ffmpeg", [
        "-hide_banner", "-loglevel", "error",
        "-i", input,
        "-vn", "-ac", "1", "-ar", String(SR), "-t", String(MAX_CLIP_SEC),
        "-f", "s16le", "pipe:1",
      ]);
      const chunks: Buffer[] = [];
      let stderr = "";
      ff.stdout.on("data", (d: Buffer) => chunks.push(d));
      ff.stderr.on("data", (d: Buffer) => { stderr += d.toString(); });
      ff.on("error", reject);
      ff.on("close", (code) => {
        if (code !== 0) return reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(0, 300)}`));
        const buf = Buffer.concat(chunks);
        const n = Math.floor(buf.length / 2);
        const out = new Float32Array(n);
        for (let i = 0; i < n; i++) out[i] = buf.readInt16LE(i * 2) / 32768;
        resolve(out);
      });
    });
    if (pcm.length < SR * 0.3) {
      throw new Error(`decoded audio is empty (${raw.length} bytes in, ${pcm.length} samples out)`);
    }
    return pcm;
  } finally {
    unlink(input).catch(() => {});
  }
}

function pcmToWav(pcm: Float32Array): Buffer {
  const n = pcm.length;
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(pcm[i] * 32767))), 44 + i * 2);
  return b;
}

// ── frame features ──────────────────────────────────────────────────────────

interface Frames { db: Float32Array; f0: Float32Array }

function frameFeatures(pcm: Float32Array): Frames {
  const nF = Math.max(0, Math.floor((pcm.length - HOP) / HOP) + 1);
  const db = new Float32Array(nF);
  const f0 = new Float32Array(nF);
  const WIN = 640; // 80 ms at 8 kHz
  const minLag = Math.floor(8000 / 420), maxLag = Math.ceil(8000 / 70);
  const ds = new Float32Array(Math.floor(pcm.length / 2));
  for (let i = 0; i < ds.length; i++) ds[i] = (pcm[2 * i] + pcm[2 * i + 1]) * 0.5;
  for (let f = 0; f < nF; f++) {
    const s = f * HOP;
    let e = 0;
    for (let i = s; i < s + HOP; i++) e += pcm[i] * pcm[i];
    const rms = Math.sqrt(e / HOP);
    db[f] = rms > 1e-6 ? 20 * Math.log10(rms) : -120;
  }
  const sorted = Array.from(db).sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)] ?? -60;
  const voiceGate = Math.max(floor + 12, -50);
  for (let f = 0; f < nF; f++) {
    if (db[f] < voiceGate) continue;
    const c = Math.floor((f * HOP) / 2 + HOP / 4 - WIN / 2);
    if (c < 0 || c + WIN + maxLag >= ds.length) continue;
    let e0 = 0;
    for (let i = 0; i < WIN; i++) e0 += ds[c + i] * ds[c + i];
    if (e0 <= 0) continue;
    let best = 0, bestLag = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let num = 0, e1 = 0;
      for (let i = 0; i < WIN; i++) {
        const a = ds[c + i], b = ds[c + i + lag];
        num += a * b; e1 += b * b;
      }
      const r = num / Math.sqrt(e0 * e1 + 1e-12);
      if (r > best) { best = r; bestLag = lag; }
    }
    if (best > 0.55 && bestLag > 0) f0[f] = 8000 / bestLag;
  }
  return { db, f0 };
}

const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = a.slice().sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
};
const semi = (hz: number, ref: number) => 12 * Math.log2(hz / ref);

// ── words ───────────────────────────────────────────────────────────────────

interface Word { w: string; start: number; end: number }

async function transcribeWords(pcm: Float32Array, lang: Lang): Promise<{ text: string; words: Word[] }> {
  try {
    const file = await toFile(pcmToWav(pcm), "take.wav");
    const res: any = await getOpenAI().audio.transcriptions.create({
      file,
      model: "whisper-1",
      language: lang,
      prompt: VERBATIM_PROMPT[lang],
      response_format: "verbose_json",
      timestamp_granularities: ["word"],
    } as any);
    const words: Word[] = (res?.words ?? []).map((x: any) => ({ w: String(x.word ?? "").trim(), start: Number(x.start) || 0, end: Number(x.end) || 0 }));
    return { text: String(res?.text ?? "").trim(), words };
  } catch (err) {
    console.warn("[oscar] word timestamps failed:", err);
    return { text: "", words: [] };
  }
}

const norm = (w: string) => w.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}-]/gu, "");

/** indices of filler words (multi-word fillers flag every word) */
function findFillers(words: Word[], lang: Lang): { idx: number[]; word: string }[] {
  const list = FILLERS[lang] ?? FILLERS.ru;
  const single = new Set(list.filter((f) => !f.includes(" ")));
  const multi = list.filter((f) => f.includes(" ")).map((f) => f.split(" "));
  const nw = words.map((x) => norm(x.w));
  const out: { idx: number[]; word: string }[] = [];
  for (let i = 0; i < nw.length; i++) {
    const m = multi.find((p) => p.every((part, j) => nw[i + j] === part));
    const gapBefore = i > 0 ? words[i].start - words[i - 1].end : 1;
    if (m) {
      const last = i + m.length - 1;
      const gapAfter = last < words.length - 1 ? words[last + 1].start - words[last].end : 1;
      if (!(SOFT_FILLERS.has(m.join(" ")) && gapBefore < 0.25 && gapAfter < 0.25)) {
        out.push({ idx: m.map((_, j) => i + j), word: m.join(" ") });
      }
      i = last;
      continue;
    }
    const w = nw[i].replace(/^э+$/, "ээ").replace(/^м+$/, "ммм");
    if (single.has(nw[i]) || single.has(w)) {
      const gapAfter = i < words.length - 1 ? words[i + 1].start - words[i].end : 1;
      // «вот», «значит», «like» are fillers only next to a pause
      if (SOFT_FILLERS.has(nw[i]) && gapBefore < 0.25 && gapAfter < 0.25) continue;
      out.push({ idx: [i], word: nw[i] });
    }
  }
  return out;
}

function lev(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return d[b.length];
}

/** tongue twisters: said words that match no word of the text (allowing one letter off) */
function findSlips(words: Word[], text: string | undefined, fillerIdx: Set<number>): number[] {
  if (!text) return [];
  const target = Array.from(new Set(text.split(/\s+/).map(norm).filter(Boolean)));
  if (!target.length) return [];
  const out: number[] = [];
  words.forEach((x, i) => {
    if (fillerIdx.has(i)) return;
    const w = norm(x.w);
    if (w.length < 2) return;
    const ok = target.some((t) => t === w || (w.length > 3 && lev(w, t) <= 1));
    if (!ok) out.push(i);
  });
  return out.slice(0, 6);
}

// ── the wave ────────────────────────────────────────────────────────────────

function analyseClip(fr: Frames, clip: number, words: Word[], kind: OscarLevelKind) {
  const { db, f0 } = fr;
  const n = db.length;
  const events: OscarEvent[] = [];
  const voicedDb = Array.from(db).filter((_, i) => f0[i] > 0);
  const refDb = median(voicedDb);
  const sortedDb = Array.from(db).sort((a, b) => a - b);
  const floor = sortedDb[Math.floor(n * 0.1)] ?? -60;
  const speechGate = Math.max(floor + 10, refDb - 22);
  const speaking = Array.from(db, (v) => v > speechGate);
  const firstSpeech = speaking.indexOf(true);
  const lastSpeech = speaking.lastIndexOf(true);
  const wordsIn = (a: number, b: number) =>
    words.filter((w) => w.end > a && w.start < b).map((w) => w.w).join(" ").trim() || undefined;

  const sm = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0;
    for (let j = Math.max(0, i - 5); j <= Math.min(n - 1, i + 5); j++) if (speaking[j]) { s += db[j]; c++; }
    sm[i] = c ? s / c : -120;
  }

  // long pauses inside the speech
  if (firstSpeech >= 0) {
    const minPause = kind === "tongue" ? 0.9 : kind === "interview" ? 1.4 : 1.6;
    let run = 0;
    for (let i = firstSpeech; i <= lastSpeech; i++) {
      if (!speaking[i]) run++;
      else {
        if (run >= FPS * minPause) {
          const t = (i - run) / FPS;
          events.push({ clip, t, dur: run / FPS, kind: "pause", severity: run >= FPS * (minPause + 1.4) ? 3 : run >= FPS * (minPause + 0.6) ? 2 : 1, word: wordsIn(t - 1.2, t) });
        }
        run = 0;
      }
    }
  }

  // quiet stretches: still talking, ≥ 7 dB under the take's own level for ≥ 0.8 s
  let qStart = -1;
  for (let i = 0; i <= n; i++) {
    const quiet = i < n && speaking[i] && sm[i] < refDb - 7;
    if (quiet && qStart < 0) qStart = i;
    if (!quiet && qStart >= 0) {
      const len = i - qStart;
      if (len >= FPS * 0.8) {
        const drop = refDb - median(Array.from(sm.slice(qStart, i)));
        const t = qStart / FPS;
        events.push({ clip, t, dur: len / FPS, kind: "quiet", severity: drop > 13 ? 3 : drop > 10 ? 2 : 1, word: wordsIn(t, t + len / FPS) });
      }
      qStart = -1;
    }
  }
  // the whole take too quiet (no single stretch stands out because everything is low)
  const quietWhole = refDb < -30;

  // rushing: a 6-word burst well above the player's own pace
  if (words.length >= 10) {
    const span = (words[words.length - 1].end - words[0].start) || 1;
    const avgRate = words.length / span;
    const [k, floorRate] = kind === "tongue" ? [1.9, 5] : [1.6, 4.2];
    let lastRush = -99;
    for (let i = 0; i + 6 <= words.length; i++) {
      const d = words[i + 5].end - words[i].start;
      if (d > 0 && 6 / d > Math.max(avgRate * k, floorRate) && words[i].start - lastRush > 4) {
        events.push({ clip, t: words[i].start, dur: d, kind: "rush", severity: 6 / d > avgRate * 2.1 ? 2 : 1, word: words.slice(i, i + 6).map((w) => w.w).join(" ") });
        lastRush = words[i].start;
      }
    }
  }

  // stressed words: louder or higher than the words around them
  const voicedF0 = Array.from(f0).filter((v) => v > 0);
  const refF0 = median(voicedF0) || 150;
  const wordDb = words.map((w) => {
    const a = Math.max(0, Math.floor(w.start * FPS)), b = Math.min(n, Math.ceil(w.end * FPS));
    let m = -120; for (let i = a; i < b; i++) m = Math.max(m, db[i]); return m;
  });
  const wordSt = words.map((w) => {
    const a = Math.max(0, Math.floor(w.start * FPS)), b = Math.min(n, Math.ceil(w.end * FPS));
    let m = -99; for (let i = a; i < b; i++) if (f0[i] > 0) m = Math.max(m, semi(f0[i], refF0)); return m;
  });
  const stressed = words.map((w, i) => {
    const near = words.map((x, j) => (Math.abs(x.start - w.start) < 3 && j !== i ? wordDb[j] : NaN)).filter((v) => Number.isFinite(v) && v > -120);
    const local = near.length ? median(near) : refDb;
    return wordDb[i] - local >= 3.5 || (wordSt[i] >= 3 && wordDb[i] >= local - 1);
  });

  const env: number[] = [];
  const lo = floor, hi = Math.max(refDb + 6, floor + 20);
  for (let p = 0; p < ENVELOPE_POINTS; p++) {
    const a = Math.floor((p * n) / ENVELOPE_POINTS), b = Math.max(a + 1, Math.floor(((p + 1) * n) / ENVELOPE_POINTS));
    let m = -120;
    for (let i = a; i < Math.min(n, b); i++) m = Math.max(m, db[i]);
    env.push(Math.max(0, Math.min(1, (m - lo) / (hi - lo))));
  }
  return { events, env, stressed, quietWhole, speechSec: speaking.filter(Boolean).length / FPS };
}

// ── text ────────────────────────────────────────────────────────────────────

const fmtT = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

type Worst = OscarEventKind | "accentMiss" | "short" | "none";

function fallbackText(lang: Lang, worst: Worst): Pick<OscarReport, "summary" | "advice" | "task"> {
  // [summary, advice, task title, task text]. Tasks: what to do, how many times, what for.
  const T: Record<Worst, Record<Lang, [string, string, string, string]>> = {
    quiet: {
      ru: ["Голос местами садился — к концу фраз тебя хуже слышно.", "Голос теряется, когда к концу фразы заканчивается воздух. Делай вдох перед каждой фразой и держи громкость до последнего слова.", "Громкость до конца фразы", "Встань, выпрями спину и прочитай вслух один абзац так, чтобы тебя было слышно в другом конце комнаты. Повтори 3 раза, следя, чтобы последние слова звучали так же громко, как первые. Цель: говорить громко без напряжения."],
      en: ["Your voice dropped in places — the ends of phrases were hard to hear.", "Your voice fades when you run out of air at the end of a phrase. Breathe in before each phrase and keep the volume to the last word.", "Volume to the end", "Stand up straight and read one paragraph aloud so you could be heard across the room. Repeat 3 times, making the last words as loud as the first. Goal: speak loudly without strain."],
      kk: ["Дауыс кей жерде бәсеңдеді — сөйлем соңы нашар естілді.", "Сөйлем соңында ауа таусылғанда дауыс әлсірейді. Әр сөйлем алдында дем алып, дауысты соңғы сөзге дейін ұстаңыз.", "Соңына дейін қатты", "Тік тұрып, бір абзацты бөлменің ар жағына естілетіндей дауыстап оқыңыз. Соңғы сөздер алғашқыдай қатты естілуін қадағалап, 3 рет қайталаңыз. Мақсаты: қиналмай қатты сөйлеу."],
    },
    rush: {
      ru: ["Местами ты разгонялся, и слова начинали сливаться.", "На высокой скорости теряются окончания слов. Делай короткую паузу после каждой законченной мысли.", "Паузы и окончания", "Возьми текст на 5–6 предложений и отметь паузу после каждой мысли. Прочитай вслух, выдерживая секунду в каждой отметке и проговаривая окончания слов до конца. Повтори 2 раза. Цель: темп, при котором тебя успевают понять."],
      en: ["You sped up in places and words started to blur.", "At high speed word endings get lost. Make a short pause after each complete thought.", "Pauses and endings", "Take a 5–6 sentence text and mark a pause after each thought. Read it aloud, holding a second at each mark and finishing every word ending. Repeat twice. Goal: a pace listeners can follow."],
      kk: ["Кей жерде жылдамдап кеттіңіз, сөздер бір-біріне жабысты.", "Жылдам сөйлегенде сөз соңы жоғалады. Әр аяқталған ойдан кейін қысқа үзіліс жасаңыз.", "Үзіліс және сөз соңы", "5–6 сөйлемдік мәтін алып, әр ойдан кейін үзіліс белгілеңіз. Әр белгіде бір секунд тоқтап, сөз соңын толық айтып дауыстап оқыңыз. 2 рет қайталаңыз. Мақсаты: тыңдаушы үлгеретін қарқын."],
    },
    filler: {
      ru: ["В речи проскакивали слова-паразиты.", "Слово-паразит появляется, когда следующая мысль ещё не готова. Вместо него делай короткую паузу — она звучит увереннее.", "Пауза вместо паразита", "Запиши на диктофон рассказ на одну минуту на любую тему. Прослушай и выпиши все слова-паразиты. Расскажи ещё раз, заменяя каждое короткой паузой. Цель: убрать паразиты из привычки."],
      en: ["Filler words slipped into your speech.", "A filler appears when the next thought isn't ready. Pause instead — it sounds more confident.", "A pause, not a filler", "Record a one-minute talk on any topic. Listen back and write down every filler. Tell it again, replacing each with a short pause. Goal: break the filler habit."],
      kk: ["Сөзіңізде арам сөздер кездесті.", "Келесі ой дайын болмағанда арам сөз шығады. Оның орнына қысқа үзіліс жасаңыз — ол сенімдірек естіледі.", "Арам сөздің орнына үзіліс", "Кез келген тақырыпта бір минуттық әңгімені диктофонға жазыңыз. Тыңдап, барлық арам сөзді жазып алыңыз. Әрқайсысын қысқа үзіліспен алмастырып қайта айтыңыз. Мақсаты: әдеттен арылу."],
    },
    pause: {
      ru: ["Были долгие паузы, где мысль терялась.", "Паузы в несколько секунд звучат как растерянность. Держи в голове план ответа: мысль, пример, вывод.", "Структура ответа", "Выбери 3 простые темы. На каждую ответь вслух тремя предложениями: мысль, пример, вывод — без остановок дольше секунды. Цель: держать нить ответа без долгих пауз."],
      en: ["There were long pauses where the thought got lost.", "Pauses of several seconds sound like hesitation. Keep a plan in mind: point, example, conclusion.", "Answer structure", "Pick 3 simple topics. Answer each aloud in three sentences: point, example, conclusion — no stops longer than a second. Goal: keep the thread without long pauses."],
      kk: ["Ой үзілген ұзақ үзілістер болды.", "Бірнеше секундтық үзіліс абдырау сияқты естіледі. Жауап жоспарын ұстаңыз: ой, мысал, қорытынды.", "Жауап құрылымы", "3 қарапайым тақырып таңдаңыз. Әрқайсысына үш сөйлеммен дауыстап жауап беріңіз: ой, мысал, қорытынды — бір секундтан ұзақ тоқтамай. Мақсаты: ойды ұзақ үзіліссіз ұстау."],
    },
    accent: { ru: ["", "", "", ""], en: ["", "", "", ""], kk: ["", "", "", ""] },
    short: {
      ru: ["Ответы получились слишком короткими: мысль названа, но не раскрыта.", "Одной-двух фраз мало, чтобы тебя запомнили. Отвечай по схеме: главная мысль, потом конкретный пример из жизни с деталями (где, когда, что именно), потом вывод. Стремись к 30–60 секундам на ответ.", "Мысль, пример, вывод", "Возьми 3 простых вопроса о себе. На каждый ответь вслух за 45 секунд: мысль, один пример с деталями, вывод. Запиши на телефон и проверь, что в каждом ответе есть пример. Цель: давать развёрнутые и живые ответы."],
      en: ["Your answers were too short: the point is named but not developed.", "One or two sentences aren't enough to be remembered. Answer as point, then a concrete example from your life with details (where, when, what exactly), then a conclusion. Aim for 30–60 seconds per answer.", "Point, example, conclusion", "Take 3 simple questions about yourself. Answer each aloud in 45 seconds: point, one detailed example, conclusion. Record it on your phone and check every answer has an example. Goal: full, vivid answers."],
      kk: ["Жауаптар тым қысқа болды: ой айтылды, бірақ ашылмады.", "Бір-екі сөйлем есте қалу үшін аз. Былай жауап беріңіз: негізгі ой, содан кейін өмірден нақты мысал (қайда, қашан, нақты не), содан кейін қорытынды. Әр жауапқа 30–60 секунд.", "Ой, мысал, қорытынды", "Өзіңіз туралы 3 қарапайым сұрақ алыңыз. Әрқайсысына 45 секунд ішінде дауыстап жауап беріңіз: ой, бір нақты мысал, қорытынды. Телефонға жазып, әр жауапта мысал барын тексеріңіз. Мақсаты: толық әрі жанды жауап беру."],
    },
    accentMiss: {
      ru: ["Главные слова звучали так же, как остальные, и мысль терялась.", "Слушатель понимает смысл по выделенным словам. Выделяй голосом то слово, ради которого сказана фраза.", "Главное слово", "Возьми текст выступления и подчеркни в каждом предложении одно главное слово. Прочитай вслух, произнося эти слова чуть громче и медленнее остальных. Повтори 2 раза. Цель: чтобы мысль была понятна с первого раза."],
      en: ["The key words sounded like all the others, so the meaning got lost.", "Listeners get the meaning from stressed words. Lift the word each sentence exists for.", "The key word", "Take your text and underline one key word in each sentence. Read it aloud, saying those words a little louder and slower. Repeat twice. Goal: your point is clear the first time."],
      kk: ["Негізгі сөздер басқалармен бірдей естілді, ой жоғалды.", "Тыңдаушы мағынаны ерекшеленген сөздерден түсінеді. Сөйлемнің негізгі сөзін дауыспен ерекшелеңіз.", "Негізгі сөз", "Мәтінді алып, әр сөйлемдегі бір негізгі сөздің астын сызыңыз. Сол сөздерді сәл қаттырақ әрі баяуырақ айтып, дауыстап оқыңыз. 2 рет қайталаңыз. Мақсаты: ой бірден түсінікті болсын."],
    },
    slip: {
      ru: ["Некоторые слова сбивались и звучали не так.", "Оговорки появляются, когда речь обгоняет артикуляцию. Сначала добейся точности, потом добавляй скорость.", "Медленно, потом в темпе", "Прочитай скороговорку 3 раза медленно и чётко, затем 3 раза в среднем темпе и только потом быстро. Если сбился — вернись к медленному темпу. Цель: точное произношение на скорости."],
      en: ["Some words tripped and came out wrong.", "Slips happen when speech outruns articulation. Get it accurate first, then add speed.", "Slow, then at pace", "Read the tongue twister 3 times slowly and clearly, then 3 times at medium pace, and only then fast. If you trip, go back to slow. Goal: accurate pronunciation at speed."],
      kk: ["Кейбір сөздер шатасып, дұрыс шықпады.", "Сөз артикуляциядан озып кеткенде шатасу болады. Алдымен дәлдікке, содан кейін жылдамдыққа жетіңіз.", "Алдымен баяу", "Тіл бұрауышты 3 рет баяу әрі анық, содан кейін 3 рет орташа қарқынмен, тек соңында жылдам оқыңыз. Шатассаңыз — баяу қарқынға қайтыңыз. Мақсаты: жылдамдықта дәл айту."],
    },
    none: {
      ru: ["Ровное, уверенное выступление без явных провалов.", "Голос и темп под контролем. Следующий шаг — сделать речь выразительнее за счёт контраста громкости и темпа.", "Контраст голоса", "Прочитай тот же текст ещё раз, чередуя: одно предложение громче и быстрее, следующее тише и медленнее. Повтори 2 раза. Цель: живая, выразительная речь."],
      en: ["A steady, confident performance with no clear weak spots.", "Voice and pace are under control. Next step: more expression through contrast in volume and pace.", "Vocal contrast", "Read the same text again, alternating: one sentence louder and faster, the next softer and slower. Repeat twice. Goal: lively, expressive speech."],
      kk: ["Айқын кемшіліксіз біркелкі, сенімді сөз.", "Дауыс пен қарқын бақылауда. Келесі қадам — дауыс пен қарқын контрасты арқылы мәнерлірек сөйлеу.", "Дауыс контрасты", "Сол мәтінді қайта оқыңыз: бір сөйлемді қаттырақ әрі жылдамырақ, келесісін ақырынырақ әрі баяуырақ. 2 рет қайталаңыз. Мақсаты: мәнерлі сөз."],
    },
  };
  const [summary, advice, title, text] = T[worst][lang] ?? T[worst].ru;
  return { summary, advice, task: { title, text } };
}

const stripEmoji = (s: string) => s.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s{2,}/g, " ").trim();

function notHeardText(lang: Lang): Pick<OscarReport, "summary" | "advice" | "task"> {
  if (lang === "en") return {
    summary: "I couldn't hear any speech in this take.",
    advice: "Check that the microphone is allowed and nothing covers it, then record again and speak out loud.",
    task: { title: "Mic check", text: "Hold the phone about 20 cm from your mouth and say one sentence at normal volume. Listen back: if you hear yourself clearly, record the level again." },
  };
  if (lang === "kk") return {
    summary: "Бұл жазбадан сөйлеген дауысты ести алмадым.",
    advice: "Микрофонға рұқсат берілгенін және оны ештеңе жауып тұрмағанын тексеріп, қайта жазып, дауыстап сөйле.",
    task: { title: "Микрофонды тексеру", text: "Телефонды аузыңнан 20 см жерде ұстап, бір сөйлемді қалыпты дауыспен айт. Тыңдап көр: дауысың анық естілсе, деңгейді қайта жаз." },
  };
  return {
    summary: "В этой записи я не услышал речи.",
    advice: "Проверь, что микрофону разрешён доступ и его ничего не закрывает, потом запиши ещё раз и говори вслух.",
    task: { title: "Проверка микрофона", text: "Держи телефон сантиметрах в 20 от рта и скажи одну фразу обычным голосом. Послушай запись: если себя хорошо слышно, пройди уровень ещё раз." },
  };
}

async function writeReview(args: {
  lang: Lang; kind: OscarLevelKind; kid: boolean; gender?: string;
  clips: { label: string; text?: string; words: Word[]; stressed: boolean[]; slips: number[] }[];
  events: OscarEvent[]; counts: Partial<Record<OscarEventKind, number>>; wpm: number; quietWhole: boolean;
  /** interview: the answers are too short to show the thought */
  shortAnswers?: boolean;
}): Promise<{ summary: string; advice: string; task: { title: string; text: string }; keyWords: number[][]; content?: number } | null> {
  const { lang, kind, kid } = args;
  const accents = KIND_SETS[kind].includes("accent");
  const outLang = lang === "ru" ? "Russian (address the player informally with «ты», never «вы»)" : lang === "kk" ? "Kazakh (respectful «сіз» form)" : "English";
  const genderLine = lang === "ru"
    ? args.gender === "female" ? "Address the player in the feminine gender." : args.gender === "male" ? "Address the player in the masculine gender." : "Gender unknown: avoid past-tense forms about the player."
    : "";
  const timeline = args.events.slice(0, 16)
    .map((e) => `clip ${e.clip + 1} @${fmtT(e.t)} ${e.kind}${e.word ? ` «${e.word}»` : ""}`).join("\n") || "(no notable moments)";
  const system = `You are Oscar v6.7, the speech coach of the King Speech app. You get MEASURED facts about the player's recording (found in the real audio): pauses = long silences, rush = sped up, quiet = got noticeably quieter${kind === "interview" ? ", filler = filler words" : ""}${kind === "tongue" ? ", slip = a word that came out wrong (compare the said words with the expected text to see WHICH sounds fail)" : ""}${args.quietWhole ? ". The whole take was quiet." : ""}.
Level type: ${kind}. ${kind === "interview" ? "Free speech answering a question." : kind === "tongue" ? "A tongue twister — reading a fixed text fast and clearly." : "The player reads a prepared text, so filler words are not judged."}
${accents ? `ACCENTS: the words are listed as "index:word", with * after words the player stressed by sound (louder / higher). Pick the words that carry the meaning of each sentence and must be stressed — about one per sentence, 3–10 in total — and return their indices in "keyWords" (per clip). Take the stressing into account in your advice.` : ""}
Write in ${outLang}. ${genderLine} ${kid ? "The speaker is a CHILD under 14: simple short words, start with praise." : ""}
Rules: plain text only — NO emoji, no lists, no markdown, no symbols. Never use the internal labels (slip, rush, filler, pause, quiet, accent, clip) or English words — say it in plain everyday words of the output language (e.g. «оговорка», «спешка», «слово-паразит»). Be concrete and brief. Never invent problems that are not in the data.
- "summary": 1–2 short sentences about the performance as a whole.
- "advice": 2–4 sentences on the ONE most important thing to fix. Make it CONCRETE and practical, never generic («говори увереннее», «работай над речью» are banned): say what exactly happened, why it matters to a listener, and exactly what to do next time. Refer to a moment by its time in m:ss form (e.g. «на 0:14»; with several answers also say which one, «во втором ответе на 0:14») when it helps — the player can tap it to hear that moment.${kind === "interview" ? `
INTERVIEW CONTENT matters as much as the voice. Judge each answer by "said" against its "question": does it actually answer it, is the idea developed with a concrete example, details (who, where, when, what exactly), a reason and a conclusion? ${args.shortAnswers ? "The answers here are TOO SHORT (see wordsPerAnswer) — this is the main problem: the advice MUST say so plainly and show how to expand THIS answer: name what to add, e.g. a specific example from their life on the topic they mentioned, a detail or feeling, a reason, a closing line. Do not praise the content." : "If an answer is thin or vague, the advice must say what to add to it (an example, details, a reason) using the player's own topic."}` : ""}
- "task": one practical exercise that really helps with that problem. Strict and to the point: what exactly to do, how many times, and the goal — end the text with «Цель: …» (ru) / «Goal: …» (en) / «Мақсаты: …» (kk). Only things an adult can do without embarrassment: reading aloud, recording on a phone, marking up a text, timed answers. NO yawning, massaging, funny sounds, body tricks or odd words. Title 2–4 words; text ≤ 300 characters. Guide:
  quiet → stand straight and read a paragraph aloud so they are heard across the room, keeping the volume to the last word, 3 times;
  rush → mark a pause after each thought in a 5–6 sentence text and read it aloud, holding the pauses and finishing word endings;
  a sound that fails (slips) → a short NEW tongue twister in ${outLang} on exactly those sounds, written out, read 3 times slowly, then faster;
  fillers → record a one-minute talk on the phone, write down the fillers, retell replacing each with a short pause;
  long pauses → answer 3 simple topics in three sentences each: point, example, conclusion;
  missed accents → underline one key word per sentence and read it a little louder and slower;
  nothing wrong → read the text alternating loud/fast and soft/slow sentences.
${kind === "interview" ? `- "content": 1–10, how well the answers answer their questions in substance: 9–10 a clear point with a specific personal example and details; 6–7 on topic but general; 3–5 thin, vague or slogan-like; 1–2 off topic or one line. Be strict.
` : ""}Return STRICTLY JSON: {"summary":"","advice":"","task":{"title":"","text":""}${kind === "interview" ? ',"content":0' : ""}${accents ? ',"keyWords":[[indices of clip 1],[indices of clip 2]]' : ""}}`;
  const user = JSON.stringify({
    counts: args.counts,
    wordsPerMinute: args.wpm,
    ...(kind === "interview" ? { wordsPerAnswer: args.clips.map((c) => c.words.length), answersTooShort: !!args.shortAnswers } : {}),
    timeline,
    clips: args.clips.map((c) => ({
      label: c.label,
      ...(kind === "interview" ? { question: c.text?.slice(0, 400) } : { expectedText: c.text?.slice(0, 600) }),
      said: accents
        ? c.words.slice(0, 260).map((w, i) => `${i}:${w.w}${c.stressed[i] ? "*" : ""}`).join(" ")
        : c.words.map((w) => w.w).join(" ").slice(0, 1400),
      slips: c.slips.map((i) => c.words[i]?.w).filter(Boolean),
    })),
  });
  try {
    const out = await chatComplete({ system, user, maxTokens: lang === "kk" ? 1400 : 900, json: true });
    const j = JSON.parse(out || "{}");
    if (typeof j.summary !== "string" || typeof j.advice !== "string" || !j.task || typeof j.task.text !== "string") return null;
    const keyWords: number[][] = Array.isArray(j.keyWords)
      ? j.keyWords.map((a: any) => (Array.isArray(a) ? a.map(Number).filter((x: number) => Number.isInteger(x) && x >= 0) : []))
      : [];
    return {
      summary: stripEmoji(j.summary).slice(0, 300),
      advice: stripEmoji(j.advice).slice(0, 600),
      task: { title: stripEmoji(String(j.task.title ?? "")).slice(0, 50), text: stripEmoji(j.task.text).slice(0, 360) },
      keyWords,
      ...(Number.isFinite(Number(j.content)) ? { content: Math.max(1, Math.min(10, Number(j.content))) } : {}),
    };
  } catch (err) {
    console.warn("[oscar] review failed:", err);
    return null;
  }
}

// ── entry point ─────────────────────────────────────────────────────────────

export function levelKindOf(v: unknown): OscarLevelKind {
  return v === "interview" || v === "tongue" || v === "reading" || v === "showtime" || v === "studio" ? v : "interview";
}

export async function analyzeOscarDeep(input: {
  clips: { audio: Buffer; label: string; text?: string }[];
  lang: Lang;
  kind: OscarLevelKind;
  kid: boolean;
  gender?: string;
}): Promise<OscarReport> {
  const { lang, kind } = input;
  const kinds = KIND_SETS[kind];
  const per = await Promise.all(
    input.clips.map(async (c, i) => {
      const pcm = await decodePcm(c.audio);
      const tr = await transcribeWords(pcm, lang);
      const a = analyseClip(frameFeatures(pcm), i, tr.words, kind);
      const fillers = kinds.includes("filler") ? findFillers(tr.words, lang) : [];
      const fillerIdx = new Set(fillers.flatMap((f) => f.idx));
      const slips = kinds.includes("slip") ? findSlips(tr.words, c.text, fillerIdx) : [];
      return { i, c, tr, a, fillers, slips, durationSec: pcm.length / SR };
    }),
  );

  const events: OscarEvent[] = [];
  let words = 0, speechSec = 0;
  for (const p of per) {
    events.push(...p.a.events.filter((e) => kinds.includes(e.kind)));
    for (const f of p.fillers) {
      const w0 = p.tr.words[f.idx[0]], w1 = p.tr.words[f.idx[f.idx.length - 1]];
      events.push({ clip: p.i, t: w0.start, dur: Math.max(0.1, w1.end - w0.start), kind: "filler", word: f.word, severity: 1 });
    }
    for (const si of p.slips) {
      const w = p.tr.words[si];
      events.push({ clip: p.i, t: w.start, dur: Math.max(0.1, w.end - w.start), kind: "slip", word: w.w, severity: 2 });
    }
    words += p.tr.words.length;
    speechSec += p.a.speechSec;
  }
  const totalSec = per.reduce((a, p) => a + p.durationSec, 0) || 1;
  const wpm = speechSec > 3 ? Math.round((words / speechSec) * 60) : 0;
  const quietWhole = per.some((p) => p.a.quietWhole);
  const countOf = (k: OscarEventKind) => events.filter((e) => e.kind === k).length;
  const counts: Partial<Record<OscarEventKind, number>> = {};
  for (const k of kinds) if (k !== "accent") counts[k] = countOf(k);

  // Nothing was said (mic muted, silent take, the player never spoke): be
  // honest instead of praising "clean, even speech" — and skip the LLM call.
  if (words < 2 && speechSec < 1) {
    return {
      version: "6.7",
      kind,
      kinds,
      score: 1,
      ...notHeardText(lang),
      clips: per.map((p) => ({
        label: p.c.label,
        durationSec: Math.round(p.durationSec * 100) / 100,
        envelope: p.a.env,
        words: [],
      })),
      events: [],
      stats: { durationSec: Math.round(totalSec), words: 0, wpm: 0, counts },
    };
  }

  // Interview: an answer is a thought with an example, not a line. Under ~35
  // words (≈15 seconds) per answer on average it is too short to show one.
  const answerWords = per.map((p) => p.tr.words.length);
  const avgAnswerWords = answerWords.reduce((a, b) => a + b, 0) / Math.max(1, answerWords.length);
  const shortAnswers = kind === "interview" && avgAnswerWords < (input.kid ? 20 : 35);

  const review = await writeReview({
    lang, kind, kid: input.kid, gender: input.gender, shortAnswers,
    clips: per.map((p) => ({ label: p.c.label, text: p.c.text, words: p.tr.words, stressed: p.a.stressed, slips: p.slips })),
    events: events.slice().sort((a, b) => a.clip - b.clip || a.t - b.t), counts, wpm, quietWhole,
  });

  // accents from the LLM's key words and the measured stress
  let hits = 0, misses = 0;
  const flags = per.map((p) => new Map<number, OscarWord["f"]>());
  if (kinds.includes("accent") && review?.keyWords?.length) {
    per.forEach((p, ci) => {
      for (const wi of (review.keyWords[ci] ?? []).slice(0, 12)) {
        const w = p.tr.words[wi];
        if (!w) continue;
        const good = !!p.a.stressed[wi];
        good ? hits++ : misses++;
        flags[ci].set(wi, good ? "accent" : "miss");
        events.push({ clip: ci, t: w.start, dur: Math.max(0.1, w.end - w.start), kind: "accent", word: w.w, good, severity: good ? 1 : 2 });
      }
    });
    counts.accent = hits;
  }
  per.forEach((p, ci) => {
    p.fillers.forEach((f) => f.idx.forEach((i) => flags[ci].set(i, "filler")));
    p.slips.forEach((i) => flags[ci].set(i, "slip"));
  });

  events.sort((a, b) => a.clip - b.clip || a.t - b.t);

  // score: 10, minus each problem per minute of speech; accents by hit rate
  const perMin = (x: number) => x / Math.max(0.5, totalSec / 60);
  let score = 10
    - Math.min(2.2, perMin(countOf("quiet")) * 0.7) - (quietWhole ? 1 : 0)
    - Math.min(2, perMin(countOf("rush")) * 0.6)
    - Math.min(1.8, perMin(countOf("pause")) * 0.45)
    - Math.min(2.2, perMin(countOf("filler")) * 0.35)
    - Math.min(2.5, countOf("slip") * 0.5);
  if (hits + misses > 0) score -= (misses / (hits + misses)) * 2.5;
  // a short answer can't score high however clean it sounds
  if (shortAnswers) score -= Math.min(3, (1 - avgAnswerWords / (input.kid ? 20 : 35)) * 3 + 1);
  // interview: what was said counts as much as how it sounded
  if (kind === "interview" && review?.content) score = score * 0.55 + review.content * 0.45;
  if (input.kid) score = 10 - (10 - score) * 0.6;
  score = Math.round(Math.max(1, Math.min(10, score)) * 10) / 10;

  // the worst problem decides the fallback advice
  const weights: [Worst, number][] = [
    ["quiet", countOf("quiet") * 1.2 + (quietWhole ? 3 : 0)],
    ["rush", countOf("rush") * 1.1],
    ["filler", countOf("filler") * 0.6],
    ["pause", countOf("pause") * 0.8],
    ["slip", countOf("slip") * 1.2],
    ["accentMiss", misses * 0.8],
    ["short", shortAnswers ? 99 : 0],
  ];
  const worst = weights.sort((a, b) => b[1] - a[1])[0];
  const text = review ?? { ...fallbackText(lang, worst[1] > 0 ? worst[0] : "none"), keyWords: [] };

  return {
    version: "6.7",
    kind,
    kinds,
    score,
    summary: text.summary,
    advice: text.advice,
    task: text.task,
    clips: per.map((p, ci) => ({
      label: p.c.label,
      durationSec: Math.round(p.durationSec * 100) / 100,
      envelope: p.a.env,
      words: p.tr.words.slice(0, 500).map((w, wi) => ({ w: w.w, s: Math.round(w.start * 100) / 100, e: Math.round(w.end * 100) / 100, ...(flags[ci].get(wi) ? { f: flags[ci].get(wi) } : {}) })),
    })),
    events,
    stats: { durationSec: Math.round(totalSec), words, wpm, counts },
  };
}
