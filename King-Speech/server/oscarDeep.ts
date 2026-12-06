// ─────────────────────────────────────────────────────────────────────────────
// Oscar v6.7 — the deep speech review (Royal / Emperor).
//
// Unlike the quick score, this looks at the actual sound wave of each take:
//   • ffmpeg decodes the upload to mono 16 kHz PCM;
//   • every 50 ms we measure loudness (RMS dB) and pitch (autocorrelation);
//   • Whisper gives word timestamps (and is nudged to keep «эм», «ну», «ээ»);
//   • from that we find moments where the voice broke (pitch crack), got
//     quieter, wobbled (unsteady pitch/loudness), long hesitation pauses and
//     filler words — each pinned to a time on the take's timeline;
//   • the LLM turns the numbers into a short review, tips and 1–2 drills
//     (a breathing exercise and/or a tongue twister aimed at the weak spot).
// Deterministic fallbacks keep the screen useful if the LLM call fails.
// ─────────────────────────────────────────────────────────────────────────────
import { spawn } from "node:child_process";
import { toFile } from "openai";
import { getOpenAI } from "./replit_integrations/audio/client";
import { chatComplete } from "./llm";

type Lang = "ru" | "en" | "kk";

export type OscarEventKind = "break" | "quiet" | "unstable" | "pause" | "filler" | "rush";

export interface OscarEvent {
  /** which clip (0-based) and seconds from its start */
  clip: number;
  t: number;
  /** length of the moment in seconds (0 for instant marks) */
  dur: number;
  kind: OscarEventKind;
  /** the filler word, or the words spoken around the moment */
  word?: string;
  /** 1 mild … 3 strong */
  severity: 1 | 2 | 3;
}

export interface OscarClipResult {
  label: string;
  durationSec: number;
  /** loudness envelope, 0..1, ENVELOPE_POINTS long */
  envelope: number[];
  transcript: string;
}

export interface OscarDrill {
  type: "breathing" | "tongue" | "voice";
  title: string;
  text: string;
  why: string;
}

export interface OscarReport {
  version: "6.7";
  clips: OscarClipResult[];
  events: OscarEvent[];
  stats: {
    durationSec: number;
    words: number;
    wpm: number;
    fillers: number;
    fillerWords: { word: string; count: number }[];
    pauses: number;
    breaks: number;
    quietSpots: number;
    unsteady: number;
    /** pitch range used, semitones (monotone < 4) */
    pitchRangeSt: number;
    /** 0..100: how steady the loudness of voiced speech is */
    steadiness: number;
  };
  summary: string;
  strengths: string[];
  tips: string[];
  drills: OscarDrill[];
  /** 0..10 delivery score from the wave alone */
  voiceScore: number;
}

const SR = 16000;
const HOP = 800; // 50 ms
const ENVELOPE_POINTS = 72;
const MAX_CLIP_SEC = 240;

const FILLERS: Record<Lang, string[]> = {
  ru: ["ну", "эм", "эээ", "ээ", "э", "эм-м", "мм", "ммм", "типа", "как бы", "это самое", "короче", "блин", "значит", "вот", "так сказать", "в общем"],
  en: ["um", "uh", "uhm", "er", "erm", "hmm", "like", "you know", "i mean", "sort of", "kind of", "basically", "actually", "so yeah"],
  kk: ["яғни", "енді", "әлгі", "сосын", "негізі", "мынау", "бәсе", "ал енді", "қысқасы", "әлгіндей", "былай", "короче", "типа", "вот", "как бы", "ну", "ммм", "эээ", "ээ", "эм", "э"],
};

// Whisper drops hesitations unless the prompt itself contains them.
const VERBATIM_PROMPT: Record<Lang, string> = {
  ru: "Эм, ну, ээ... как бы, типа, вот. Ммм, значит, короче.",
  en: "Um, uh... like, you know, I mean. Hmm, so, basically.",
  kk: "Эм, ну, ээ... яғни, енді, әлгі. Ммм, сосын, негізі.",
};

// ── decoding ────────────────────────────────────────────────────────────────

function decodePcm(raw: Buffer): Promise<Float32Array> {
  return new Promise((resolve, reject) => {
    const ff = spawn("ffmpeg", [
      "-hide_banner", "-loglevel", "error",
      "-i", "pipe:0",
      "-vn", "-ac", "1", "-ar", String(SR), "-t", String(MAX_CLIP_SEC),
      "-f", "s16le", "pipe:1",
    ]);
    const chunks: Buffer[] = [];
    ff.stdout.on("data", (d: Buffer) => chunks.push(d));
    ff.stderr.on("data", () => {});
    ff.on("error", reject);
    ff.on("close", (code) => {
      if (code !== 0) return reject(new Error(`ffmpeg exited ${code}`));
      const buf = Buffer.concat(chunks);
      const n = Math.floor(buf.length / 2);
      const out = new Float32Array(n);
      for (let i = 0; i < n; i++) out[i] = buf.readInt16LE(i * 2) / 32768;
      resolve(out);
    });
    ff.stdin.on("error", () => {}); // ffmpeg may close stdin early on bad input
    ff.stdin.end(raw);
  });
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

interface Frames {
  db: Float32Array;
  /** fundamental frequency in Hz, 0 = unvoiced */
  f0: Float32Array;
}

function frameFeatures(pcm: Float32Array): Frames {
  const nF = Math.max(0, Math.floor((pcm.length - HOP) / HOP) + 1);
  const db = new Float32Array(nF);
  const f0 = new Float32Array(nF);
  // pitch on a 2× downsampled signal: 8 kHz, lags for 70..420 Hz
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
  // voiced threshold relative to this take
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
const st = (hz: number, ref: number) => 12 * Math.log2(hz / ref);

// ── word timestamps ─────────────────────────────────────────────────────────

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

const normWord = (w: string) => w.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}-]/gu, "");

function findFillers(words: Word[], lang: Lang): { word: string; t: number; dur: number }[] {
  const list = FILLERS[lang] ?? FILLERS.ru;
  const single = new Set(list.filter((f) => !f.includes(" ")));
  const multi = list.filter((f) => f.includes(" ")).map((f) => f.split(" "));
  const out: { word: string; t: number; dur: number }[] = [];
  const nw = words.map((x) => normWord(x.w));
  for (let i = 0; i < nw.length; i++) {
    const m = multi.find((p) => p.every((part, j) => nw[i + j] === part));
    if (m) {
      out.push({ word: m.join(" "), t: words[i].start, dur: words[i + m.length - 1].end - words[i].start });
      i += m.length - 1;
      continue;
    }
    // «ээ», «эээ», «ммм» come in any length
    const w = nw[i].replace(/^(э)\1+$/, "ээ").replace(/^(м)\1+$/, "ммм").replace(/^e+h*$/, "eh");
    if (single.has(nw[i]) || single.has(w)) {
      // «вот»/«значит»/«like» are fillers only when not doing real work — count
      // them only next to a pause or another filler, to keep false hits low
      const soft = ["вот", "значит", "like", "actually", "енді", "сосын"].includes(nw[i]);
      if (soft) {
        const gapBefore = i > 0 ? words[i].start - words[i - 1].end : 1;
        const gapAfter = i < words.length - 1 ? words[i + 1].start - words[i].end : 1;
        if (gapBefore < 0.25 && gapAfter < 0.25) continue;
      }
      out.push({ word: nw[i], t: words[i].start, dur: Math.max(0.1, words[i].end - words[i].start) });
    }
  }
  return out;
}

// ── events from the wave ────────────────────────────────────────────────────

const FPS = SR / HOP; // frames per second (20)

function waveEvents(fr: Frames, clip: number, words: Word[]) {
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
  const wordsAround = (t: number) =>
    words.filter((w) => w.end > t - 0.6 && w.start < t + 0.9).map((w) => w.w).join(" ").trim() || undefined;

  // smoothed loudness (0.5 s)
  const sm = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0;
    for (let j = Math.max(0, i - 5); j <= Math.min(n - 1, i + 5); j++) if (speaking[j]) { s += db[j]; c++; }
    sm[i] = c ? s / c : -120;
  }

  // 1) long pauses inside the speech (hesitation)
  if (firstSpeech >= 0) {
    let run = 0;
    for (let i = firstSpeech; i <= lastSpeech; i++) {
      if (!speaking[i]) run++;
      else {
        if (run >= FPS * 1.3) {
          const t = (i - run) / FPS;
          events.push({ clip, t, dur: run / FPS, kind: "pause", severity: run >= FPS * 2.5 ? 3 : run >= FPS * 1.8 ? 2 : 1 });
        }
        run = 0;
      }
    }
  }

  // 2) quiet stretches: still talking but ≥7 dB under the take's own level for ≥0.8 s
  let qStart = -1;
  for (let i = 0; i <= n; i++) {
    const quiet = i < n && speaking[i] && sm[i] < refDb - 7;
    if (quiet && qStart < 0) qStart = i;
    if (!quiet && qStart >= 0) {
      const len = i - qStart;
      if (len >= FPS * 0.8) {
        const drop = refDb - median(Array.from(sm.slice(qStart, i)));
        const t = qStart / FPS;
        events.push({ clip, t, dur: len / FPS, kind: "quiet", severity: drop > 13 ? 3 : drop > 10 ? 2 : 1, word: wordsAround(t + len / FPS / 2) });
      }
      qStart = -1;
    }
  }

  // 3) voice breaks: a sudden pitch jump (> 5 semitones) between neighbouring
  //    voiced frames that snaps back or is followed by a dropout
  const voicedF0 = Array.from(f0).filter((v) => v > 0);
  const refF0 = median(voicedF0) || 150;
  let lastBreak = -99;
  for (let i = 1; i < n - 2; i++) {
    if (!(f0[i] > 0 && f0[i - 1] > 0)) continue;
    const jump = Math.abs(st(f0[i], f0[i - 1]));
    // octave errors of the tracker look like exactly ±12 st — skip those
    if (jump > 5 && Math.abs(jump - 12) > 1.2) {
      const back = f0[i + 1] > 0 ? Math.abs(st(f0[i + 1], f0[i - 1])) < 2.5 : f0[i + 2] === 0;
      if (back && i - lastBreak > FPS * 1.5) {
        const t = i / FPS;
        events.push({ clip, t, dur: 0.15, kind: "break", severity: jump > 8 ? 3 : 2, word: wordsAround(t) });
        lastBreak = i;
      }
    }
  }

  // 4) unsteady: 1.5 s windows of voiced speech with a shaky pitch (frame-to-frame
  //    jitter) or a wobbling loudness
  const W = Math.round(FPS * 1.5);
  let lastUnsteady = -99;
  for (let s = 0; s + W <= n; s += Math.round(W / 2)) {
    const diffs: number[] = [], levels: number[] = [];
    for (let i = s + 1; i < s + W; i++) {
      if (f0[i] > 0 && f0[i - 1] > 0) {
        const d = Math.abs(st(f0[i], f0[i - 1]));
        if (d < 5) diffs.push(d);
      }
      if (speaking[i]) levels.push(db[i]);
    }
    if (diffs.length < W * 0.4) continue;
    const jitter = diffs.reduce((a, b) => a + b, 0) / diffs.length;
    const mean = levels.reduce((a, b) => a + b, 0) / Math.max(1, levels.length);
    const sd = Math.sqrt(levels.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, levels.length));
    if ((jitter > 1.6 || sd > 7.5) && s - lastUnsteady > W * 2) {
      const t = s / FPS;
      events.push({ clip, t, dur: W / FPS, kind: "unstable", severity: jitter > 2.3 || sd > 9.5 ? 3 : jitter > 1.9 || sd > 8.5 ? 2 : 1, word: wordsAround(t + 0.75) });
      lastUnsteady = s;
    }
  }

  // 5) rushing: a 4-word-plus burst well above the speaker's own pace
  if (words.length >= 12) {
    const span = (words[words.length - 1].end - words[0].start) || 1;
    const avgRate = words.length / span;
    let lastRush = -99;
    for (let i = 0; i + 6 <= words.length; i++) {
      const d = words[i + 5].end - words[i].start;
      if (d > 0 && 6 / d > Math.max(avgRate * 1.6, 4.2) && words[i].start - lastRush > 4) {
        events.push({ clip, t: words[i].start, dur: d, kind: "rush", severity: 6 / d > avgRate * 2 ? 2 : 1, word: words.slice(i, i + 6).map((w) => w.w).join(" ") });
        lastRush = words[i].start;
      }
    }
  }

  // envelope for drawing
  const env: number[] = [];
  const lo = floor, hi = Math.max(refDb + 6, floor + 20);
  for (let p = 0; p < ENVELOPE_POINTS; p++) {
    const a = Math.floor((p * n) / ENVELOPE_POINTS), b = Math.max(a + 1, Math.floor(((p + 1) * n) / ENVELOPE_POINTS));
    let m = -120;
    for (let i = a; i < Math.min(n, b); i++) m = Math.max(m, db[i]);
    env.push(Math.max(0, Math.min(1, (m - lo) / (hi - lo))));
  }

  const pitchRange = voicedF0.length > 10
    ? st(voicedF0.slice().sort((a, b) => a - b)[Math.floor(voicedF0.length * 0.9)], voicedF0.slice().sort((a, b) => a - b)[Math.floor(voicedF0.length * 0.1)])
    : 0;
  const spokenDb = Array.from(sm).filter((v) => v > -120);
  const m = spokenDb.reduce((a, b) => a + b, 0) / Math.max(1, spokenDb.length);
  const sd = Math.sqrt(spokenDb.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, spokenDb.length));
  return { events, env, pitchRange, loudSd: sd, refF0, speechSec: speaking.filter(Boolean).length / FPS };
}

// ── text ────────────────────────────────────────────────────────────────────

function fmtT(sec: number) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function fallbackText(lang: Lang, stats: OscarReport["stats"]): Pick<OscarReport, "summary" | "strengths" | "tips" | "drills"> {
  const L = <T,>(v: { ru: T; en: T; kk: T }) => v[lang];
  const tips: string[] = [];
  if (stats.fillers >= 2) tips.push(L({ ru: "Вместо «эм» и «ну» делай короткую паузу — тишина звучит увереннее.", en: "Swap «um» and «uh» for a short pause — silence sounds more confident.", kk: "«Эм» мен «ну» орнына қысқа үзіліс жасаңыз — үнсіздік сенімдірек естіледі." }));
  if (stats.quietSpots) tips.push(L({ ru: "К концу фраз голос садится — держи опору дыхания до последнего слова.", en: "Your voice fades at the ends of phrases — keep breath support to the last word.", kk: "Сөйлем соңында дауыс бәсеңдейді — тыныс тірегін соңғы сөзге дейін ұстаңыз." }));
  if (stats.breaks) tips.push(L({ ru: "Голос срывался — расслабь горло и начинай фразу на выдохе, не на зажиме.", en: "Your voice cracked — relax the throat and start phrases on the out-breath.", kk: "Дауыс үзілді — тамақты босатып, сөйлемді дем шығарғанда бастаңыз." }));
  if (stats.pitchRangeSt > 0 && stats.pitchRangeSt < 4) tips.push(L({ ru: "Речь звучит монотонно — выделяй голосом главное слово в каждой фразе.", en: "It sounds a bit flat — lift the key word of each phrase with your voice.", kk: "Сөз бір сарынды — әр сөйлемдегі негізгі сөзді дауыспен ерекшелеңіз." }));
  if (!tips.length) tips.push(L({ ru: "Хорошая подача! Попробуй добавить паузу перед главной мыслью.", en: "Nice delivery! Try a pause right before your main point.", kk: "Жақсы жеткіздіңіз! Негізгі ойдың алдында үзіліс жасап көріңіз." }));
  return {
    summary: L({ ru: "Oscar послушал твою запись и отметил на таймлайне моменты, над которыми стоит поработать.", en: "Oscar listened to your take and marked the moments worth working on.", kk: "Oscar жазбаңызды тыңдап, жұмыс істеуге тұрарлық сәттерді белгіледі." }),
    strengths: [],
    tips: tips.slice(0, 3),
    drills: [
      {
        type: "breathing",
        title: L({ ru: "Дыхание 4-4-6", en: "4-4-6 breathing", kk: "4-4-6 тынысы" }),
        text: L({ ru: "Вдох носом на 4 счёта, задержка на 4, медленный выдох на «с-с-с» на 6. Повтори 5 раз.", en: "Breathe in through the nose for 4, hold for 4, breathe out slowly on «sss» for 6. Repeat 5 times.", kk: "Мұрынмен 4 санап дем алыңыз, 4 санап ұстаңыз, «с-с-с» деп 6 санап баяу шығарыңыз. 5 рет қайталаңыз." }),
        why: L({ ru: "Даёт опору голосу и убирает срывы.", en: "Gives your voice support and stops the cracks.", kk: "Дауысқа тірек беріп, үзілістерді азайтады." }),
      },
    ],
  };
}

async function writeReview(
  lang: Lang, kind: string, kid: boolean, gender: string | undefined,
  clips: { label: string; transcript: string; text?: string }[],
  stats: OscarReport["stats"], events: OscarEvent[],
): Promise<Pick<OscarReport, "summary" | "strengths" | "tips" | "drills"> | null> {
  const evLines = events.slice(0, 14).map((e) => `- clip ${e.clip + 1} @${fmtT(e.t)} ${e.kind} (sev ${e.severity})${e.word ? ` «${e.word}»` : ""}`).join("\n");
  const genderLine = lang === "ru"
    ? gender === "female" ? "Обращайся в женском роде." : gender === "male" ? "Обращайся в мужском роде." : "Пол не указан: избегай форм прошедшего времени о игроке."
    : "";
  const outLang = lang === "ru" ? "Russian" : lang === "kk" ? "Kazakh (respectful «сіз» form)" : "English";
  const system = `You are Oscar v6.7, the royal speech coach of the King Speech app. You get MEASURED facts about a player's recording: a timeline of voice events found in the real audio wave (break = voice cracked, quiet = got noticeably quieter, unstable = shaky pitch/loudness, pause = long hesitation, filler = filler word, rush = sped up), plus stats and transcripts.
Write a short, concrete, warm but honest review. Refer to moments by their time (e.g. «на 0:14»). Do not invent problems that are not in the data. ${kid ? "The speaker is a CHILD under 14: very simple words, praise first, at most 2 tips, playful drills." : ""}
Drills: 1–2 exercises aimed at the biggest weak spot — a breathing exercise ("breathing"), a NEW short tongue twister in ${outLang} that trains the problem sounds or pace ("tongue"), or a voice exercise ("voice"). Each: title (2–4 words), text (what exactly to do / the tongue twister itself, ≤ 260 chars), why (≤ 90 chars).
Write all user-facing text in ${outLang}. ${genderLine}
Return STRICTLY JSON: {"summary":"2 sentences","strengths":["≤2 short items"],"tips":["2–3 tips, each ≤ 140 chars, tied to the timeline"],"drills":[{"type":"breathing|tongue|voice","title":"","text":"","why":""}]}`;
  const user = JSON.stringify({
    levelKind: kind,
    stats,
    timeline: evLines || "(no notable events)",
    clips: clips.map((c) => ({ label: c.label, said: c.transcript.slice(0, 1200), expectedText: c.text?.slice(0, 400) })),
  });
  try {
    const out = await chatComplete({ system, user, maxTokens: lang === "kk" ? 1400 : 900, json: true });
    const j = JSON.parse(out || "{}");
    const strs = (a: any, max: number) => (Array.isArray(a) ? a.filter((x) => typeof x === "string" && x.trim()).slice(0, max) : []);
    const drills: OscarDrill[] = (Array.isArray(j.drills) ? j.drills : [])
      .filter((d: any) => d && typeof d.text === "string")
      .slice(0, 2)
      .map((d: any) => ({
        type: d.type === "tongue" || d.type === "voice" ? d.type : "breathing",
        title: String(d.title ?? "").slice(0, 60),
        text: String(d.text).slice(0, 320),
        why: String(d.why ?? "").slice(0, 120),
      }));
    if (typeof j.summary !== "string" || !drills.length) return null;
    return { summary: j.summary, strengths: strs(j.strengths, 2), tips: strs(j.tips, 3), drills };
  } catch (err) {
    console.warn("[oscar] review failed:", err);
    return null;
  }
}

// ── entry point ─────────────────────────────────────────────────────────────

export async function analyzeOscarDeep(input: {
  clips: { audio: Buffer; label: string; text?: string }[];
  lang: Lang;
  kind: string;
  kid: boolean;
  gender?: string;
}): Promise<OscarReport> {
  const { lang } = input;
  const perClip = await Promise.all(
    input.clips.map(async (c, i) => {
      const pcm = await decodePcm(c.audio);
      const [fr, tr] = [frameFeatures(pcm), await transcribeWords(pcm, lang)];
      const w = waveEvents(fr, i, tr.words);
      const fillers = findFillers(tr.words, lang);
      return { i, c, pcm, tr, w, fillers, durationSec: pcm.length / SR };
    }),
  );

  const events: OscarEvent[] = [];
  const fillerCount = new Map<string, number>();
  let words = 0, speechSec = 0, pitchRange = 0, loudSd = 0;
  for (const p of perClip) {
    events.push(...p.w.events);
    for (const f of p.fillers) {
      events.push({ clip: p.i, t: f.t, dur: f.dur, kind: "filler", word: f.word, severity: 1 });
      fillerCount.set(f.word, (fillerCount.get(f.word) ?? 0) + 1);
    }
    words += p.tr.words.length || p.tr.text.split(/\s+/).filter(Boolean).length;
    speechSec += p.w.speechSec;
    pitchRange += p.w.pitchRange * p.durationSec;
    loudSd += p.w.loudSd * p.durationSec;
  }
  const totalSec = perClip.reduce((a, p) => a + p.durationSec, 0) || 1;
  events.sort((a, b) => a.clip - b.clip || a.t - b.t);
  // keep the timeline readable: at most 4 of a kind per clip, strongest first
  const kept: OscarEvent[] = [];
  for (const p of perClip) {
    for (const k of ["break", "quiet", "unstable", "pause", "filler", "rush"] as OscarEventKind[]) {
      kept.push(...events.filter((e) => e.clip === p.i && e.kind === k).sort((a, b) => b.severity - a.severity).slice(0, k === "filler" ? 6 : 4));
    }
  }
  kept.sort((a, b) => a.clip - b.clip || a.t - b.t);

  const count = (k: OscarEventKind) => kept.filter((e) => e.kind === k).length;
  const fillers = Array.from(fillerCount.values()).reduce((a, b) => a + b, 0);
  const stats: OscarReport["stats"] = {
    durationSec: Math.round(totalSec),
    words,
    wpm: speechSec > 3 ? Math.round((words / speechSec) * 60) : 0,
    fillers,
    fillerWords: Array.from(fillerCount.entries()).map(([word, c]) => ({ word, count: c })).sort((a, b) => b.count - a.count).slice(0, 6),
    pauses: count("pause"),
    breaks: count("break"),
    quietSpots: count("quiet"),
    unsteady: count("unstable"),
    pitchRangeSt: Math.round((pitchRange / totalSec) * 10) / 10,
    steadiness: Math.round(Math.max(0, Math.min(100, 100 - ((loudSd / totalSec) - 3) * 12))),
  };

  // delivery score from the wave: start at 10, take off per minute of speech
  const perMin = (x: number) => x / Math.max(0.5, totalSec / 60);
  let voiceScore = 10
    - Math.min(2.5, perMin(stats.breaks) * 0.9)
    - Math.min(2, perMin(stats.quietSpots) * 0.6)
    - Math.min(1.5, perMin(stats.unsteady) * 0.5)
    - Math.min(1.5, perMin(stats.pauses) * 0.4)
    - Math.min(2, perMin(fillers) * 0.35)
    - (stats.pitchRangeSt > 0 && stats.pitchRangeSt < 4 ? 0.8 : 0);
  if (input.kid) voiceScore = 10 - (10 - voiceScore) * 0.6;
  voiceScore = Math.round(Math.max(1, Math.min(10, voiceScore)) * 10) / 10;

  const clips = perClip.map((p) => ({ label: p.c.label, durationSec: Math.round(p.durationSec * 10) / 10, envelope: p.w.env, transcript: p.tr.text }));
  const review = (await writeReview(lang, input.kind, input.kid, input.gender, perClip.map((p) => ({ label: p.c.label, transcript: p.tr.text, text: p.c.text })), stats, kept))
    ?? fallbackText(lang, stats);

  return { version: "6.7", clips, events: kept, stats, voiceScore, ...review };
}
