import { MAX_RETAKES } from "@/constants/retakes";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, Platform, ActivityIndicator, ScrollView } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  SlideInRight,
  SlideOutLeft,
  ZoomIn,
  Keyframe,
  Easing,
} from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import NextChevron from "@/components/NextChevron";
import * as Haptics from "@/lib/haptics";
import WaveformVoiceRecorder from "@/components/WaveformVoiceRecorder";
import { WavePill, WavePlayButton, WaveBars } from "@/components/VoiceWave";
import { toneFor, aspectsFromScore10 } from "@/components/ScoreFlower";
import { analyzeGenericTask, type TaskAnalysisResult } from "@/services/analyzeGenericTask";
import { scoreLiteracy, type LiteracyResult } from "@/services/literacyScore";
import { judgeAnswer, type AnswerJudge } from "@/services/answerJudge";
import { checkTextAccuracy, type TextAccuracy } from "@/services/textAccuracy";
import type { SpeechAnalysis } from "@/services/speechAnalysis";
import type { Task } from "@/context/GameContext";
import { useGame , getRankForSection } from "@/context/GameContext";
import CoinIcon from "@/components/CoinIcon";
import { brand } from "@/constants/colors";
import { readableText } from "@/constants/pathPalette";
import { useTheme } from "@/context/ThemeContext";
import { pickLang, type Lang } from "@/context/LangContext";
import { aggregateAnalyses } from "@/services/analyzeGenericTask";
import RoundStar from "@/components/RoundStar";
import OscarMascot from "@/components/OscarMascot";
import LevelCorridor, { useCorridor } from "@/components/LevelCorridor";
import OscarDeepReport from "@/components/oscar/OscarDeepReport";
import { hasAiConsent } from "@/lib/aiConsent";
import { useRoyalAccess } from "@/lib/subscription";
import type { OscarClip } from "@/services/oscarDeep";
import { rs } from "@/lib/responsive";
import { hintForQuestion } from "@/constants/interviewHints";
import { InterviewHint, ChallengeWords, ChallengeResultRow, HINT_LAYOUT } from "@/components/interview/InterviewExtras";
import {
  INTERVIEW_CHALLENGE_WORDS,
  INTERVIEW_TIPS,
  pickRandom,
  type SpeechTip,
} from "@/constants/speechTips";
import { loadSeen, markSeen, pickLeastSeen } from "@/lib/seenRotation";
import { matchChallengeWords, CHALLENGE_SHARE, type ChallengeResult } from "@/services/challengeWords";
import { getModuleFromLevelId } from "@/constants/contentLoader";


// ───────────────────────────────────────────────────────────────────────────
// One-task-per-screen flow for generic "speak this" levels (tongue twisters,
// interview levels, articulation…). Each task fills the screen with big, airy
// typography (ref: Agency/Studio) inside a violet "ticket" card (ref: Spiritual
// Growth). Recording → a very short score summary → the record control morphs
// into a gold "Next" pill. Advancing swaps the text card to the next task. After
// the LAST task, the screen darkens and the parent blooms the aggregate flower.
//
// Interview levels take a different route (isInterview): a clean theme
// background, a white question card whose text fades in, and — crucially —
// answers are NOT analyzed one-by-one. The player records an answer and moves
// straight to the next question; analysis for answers 1..n-1 runs in the
// background, the final answer is awaited, and a developer report (transcripts
// + score breakdown) is shown before the level's aggregate flower.
// ───────────────────────────────────────────────────────────────────────────

// Interview / tongue-twister card motion. The first card, as the corridor lifts,
// fades in and grows a little into place; later cards swap with a short pause
// between the old one leaving and the new one arriving.
const FIRST_CARD_IN = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.86 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.out(Easing.cubic) },
}).duration(650).delay(120);
const CARD_OUT_MS = 220, CARD_GAP_MS = 180, CARD_IN_MS = 340;

interface Props {
  tasks: Task[];
  levelId: string;
  levelNumber: number;
  title: string;
  subtitle?: string;
  accent: string;
  /** Full-screen background behind the flow (module palette). Text on it adapts. */
  screenBg?: string;
  /** Interview flow: clean bg, white card, deferred analysis, AI judge + literacy. */
  isInterview?: boolean;
  /** Interview only: alternate question variants per task slot, for the
   *  "Другой вопрос" replace button. */
  interviewVariants?: string[][] | null;
  /** Tongue-twister flow: same clean/deferred UI, but scored on text accuracy
   *  (no literacy, no AI judge). */
  isTongue?: boolean;
  colors: import("@/constants/colors").AppColors;
  isDark: boolean;
  lang: Lang;
  topPad: number;
  bottomPad: number;
  onTaskScored: (taskNumber: number, score: number) => void;
  onAllComplete: (payload: {
    scores: number[];
    analyses: SpeechAnalysis[];
    durationSec: number;
  }) => void;
  onExit: () => void;
  /** the final score screen is up — the parent pays the level's coins here */
  onResultsReady?: (scores: number[]) => void;
}

type Phase = "record" | "analyzing" | "scored";

interface DevRow {
  question: string;
  transcript: string;
  durationSec: number;
  analysis: SpeechAnalysis;
  literacy?: LiteracyResult; // interview only
  ai?: AnswerJudge; // interview only
  accuracy?: TextAccuracy; // tongue-twister only
  challenge?: ChallengeResult; // interview «особое задание» question only
  own: number; // autonomous score (0..10)
  overall10: number; // final per-answer score
}

// Autonomous ("own") weights: literacy dominates. Tempo & pauses are NOT scored
// (internal signals per the spec).
const V2_WEIGHTS = { literacy: 0.4, confidence: 0.2, expressiveness: 0.18, clarity: 0.14, volume: 0.08 };
// Final blend: 70% autonomous mechanism + 30% AI judge. AI is relevance-first:
// a fluent answer that misses the question must not score like a good one.
const AI_SHARE = 0.3;
const AI_RELEVANCE_W = 0.7; // "did they answer the question" — the primary AI signal
const AI_COMPETENCE_W = 0.3;

function autonomousOverall(a: SpeechAnalysis, lit: LiteracyResult): number {
  const s = a.score;
  const litPart = lit.available ? lit.overall10 : s.overall; // fall back if no transcript
  return (
    V2_WEIGHTS.literacy * litPart +
    V2_WEIGHTS.confidence * (s.confidence ?? 0) +
    V2_WEIGHTS.expressiveness * (s.expressiveness ?? 0) +
    V2_WEIGHTS.clarity * (s.clarity ?? 0) +
    V2_WEIGHTS.volume * (s.volume ?? 0)
  );
}

// Tongue-twister: no literacy (the text is fixed). Clarity, volume and
// confidence carry the score (Dec 2026); text accuracy still counts, but a
// loud, crisp, confident take matters more than every word being caught by
// speech recognition.
const TONGUE_WEIGHTS = { accuracy: 0.2, clarity: 0.3, confidence: 0.23, expressiveness: 0.05, volume: 0.22 };

function tongueOverall(a: SpeechAnalysis, acc: TextAccuracy): number {
  const s = a.score;
  const accPart = acc.available ? acc.score10 : s.overall;
  return (
    TONGUE_WEIGHTS.accuracy * accPart +
    TONGUE_WEIGHTS.clarity * (s.clarity ?? 0) +
    TONGUE_WEIGHTS.confidence * (s.confidence ?? 0) +
    TONGUE_WEIGHTS.expressiveness * (s.expressiveness ?? 0) +
    TONGUE_WEIGHTS.volume * (s.volume ?? 0)
  );
}

// Blend the autonomous score with the AI judge. When the AI is unavailable
// (overloaded / offline / timed out) the autonomous score stands alone.
function blendFinal(own: number, ai: AnswerJudge): number {
  if (!ai.available || ai.relevance == null || ai.competence == null) return own;
  const aiScore = AI_RELEVANCE_W * ai.relevance + AI_COMPETENCE_W * ai.competence;
  return (1 - AI_SHARE) * own + AI_SHARE * aiScore;
}

// Fairness caps for an interview answer (Dec 2026): the voice alone can't
// carry an answer that says almost nothing or talks past the question.
//   • under 3 words — nothing to grade: 0;
//   • under 15 words — too short to really answer: at most 5;
//   • the AI judge says it's off-topic (relevance ≤ 3): at most 4;
//     only partly on topic (≤ 5): at most 6.5.
function fairInterviewScore(score: number, words: number, ai: AnswerJudge): number {
  let cap = 10;
  if (words < 3) return 0;
  if (words < 15) cap = Math.min(cap, 5);
  if (ai.available && ai.relevance != null) {
    if (ai.relevance <= 3) cap = Math.min(cap, 4);
    else if (ai.relevance <= 5) cap = Math.min(cap, 6.5);
  }
  return Math.max(0, Math.min(cap, score));
}

// Recorded answer audio is kept ONLY in memory for the duration of the level so
// the player can replay it. Nothing is written to durable storage; temp files
// used for native playback are deleted on unmount (see the cleanup effect).
interface AnswerAudio {
  base64: string;
  mime: string;
  durationSec: number;
}

/** Replay waveform per answer slot (normalized 0..1 bars), kept in memory only. */
type Waveform = number[];

function base64ToBlob(b64: string, mime: string): Blob {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

// Score with the trailing ".0" trimmed: 10.0 -> "10", 7.0 -> "7", 7.5 -> "7.5".
function fmtScore(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

function verdictLabel(v: AnswerJudge["verdict"], lang: Lang): string {
  if (v === "yes") return pickLang(lang, { ru: "Ответ по теме", en: "On topic", kk: "Тақырып бойынша жауап" });
  if (v === "partial") return pickLang(lang, { ru: "Частично по теме", en: "Partly on topic", kk: "Ішінара тақырып бойынша" });
  if (v === "off") return pickLang(lang, { ru: "Не по теме", en: "Off topic", kk: "Тақырыптан тыс" });
  return pickLang(lang, { ru: "Разбор от Оскара", en: "Oscar's review", kk: "Оскардың талдауы" });
}

export default function TaskFlowView({
  tasks,
  levelId,
  levelNumber,
  title,
  subtitle,
  accent,
  screenBg,
  isInterview = false,
  interviewVariants = null,
  isTongue = false,
  colors,
  isDark,
  lang,
  topPad,
  bottomPad,
  onTaskScored,
  onAllComplete,
  onExit,
  onResultsReady,
}: Props) {
  // Interview and tongue-twister levels share the same clean/deferred UI.
  const deferred = isInterview || isTongue;
  // Ink that reads on the palette background (which may be light OR dark,
  // independent of theme). Falls back to the theme text color.
  const ink = screenBg ? readableText(screenBg) : colors.text;
  const inkSoft = ink === "#FFFFFF" ? "rgba(255,255,255,0.62)" : "rgba(20,22,26,0.6)";
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("record");
  // A take has started: the interview hint can no longer be opened.
  const [takeStarted, setTakeStarted] = useState(false);

  // "Другой вопрос" (interview): swap the shown question for a variant. Costs
  // coins, capped at 2 replacements per question slot.
  const { coins, spendCoins } = useGame();
  const REPLACE_Q_COST = 30;
  const MAX_REPLACES = 2;
  const [questionOverrides, setQuestionOverrides] = useState<Record<number, string>>({});
  const [replaceCounts, setReplaceCounts] = useState<Record<number, number>>({});
  // Effective question text for slot i, honoring any replacement. Used for BOTH
  // the on-screen card and the analysis/AI-judge input so scoring matches what
  // the player actually answered.
  const questionAt = (i: number) =>
    questionOverrides[i] ?? (tasks[i]?.content || "");
  const [current, setCurrent] = useState<SpeechAnalysis | null>(null);

  // Interview hints: advice matched to the kind of question (an opinion, a
  // choice, a story…; «расскажи о себе» gets the ПУП formula). Questions of no
  // particular kind get a general tip, rotating so the player meets new ones.
  const [hintTips, setHintTips] = useState<SpeechTip[]>([]);
  useEffect(() => {
    if (!isInterview) return;
    let alive = true;
    loadSeen("interview_tips").then(() => {
      if (!alive) return;
      const picked = pickLeastSeen("interview_tips", INTERVIEW_TIPS, tasks.length);
      markSeen("interview_tips", picked.map((t) => t.id));
      setHintTips(picked);
    });
    return () => {
      alive = false;
    };
  }, [isInterview, tasks.length]);
  const hintFor = (i: number): SpeechTip | null => {
    if (!isInterview) return null;
    return hintForQuestion(questionAt(i)) ?? hintTips[i] ?? null;
  };

  // «Особое задание» on the last interview question: tie 3 words (ranks 1–2)
  // or 5 words (rank 3+) into the answer. Scored on how many were used.
  const challengeIndex = isInterview ? tasks.length - 1 : -1;
  const [challengeWords] = useState<string[]>(() => {
    if (!isInterview) return [];
    const rank = getRankForSection(getModuleFromLevelId(levelId)).index;
    return pickRandom(INTERVIEW_CHALLENGE_WORDS[lang] ?? INTERVIEW_CHALLENGE_WORDS.ru, rank <= 2 ? 3 : 5);
  });
  const [emptyTake, setEmptyTake] = useState(false);
  const [darken, setDarken] = useState(false);

  // Interview-only state.
  // The quote «corridor» before interview / tongue-twister levels
  // (components/LevelCorridor): shorter on paid plans, which can also switch
  // it off. null while the plan is still loading — the first card waits.
  const corridorCfg = useCorridor();
  const [corridor, setCorridor] = useState<boolean | null>(null);
  useEffect(() => {
    if (corridorCfg.ready && corridor === null) setCorridor(deferred && corridorCfg.show);
  }, [corridorCfg.ready]);
  // true until the first task card has been shown (it gets the grow-in entrance)
  const firstCardRef = useRef(true);
  useEffect(() => {
    if (corridor !== false || !deferred) return;
    const id = setTimeout(() => { firstCardRef.current = false; }, 0);
    return () => clearTimeout(id);
  }, [corridor, deferred]);
  const [devRows, setDevRows] = useState<DevRow[] | null>(null);
  // Oscar v6.7 (Royal / Emperor): the deep review replaces the breakdown.
  const { hasRoyal } = useRoyalAccess();
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  // Replay progress (0..1) of the answer currently playing — drives the
  // playhead of the Figma "Recorder bar · Playback" in the breakdown.
  const [playProgress, setPlayProgress] = useState(0);
  const { theme, themeMode } = useTheme();

  const analysesRef = useRef<SpeechAnalysis[]>([]);
  const scoresRef = useRef<number[]>([]);
  const startRef = useRef(Date.now());
  // Background analysis promises, one slot per question (interview flow).
  const pendingRef = useRef<(Promise<TaskAnalysisResult> | null)[]>([]);
  // In-memory recorded answers (never persisted) + active playback handle.
  const audioRef = useRef<(AnswerAudio | null)[]>([]);
  // (after audioRef: the memo reads it while rendering)
  const oscarClips = useMemo<OscarClip[]>(() => {
    if (!devRows || !hasRoyal || !hasAiConsent()) return [];
    const out: OscarClip[] = [];
    audioRef.current.forEach((a, i) => {
      if (!a?.base64) return;
      out.push({
        base64: a.base64,
        mime: a.mime,
        label: isTongue
          ? pickLang(lang, { ru: `Скороговорка ${i + 1}`, en: `Tongue twister ${i + 1}`, kk: `Тіл бұрауыш ${i + 1}` })
          : pickLang(lang, { ru: `Вопрос ${i + 1}`, en: `Question ${i + 1}`, kk: `Сұрақ ${i + 1}` }),
        text: questionAt(i) || undefined,
      });
    });
    return out;
  }, [devRows, hasRoyal]);
  const waveRef = useRef<(Waveform | null)[]>([]);
  const playbackRef = useRef<{ sound?: any; url?: string; el?: any; files: string[] }>({ files: [] });

  // On unmount: drop every in-memory answer, revoke URLs, unload the player and
  // delete any temp files. Leaving the level erases all audio, by design.
  useEffect(() => {
    return () => {
      const pb = playbackRef.current;
      try { pb.el?.pause?.(); } catch {}
      if (pb.url) { try { URL.revokeObjectURL(pb.url); } catch {} }
      if (pb.sound) { try { pb.sound.unloadAsync?.(); } catch {} }
      if (pb.files.length) {
        try {
          const FileSystem = require("expo-file-system/legacy");
          pb.files.forEach((f) => FileSystem.deleteAsync(f, { idempotent: true }).catch(() => {}));
        } catch {}
      }
      audioRef.current = [];
      waveRef.current = [];
    };
  }, []);

  const stopPlayback = async () => {
    const pb = playbackRef.current;
    try { pb.el?.pause?.(); } catch {}
    if (pb.url) { try { URL.revokeObjectURL(pb.url); } catch {} pb.url = undefined; }
    if (pb.sound) { try { await pb.sound.unloadAsync?.(); } catch {} pb.sound = undefined; }
    pb.el = undefined;
    setPlayingIndex(null);
    setPlayProgress(0);
  };

  const playAnswer = async (i: number) => {
    const a = audioRef.current[i];
    if (!a?.base64) return;
    if (playingIndex === i) {
      await stopPlayback();
      return;
    }
    await stopPlayback();
    setPlayingIndex(i);
    if (Platform.OS === "web") {
      try {
        const url = URL.createObjectURL(base64ToBlob(a.base64, a.mime || "audio/webm"));
        const el = new (window as any).Audio(url);
        playbackRef.current.url = url;
        playbackRef.current.el = el;
        el.onended = () => { try { URL.revokeObjectURL(url); } catch {} setPlayingIndex(null); setPlayProgress(0); };
        el.onerror = () => setPlayingIndex(null);
        // MediaRecorder webm blobs often report duration=Infinity — fall back
        // to the recorded length.
        el.ontimeupdate = () => {
          const d = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : a.durationSec;
          if (d > 0) setPlayProgress(Math.min(1, el.currentTime / d));
        };
        await el.play();
      } catch {
        setPlayingIndex(null);
      }
    } else {
      try {
        const FileSystem = require("expo-file-system/legacy");
        const { Audio } = require("@/lib/av");
        const ext = (a.mime?.split("/").pop() || "m4a").replace(/[^a-z0-9]/gi, "") || "m4a";
        const path = `${FileSystem.cacheDirectory}ks_answer_${i}.${ext}`;
        await FileSystem.writeAsStringAsync(path, a.base64, { encoding: "base64" });
        playbackRef.current.files.push(path);
        await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
        const { sound } = await Audio.Sound.createAsync({ uri: path });
        playbackRef.current.sound = sound;
        sound.setOnPlaybackStatusUpdate((s: any) => {
          if (s?.durationMillis > 0 && s?.positionMillis != null) {
            setPlayProgress(Math.min(1, s.positionMillis / s.durationMillis));
          }
          if (s?.didJustFinish) { setPlayingIndex(null); setPlayProgress(0); }
        });
        await sound.playAsync();
      } catch {
        setPlayingIndex(null);
      }
    }
  };

  const total = tasks.length;
  const task = tasks[index];
  const isLast = index >= total - 1;

  // Quote corridor before the interview / tongue twisters (3.5s, 1.75s on paid plans).
  // The timer lives in <LevelCorridor> so press-and-hold can pause it.

  // ── Standard (tongue-twister) flow: analyze each take inline ────────────────
  const handleRecordingComplete = async (durationSeconds: number, audioBase64?: string) => {
    setPhase("analyzing");
    setEmptyTake(false);
    const res = await analyzeGenericTask({
      originalText: task.content || task.instruction || "",
      levelId,
      levelNumber,
      lang,
      durationSeconds,
      audioBase64,
    });
    if (res.kind === "empty") {
      setEmptyTake(true);
      setPhase("record");
      return;
    }
    setCurrent(res.analysis);
    setPhase("scored");
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  };

  const advance = () => {
    if (!current) return;
    const score = current.score.overall;
    analysesRef.current[index] = current;
    scoresRef.current[index] = score;
    onTaskScored(task.taskNumber, score);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }

    if (isLast) {
      // Darken the screen, then hand the aggregate up — the parent blooms the
      // flower on its own dark canvas (continuity: screen fades → flower).
      setDarken(true);
      setTimeout(() => {
        onAllComplete({
          scores: scoresRef.current.slice(),
          analyses: analysesRef.current.slice(),
          durationSec: Math.max(1, Math.floor((Date.now() - startRef.current) / 1000)),
        });
      }, 460);
    } else {
      setCurrent(null);
      setPhase("record");
      setIndex((i) => i + 1);
    }
  };

  // Re-record a scored take at most MAX_RETAKES times per task; then the
  // button is gone (a take that wasn't heard can always be repeated).
  const [retakes, setRetakes] = useState<Record<number, number>>({});
  const canRetake = (retakes[index] ?? 0) < MAX_RETAKES;
  const retryTake = () => {
    if (!canRetake) return;
    setRetakes((r) => ({ ...r, [index]: (r[index] ?? 0) + 1 }));
    setCurrent(null);
    setEmptyTake(false);
    setPhase("record");
  };

  // "Другой вопрос" — swap the current interview question for the next variant.
  const variantsHere = interviewVariants?.[index] ?? null;
  const usedHere = replaceCounts[index] ?? 0;
  // Cap at 2 per the spec, but never beyond the number of distinct alternates.
  const replaceLimit = variantsHere
    ? Math.min(MAX_REPLACES, variantsHere.length - 1)
    : 0;
  const canReplaceQuestion =
    isInterview && phase === "record" && !!variantsHere && usedHere < replaceLimit;

  const replaceQuestion = () => {
    if (!canReplaceQuestion || !variantsHere) return;
    if (coins < REPLACE_Q_COST) return;
    if (!spendCoins(REPLACE_Q_COST)) return;
    // variant[0] is the initial question; replace #1 → [1], #2 → [2] (wrap if
    // fewer variants exist so a replacement always changes the text).
    const nextVariant = variantsHere[(usedHere + 1) % variantsHere.length];
    setQuestionOverrides((m) => ({ ...m, [index]: nextVariant }));
    setReplaceCounts((m) => ({ ...m, [index]: usedHere + 1 }));
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
  };

  // ── Interview flow: record → next immediately; analyze in the background ────
  const emptyAnalysis = (): SpeechAnalysis => ({
    summary: pickLang(lang, { ru: "Ответ не распознан.", en: "Answer not recognized.", kk: "Жауап танылмады." }),
    score: { overall: 0, clarity: 0, confidence: 0, volume: 0, tempo: 0, expressiveness: 0, pauses: 0 },
    strengths: [],
    recommendations: [],
    tip: "",
    transcript: "",
    fillerCount: 0,
    textMatchRatio: null,
    xpBonus: 0,
  });

  const finalizeInterview = async () => {
    // Await every background analysis (answers 1..n-1) plus the final one.
    const results = await Promise.all(
      pendingRef.current.map((p) =>
        (p ?? Promise.resolve<TaskAnalysisResult>({ kind: "empty" })).catch(
          () => ({ kind: "empty" } as TaskAnalysisResult),
        ),
      ),
    );
    const analyses = results.map((r) => (r.kind === "empty" ? emptyAnalysis() : r.analysis));
    analysesRef.current = analyses;
    // Compute the autonomous score, then ask the AI judge (relevance + competence)
    // in parallel. The judge self-times-out and falls back, so this never hangs.
    const rows: DevRow[] = await Promise.all(
      tasks.map(async (t, i): Promise<DevRow> => {
        const analysis = analyses[i] ?? emptyAnalysis();
        const transcript = analysis.transcript || "";
        const question = questionOverrides[i] ?? (t.content || t.title || "");
        const durationSec = audioRef.current[i]?.durationSec ?? 0;
        if (isTongue) {
          // Deterministic word-match against the printed tongue twister — no
          // literacy (fixed text) and no AI judge.
          const accuracy = checkTextAccuracy(question, transcript);
          const own = tongueOverall(analysis, accuracy);
          return { question, transcript, durationSec, analysis, accuracy, own, overall10: own };
        }
        const literacy = scoreLiteracy(transcript, durationSec);
        const own = autonomousOverall(analysis, literacy);
        const judgeQ =
          i === challengeIndex && challengeWords.length
            ? `${question} (${pickLang(lang, { ru: "особое задание: связать в ответе слова", en: "special task: weave these words into the answer", kk: "ерекше тапсырма: жауапта мына сөздерді байланыстыру" })}: ${challengeWords.join(", ")})`
            : question;
        const ai = await judgeAnswer({ question: judgeQ, transcript, lang });
        const blended = blendFinal(own, ai);
        if (i === challengeIndex && challengeWords.length) {
          // Using every word earns the top mark for the special task.
          const challenge = matchChallengeWords(challengeWords, transcript);
          const mixed = (1 - CHALLENGE_SHARE) * blended + CHALLENGE_SHARE * challenge.score10;
          const overall10 = fairInterviewScore(mixed, literacy.words, ai);
          return { question, transcript, durationSec, analysis, literacy, ai, challenge, own, overall10 };
        }
        return { question, transcript, durationSec, analysis, literacy, ai, own, overall10: fairInterviewScore(blended, literacy.words, ai) };
      }),
    );
    // Level score = 90% autonomous + 10% AI (per answer), then averaged.
    scoresRef.current = rows.map((r) => r.overall10);
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    setDevRows(rows);
    onResultsReady?.(scoresRef.current.slice());
  };

  const handleInterviewRecorded = (
    durationSeconds: number,
    audioBase64?: string,
    mimeType?: string,
    waveform?: number[],
  ) => {
    const i = index;
    const t = tasks[i];
    waveRef.current[i] = waveform && waveform.length ? waveform : null;
    // Keep the take in memory only (for replay) — never written to storage.
    if (audioBase64) {
      audioRef.current[i] = {
        base64: audioBase64,
        mime: mimeType || (Platform.OS === "web" ? "audio/webm" : "audio/m4a"),
        durationSec: durationSeconds,
      };
    }
    // Kick off analysis in the background and stash its promise.
    pendingRef.current[i] = analyzeGenericTask({
      originalText: questionOverrides[i] ?? (t.content || t.instruction || ""),
      levelId,
      levelNumber,
      lang,
      durationSeconds,
      audioBase64,
    });
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    if (i >= total - 1) {
      // Final answer: wait for the whole batch, then show the dev report.
      setPhase("analyzing");
      void finalizeInterview();
    } else {
      // Move straight to the next question — no waiting on analysis.
      setIndex(i + 1);
    }
  };

  // Dev report "continue" → hand the aggregate up (flower → victory).
  const finishFromDev = () => {
    void stopPlayback();
    // Level completion is committed atomically by the parent's onAllComplete
    // (completeAllTasksForLevel) — completing tasks one-by-one here read stale
    // state and lost all but the last, so the level looked unfinished on exit.
    setDevRows(null);
    setDarken(true);
    setTimeout(() => {
      onAllComplete({
        scores: scoresRef.current.slice(),
        analyses: analysesRef.current.slice(),
        durationSec: Math.max(1, Math.floor((Date.now() - startRef.current) / 1000)),
      });
    }, 300);
  };

  const kindLabel = levelId.startsWith("tonguetwister")
    ? pickLang(lang, { ru: "Скороговорка", en: "Tongue twister", kk: "Тіл бұрауыш" })
    : pickLang(lang, { ru: "Задание", en: "Task", kk: "Тапсырма" });

  const isDarkTheme = themeMode === "dark";
  // Figma stroke/shape — the 2pt hairline around cards.
  const shapeStroke = isDarkTheme ? "rgba(240,238,233,0.06)" : "rgba(38,38,40,0.08)";
  const cardBg = deferred ? theme.card : undefined;
  const replaceDisabled = !canReplaceQuestion || coins < REPLACE_Q_COST;

  return (
    <View style={{ flex: 1 }}>
      {/* Header: exit + numbered step progress (Figma "Step progress" 174:1892) */}
      <View style={[st.header, { paddingTop: topPad + rs(8) }]}>
        <Pressable onPress={onExit} hitSlop={12} style={({ pressed }) => [st.exitBtn, { opacity: pressed ? 0.6 : 1 }]}>
          <Ionicons name="close" size={rs(22)} color={ink} />
        </Pressable>
        <StepProgress
          total={total}
          current={index}
          doneThrough={deferred ? index - 1 : phase === "scored" ? index : index - 1}
          isDark={screenBg ? ink === "#FFFFFF" : isDarkTheme}
        />
        <View style={st.exitBtn} />
      </View>

      {/* Level title (small) */}
      <View style={st.titleWrap}>
        <Text style={[st.kicker, { color: screenBg ? accent : theme.accentInk, fontFamily: "Geologica_600SemiBold" }]}>
          {isInterview
            ? `${pickLang(lang, { ru: "Вопрос", en: "Question", kk: "Сұрақ" })} ${index + 1}/${total}`
            : isTongue
            ? `${pickLang(lang, { ru: "Скороговорка", en: "Tongue twister", kk: "Тіл бұрауыш" })} ${index + 1}/${total}`
            : `${kindLabel} ${index + 1}/${total}`}
        </Text>
        <Text numberOfLines={1} style={[st.levelTitle, { color: ink, fontFamily: "Geologica_700Bold" }]}>
          {title}
        </Text>
      </View>

      {/* Task card — swaps on advance */}
      <View style={st.stage}>
        {deferred && corridor !== false ? null : (
        <Animated.View
          key={index}
          entering={
            deferred
              ? firstCardRef.current
                ? FIRST_CARD_IN
                : FadeIn.duration(CARD_IN_MS).delay(CARD_OUT_MS + CARD_GAP_MS)
              : SlideInRight.duration(360)
          }
          exiting={deferred ? FadeOut.duration(CARD_OUT_MS) : SlideOutLeft.duration(240)}
          style={isInterview ? st.cardWrapScroll : st.cardWrap}
        >
          {/* Interview: an opened hint can outgrow the stage — scroll inside it
              instead of spilling under the title or the «Другой вопрос» pill. */}
          <ScrollView
            scrollEnabled={isInterview}
            showsVerticalScrollIndicator={false}
            style={isInterview ? undefined : st.passThrough}
            contentContainerStyle={isInterview ? st.cardScrollContent : st.passThroughContent}
          >
          <Animated.View
            layout={isInterview ? HINT_LAYOUT : undefined}
            style={[
              st.card,
              deferred
                ? { backgroundColor: cardBg, borderColor: shapeStroke }
                : { borderColor: shapeStroke, backgroundColor: theme.card },
            ]}
          >
            {task.instruction && !deferred ? (
              <Text style={[st.instruction, { color: theme.textSecondary, fontFamily: "Geologica_600SemiBold" }]}>
                {task.instruction}
              </Text>
            ) : null}
            {/* Clean flow: text fades in over 1.5s each new card. */}
            <Animated.Text
              key={`q-${index}-${replaceCounts[index] ?? 0}`}
              entering={deferred ? FadeIn.duration(1500).delay(firstCardRef.current ? 250 : CARD_OUT_MS + CARD_GAP_MS) : undefined}
              style={[st.contentText, isInterview && st.contentTextInterview, { color: theme.text, fontFamily: "Geologica_700Bold" }]}
            >
              {(questionOverrides[index] ?? task.content) || task.title}
            </Animated.Text>
          </Animated.View>
          {index === challengeIndex && challengeWords.length ? <ChallengeWords words={challengeWords} lang={lang} /> : null}
          {(() => {
            const h = hintFor(index);
            return h ? <InterviewHint key={`hint-${index}-${h.id}`} tip={h} lang={lang} question={questionAt(index)} locked={takeStarted} /> : null;
          })()}
          </ScrollView>
        </Animated.View>
        )}
      </View>

      {/* Bottom control — record → (analyzing) → mini-score + gold Next pill */}
      <View style={[st.controls, { paddingBottom: bottomPad + rs(14) }]}>
        {isInterview && phase === "record" && corridor === false ? (
          <Animated.View entering={FadeIn.duration(300)} style={st.replaceQWrap}>
            <Pressable
              onPress={replaceQuestion}
              disabled={replaceDisabled}
              style={({ pressed }) => [
                st.replaceQBtn,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: replaceDisabled ? 0.5 : pressed ? 0.7 : 1,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={pickLang(lang, { ru: "Другой вопрос", en: "Another question", kk: "Басқа сұрақ" })}
            >
              <Ionicons name="shuffle" size={rs(15)} color={theme.text} />
              <Text style={[st.replaceQText, { color: theme.text, fontFamily: "Geologica_700Bold" }]}>
                {usedHere >= replaceLimit
                  ? pickLang(lang, { ru: "Замен больше нет", en: "No swaps left", kk: "Ауыстыру қалмады" })
                  : pickLang(lang, { ru: "Другой вопрос", en: "Another question", kk: "Басқа сұрақ" })}
              </Text>
              {usedHere < replaceLimit ? (
                <View style={[st.replaceQCost, { backgroundColor: isDarkTheme ? "rgba(240,238,233,0.08)" : "rgba(38,38,40,0.06)" }]}>
                  <Text style={[st.replaceQCostText, { color: theme.text }]}>{REPLACE_Q_COST}</Text>
                  <CoinIcon size={rs(9)} color={theme.text} />
                </View>
              ) : null}
            </Pressable>
          </Animated.View>
        ) : null}

        {emptyTake ? (
          <Animated.Text
            entering={FadeIn}
            style={[st.emptyHint, { color: inkSoft, fontFamily: "Geologica_600SemiBold" }]}
          >
            {pickLang(lang, { ru: "Кажется, мы тебя не услышали — попробуй ещё раз, чуть увереннее.", en: "We didn't hear you — try again, a little louder.", kk: "Сізді естімей қалған сияқтымыз — тағы байқап көріңіз, сәл батылырақ." })}
          </Animated.Text>
        ) : null}

        {phase === "record" ? (
          <Animated.View key="rec" entering={ZoomIn.duration(260)} style={st.controlSlot}>
            <WaveformVoiceRecorder
              onRecordingComplete={deferred ? handleInterviewRecorded : handleRecordingComplete}
              colors={colors}
              stopOnly={isInterview || isTongue}
              onPhaseChange={(p) => setTakeStarted(p !== "idle")}
              startLabel={isInterview ? (pickLang(lang, { ru: "Ответить", en: "Answer", kk: "Жауап беру" })) : isTongue ? (pickLang(lang, { ru: "Начать", en: "Start", kk: "Бастау" })) : undefined}
            />
          </Animated.View>
        ) : phase === "analyzing" ? (
          <Animated.View
            key="ana"
            entering={FadeIn.duration(200)}
            style={[st.analyzingPill, { backgroundColor: theme.accent }]}
          >
            <ActivityIndicator size="small" color={theme.accentText} />
            <Text style={[st.pillText, { color: theme.accentText, fontFamily: "Geologica_800ExtraBold" }]}>
              {pickLang(lang, { ru: "Анализирую…", en: "Analyzing…", kk: "Талдап жатырмын…" })}
            </Text>
          </Animated.View>
        ) : (
          <Animated.View key="scored" entering={FadeInDown.duration(300)} style={st.scoredWrap}>
            {current ? <MiniScore analysis={current} lang={lang} /> : null}
            <Animated.View entering={ZoomIn.duration(420)}>
              <Pressable
                onPress={advance}
                style={({ pressed }) => [
                  st.pill,
                  { backgroundColor: theme.accent, opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
                ]}
              >
                <Text style={[st.pillText, { color: theme.accentText, fontFamily: "Geologica_800ExtraBold" }]}>
                  {isLast ? (pickLang(lang, { ru: "Смотреть оценку", en: "See score", kk: "Бағаны көру" })) : (pickLang(lang, { ru: "Далее", en: "Next", kk: "Келесі" }))}
                </Text>
                <NextChevron size={rs(16)} color={theme.accentText} />
              </Pressable>
            </Animated.View>
            {canRetake ? (
              <Pressable onPress={retryTake} hitSlop={8} style={({ pressed }) => [st.retryLink, { opacity: pressed ? 0.5 : 1 }]}>
                <Text style={[st.retryText, { color: inkSoft, fontFamily: "Geologica_600SemiBold" }]}>
                  {pickLang(lang, { ru: "Переписать", en: "Re-record", kk: "Қайта жазу" })}
                </Text>
              </Pressable>
            ) : null}
          </Animated.View>
        )}
      </View>

      {/* Fade curtain before the level score screen */}
      {darken ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Animated.View
            entering={FadeIn.duration(420)}
            pointerEvents="none"
            style={{ flex: 1, backgroundColor: theme.bg }}
          />
        </View>
      ) : null}

      {/* Corridor — story-style curtain on entry (Figma 37:5228 / 37:6974) */}
      {corridor ? (
        <LevelCorridor
          kind={isTongue ? "tongue" : "interview"}
          durationMs={corridorCfg.durationMs}
          lang={lang}
          topPad={topPad}
          bottomPad={bottomPad}
          onDone={() => setCorridor(false)}
          onExit={onExit}
        />
      ) : null}

      {/* Answer / tongue-twister breakdown (Figma 205:2052 / 208:2157) */}
      {devRows && oscarClips.length ? (
        <OscarDeepReport
          clips={oscarClips}
          lang={lang}
          kind={isTongue ? "tongue" : "interview"}
          topPad={topPad}
          bottomPad={bottomPad}
          onContinue={finishFromDev}
        />
      ) : devRows ? (
        <DevReport
          rows={devRows}
          waves={waveRef.current}
          lang={lang}
          isTongue={isTongue}
          topPad={topPad}
          bottomPad={bottomPad}
          playingIndex={playingIndex}
          playProgress={playProgress}
          onPlay={playAnswer}
          onContinue={finishFromDev}
        />
      ) : null}
    </View>
  );
}

// Figma "Step progress" (174:1892): numbered 28pt circles on an 8pt track. The
// active step wears the gold CTA ring; completed steps fill the track gold.
function StepProgress({
  total,
  current,
  doneThrough,
  isDark,
}: {
  total: number;
  current: number;
  doneThrough: number;
  isDark: boolean;
}) {
  const { theme } = useTheme();
  // Solid (opaque) fills only: translucent dots stacked over a translucent
  // track made the overlap "seams" visible. Light values are the old rgba
  // overlays pre-blended onto the light app bg (#FAF9F6).
  const todoFill = isDark ? "#626161" : "#E1E0DD";
  const trackFill = isDark ? "#4E4E4F" : "#E9E8E6";
  const todoInk = isDark ? "rgba(240,238,233,0.55)" : "rgba(38,38,40,0.5)";
  const n = Math.max(1, total);
  // Gold track reaches the furthest step that is done or active.
  const reach = Math.max(0, Math.min(n - 1, Math.max(current, doneThrough + 1)));
  const frac = n > 1 ? reach / (n - 1) : 0;
  return (
    <View style={st.stepWrap}>
      <View style={[st.stepTrack, { backgroundColor: trackFill }]}>
        <View style={[st.stepTrackDone, { width: `${frac * 100}%`, backgroundColor: theme.accent }]} />
      </View>
      {Array.from({ length: n }).map((_, i) => {
        const active = i === current;
        const done = i <= doneThrough || i < current;
        return (
          <View
            key={i}
            style={[
              st.stepDot,
              active
                ? { backgroundColor: theme.accent, borderWidth: 4, borderColor: theme.ctaStroke, width: rs(32), height: rs(32), borderRadius: rs(16), margin: rs(-2) }
                : { backgroundColor: done ? theme.accent : todoFill },
            ]}
          >
            <Text style={[st.stepNum, { color: active || done ? "#262628" : todoInk }]}>{i + 1}</Text>
          </View>
        );
      })}
    </View>
  );
}


// Very short between-tasks summary: score number in its tone + a 1-2 word
// verdict + stars. Deliberately compact — the full flower waits for level end.
function MiniScore({ analysis, lang }: { analysis: SpeechAnalysis; lang: Lang }) {
  const s = analysis.score.overall;
  const tone = toneFor(s);
  const stars = s < 5 ? 1 : s < 8 ? 2 : 3;
  const verdict = s >= 8 ? (pickLang(lang, { ru: "Отлично!", en: "Excellent!", kk: "Керемет!" })) : s >= 6 ? (pickLang(lang, { ru: "Хорошо", en: "Good", kk: "Жақсы" })) : s >= 4 ? (pickLang(lang, { ru: "Неплохо", en: "Not bad", kk: "Жаман емес" })) : (pickLang(lang, { ru: "Ещё разок", en: "Keep trying", kk: "Тағы бір рет" }));
  return (
    <Animated.View entering={ZoomIn.duration(320)} style={[st.mini, { borderColor: tone + "55", backgroundColor: tone + "14" }]}>
      <Text style={[st.miniScore, { color: tone, fontFamily: "Geologica_700Bold" }]}>{s.toFixed(1)}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[st.miniVerdict, { color: tone, fontFamily: "Geologica_800ExtraBold" }]}>{verdict}</Text>
        <View style={st.starsRow}>
          {[1, 2, 3].map((i) => (
            <RoundStar key={i} size={rs(14)} filled={i <= stars} color={brand.gold} />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

// Answer breakdown shown at the end of an interview / tongue-twister level
// (Figma 205:2052 "Разбор ответов" / 208:2157 "Разбор скороговорок"): big
// average score, one summary card (tip + notes), then a card per answer with
// the question, a replay "Recorder bar · Playback" and a collapsible
// "Характеристики" block (transcript + per-aspect bars).

// Deterministic placeholder waveform when a take has no captured bars.
const FALLBACK_WAVE = [0.35, 0.55, 0.25, 0.75, 0.45, 0.9, 0.6, 0.3, 0.7, 1, 0.5, 0.4, 0.85, 0.65, 0.25, 0.55, 0.95, 0.75, 0.35, 0.6, 0.45, 0.8, 0.3, 0.7, 0.9, 0.5, 0.65, 0.4, 0.75, 0.55];
const PLAYBACK_BARS = 30;

function resampleWave(src: number[] | null | undefined, n: number): number[] {
  const w = src && src.length ? src : FALLBACK_WAVE;
  if (w.length === n) return w;
  return Array.from({ length: n }, (_, i) => {
    const a = Math.floor((i * w.length) / n);
    const b = Math.max(a + 1, Math.floor(((i + 1) * w.length) / n));
    let m = 0;
    for (let k = a; k < b && k < w.length; k++) m = Math.max(m, w[k]);
    return m;
  });
}

function fmtClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// Playback: iMessage-style voice pill — bare ▶, bars light up as they play.
function PlaybackBar({
  wave,
  durationSec,
  playing,
  progress,
  disabled,
  onPress,
  lang,
}: {
  wave: number[];
  durationSec: number;
  playing: boolean;
  progress: number;
  disabled: boolean;
  onPress: () => void;
  lang: Lang;
}) {
  const bars = resampleWave(wave, PLAYBACK_BARS);
  // At rest the whole take reads solid; while playing, bars right of the
  // playhead dim to 30%.
  const showHead = playing || progress > 0;
  const played = showHead ? progress : 1;
  return (
    <WavePill>
      <WavePlayButton playing={playing} onPress={onPress} disabled={disabled} />
      <WaveBars values={bars} lit={Math.round(played * bars.length)} />
    </WavePill>
  );
}

function MetricRow({ label, value, isDark }: { label: string; value: number | null; isDark: boolean }) {
  const { theme } = useTheme();
  const v = value == null ? null : Math.max(0, Math.min(10, value));
  return (
    <View style={st.metricRow}>
      <Text numberOfLines={1} style={[st.metricLabel, { color: isDark ? "rgba(240,238,233,0.85)" : theme.text }]}>
        {label}
      </Text>
      <View style={[st.metricTrack, { backgroundColor: isDark ? "rgba(240,238,233,0.08)" : "rgba(38,38,40,0.08)" }]}>
        {v ? <View style={[st.metricFill, { width: `${v * 10}%`, backgroundColor: theme.accent }]} /> : null}
      </View>
      <Text
        style={[
          st.metricValue,
          { color: v == null ? (isDark ? "rgba(240,238,233,0.35)" : theme.textMuted) : theme.text },
        ]}
      >
        {v == null ? "-" : fmtScore(v)}
      </Text>
    </View>
  );
}

function DevReport({
  rows,
  waves,
  lang,
  isTongue,
  topPad,
  bottomPad,
  playingIndex,
  playProgress,
  onPlay,
  onContinue,
}: {
  rows: DevRow[];
  waves: (Waveform | null)[];
  lang: Lang;
  isTongue: boolean;
  topPad: number;
  bottomPad: number;
  playingIndex: number | null;
  playProgress: number;
  onPlay: (index: number) => void;
  onContinue: () => void;
}) {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const overalls = rows.map((r) => r.overall10);
  const avg = overalls.reduce((s, v) => s + v, 0) / Math.max(1, overalls.length);
  const aiUsed = rows.filter((r) => r.ai?.available).length;
  // First card opens expanded, the rest collapsed (as in the design).
  const [open, setOpen] = useState<Record<number, boolean>>({ 0: true });

  // Summary: coaching tip + up to 3 notes merged across all takes.
  const agg = aggregateAnalyses(rows.map((r) => r.analysis), lang);
  const tip = (agg.tip || "").trim();
  const notes = (agg.recommendations || [])
    .map((n) => n.trim())
    .filter((n) => n && n.toLowerCase() !== tip.toLowerCase())
    .slice(0, 3);

  const cardStyle = {
    backgroundColor: isDark ? "rgba(240,238,233,0.05)" : theme.card,
    borderColor: isDark ? "rgba(240,238,233,0.08)" : theme.cardBorder,
  };
  const labelColor = isDark ? "rgba(240,238,233,0.5)" : theme.textSecondary;
  const dimColor = isDark ? "rgba(240,238,233,0.35)" : theme.textMuted;
  const dividerColor = isDark ? "rgba(240,238,233,0.08)" : theme.cardBorder;

  return (
    <View style={[st.devRoot, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={{ paddingTop: topPad + rs(55), paddingBottom: bottomPad + rs(40), paddingHorizontal: rs(20) }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[st.devTitle, { color: theme.text }]}>
          {isTongue ? (pickLang(lang, { ru: "Разбор\nскороговорок", en: "Tongue-twister\nreview", kk: "Тіл бұрауыштар\nталдауы" })) : pickLang(lang, { ru: "Разбор ответов", en: "Answer breakdown", kk: "Жауаптар талдауы" })}
        </Text>

        <View style={{ marginTop: rs(28) }}>
          <Text style={[st.devLabel, { color: labelColor, marginBottom: rs(14) }]}>{pickLang(lang, { ru: "ОЦЕНКА", en: "SCORE", kk: "БАҒА" })}</Text>
          <View style={st.devScoreRow}>
            <Text style={[st.devScore, { color: theme.text }]}>{fmtScore(avg)}</Text>
            <Text style={[st.devScoreMax, { color: dimColor }]}>/10</Text>
          </View>
        </View>

        {/* Overall characteristics across all takes */}
        <View style={[st.devMetrics, cardStyle, { marginTop: rs(20) }]}>
          {aspectsFromScore10(agg.score, lang).map((a) => (
            <View key={a.key} style={st.devMetricItem}>
              <Text numberOfLines={1} style={[st.devMetricLabel, { color: labelColor }]}>{a.label}</Text>
              <Text style={[st.devMetricValue, { color: theme.text }]}>{a.score.toFixed(1)}</Text>
            </View>
          ))}
        </View>

        {/* Summary — tip + notes */}
        {tip || notes.length || (!isTongue && aiUsed === 0) ? (
          <View style={[st.devCard, cardStyle, { marginTop: rs(28), gap: rs(16) }]}>
            {tip ? (
              <>
                <Text style={[st.devLabel, { color: labelColor }]}>{pickLang(lang, { ru: "СОВЕТ", en: "TIP", kk: "КЕҢЕС" })}</Text>
                <Text style={[st.devTip, { color: theme.text }]}>{tip}</Text>
              </>
            ) : null}
            {tip && notes.length ? <View style={[st.devDivider, { backgroundColor: dividerColor }]} /> : null}
            {notes.length ? (
              <>
                <Text style={[st.devLabel, { color: labelColor }]}>{pickLang(lang, { ru: "ЗАМЕЧАНИЯ", en: "NOTES", kk: "ЕСКЕРТПЕЛЕР" })}</Text>
                <View style={{ gap: rs(10) }}>
                  {notes.map((n, k) => (
                    <View key={k} style={st.devNoteRow}>
                      <Text style={[st.devNoteNum, { color: labelColor }]}>{k + 1}.</Text>
                      <Text style={[st.devNote, { color: isDark ? "rgba(240,238,233,0.9)" : theme.text }]}>{n}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
            {!isTongue && aiUsed === 0 ? (
              <Text style={[st.devAiNote, { color: isDark ? "rgba(240,238,233,0.4)" : theme.textMuted }]}>
                {pickLang(lang, { ru: "Разбор от Оскара сейчас недоступен — оценка по нашему механизму.", en: "Oscar's review is unavailable right now — scored by our own mechanism.", kk: "Оскардың талдауы қазір қолжетімсіз — баға біздің механизм бойынша." })}
              </Text>
            ) : null}
          </View>
        ) : null}

        <Text style={[st.devLabel, { color: labelColor, marginTop: rs(36), marginBottom: rs(12) }]}>
          {isTongue ? (pickLang(lang, { ru: "СКОРОГОВОРКИ", en: "TONGUE TWISTERS", kk: "ТІЛ БҰРАУЫШТАР" })) : pickLang(lang, { ru: "ОТВЕТЫ", en: "ANSWERS", kk: "ЖАУАПТАР" })}
        </Text>

        <View style={{ gap: rs(12) }}>
          {rows.map((r, i) => {
            const a = r.analysis;
            const wordCount = r.transcript.trim().split(/\s+/).filter(Boolean).length;
            const hasAudio = r.durationSec > 0;
            const expanded = !!open[i];
            const core = isTongue
              ? { label: pickLang(lang, { ru: "Точность текста", en: "Text accuracy", kk: "Мәтін дәлдігі" }), value: r.accuracy?.available ? r.accuracy.score10 : null }
              : { label: pickLang(lang, { ru: "Грамотность", en: "Literacy", kk: "Сауаттылық" }), value: r.literacy?.available ? r.literacy.overall10 : null };
            const metrics: { label: string; value: number | null }[] = isTongue
              ? [
                  // voice first for twisters; text accuracy last
                  { label: pickLang(lang, { ru: "Чёткость", en: "Clarity", kk: "Анықтық" }), value: Number(a.score.clarity ?? 0) },
                  { label: pickLang(lang, { ru: "Громкость", en: "Volume", kk: "Дауыс қаттылығы" }), value: Number(a.score.volume ?? 0) },
                  { label: pickLang(lang, { ru: "Уверенность", en: "Confidence", kk: "Сенімділік" }), value: Number(a.score.confidence ?? 0) },
                  { label: pickLang(lang, { ru: "Выразительность", en: "Expressiveness", kk: "Мәнерлілік" }), value: Number(a.score.expressiveness ?? 0) },
                  core,
                ]
              : [
              core,
              { label: pickLang(lang, { ru: "Уверенность", en: "Confidence", kk: "Сенімділік" }), value: Number(a.score.confidence ?? 0) },
              { label: pickLang(lang, { ru: "Выразительность", en: "Expressiveness", kk: "Мәнерлілік" }), value: Number(a.score.expressiveness ?? 0) },
              { label: pickLang(lang, { ru: "Чёткость", en: "Clarity", kk: "Анықтық" }), value: Number(a.score.clarity ?? 0) },
              { label: pickLang(lang, { ru: "Громкость", en: "Volume", kk: "Дауыс қаттылығы" }), value: Number(a.score.volume ?? 0) },
            ];
            return (
              <View key={i} style={[st.devCard, cardStyle, { gap: rs(14) }]}>
                <View style={st.devRowHead}>
                  <Text style={[st.devLabel, { color: labelColor }]}>
                    {(isTongue ? (pickLang(lang, { ru: "СКОРОГОВОРКА ", en: "TWISTER ", kk: "ТІЛ БҰРАУЫШ " })) : pickLang(lang, { ru: "ВОПРОС ", en: "QUESTION ", kk: "СҰРАҚ " })) +
                      (i + 1) +
                      (hasAudio ? " · " + fmtDuration(r.durationSec) : "")}
                  </Text>
                  <View style={st.devAnsScore}>
                    <Text style={[st.devAnsScoreNum, { color: theme.text }]}>{fmtScore(r.overall10)}</Text>
                    <Text style={[st.devAnsScoreMax, { color: dimColor }]}>/10</Text>
                  </View>
                </View>
                <Text style={[st.devQ, { color: theme.text }]}>{r.question}</Text>
                {r.challenge ? <ChallengeResultRow words={r.challenge.words} used={r.challenge.used} lang={lang} /> : null}

                <PlaybackBar
                  wave={waves[i] ?? []}
                  durationSec={r.durationSec}
                  playing={playingIndex === i}
                  progress={playingIndex === i ? playProgress : 0}
                  disabled={!hasAudio}
                  onPress={() => onPlay(i)}
                  lang={lang}
                />

                <View style={[st.devDivider, { backgroundColor: dividerColor }]} />
                <Pressable
                  onPress={() => setOpen((m) => ({ ...m, [i]: !m[i] }))}
                  style={st.devToggle}
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                >
                  <Text style={[st.devToggleText, { color: isDark ? "rgba(240,238,233,0.7)" : theme.textSecondary }]}>
                    {pickLang(lang, { ru: "Характеристики", en: "Breakdown", kk: "Сипаттамалар" })}
                  </Text>
                  <View style={[st.devChevron, { backgroundColor: isDark ? "rgba(240,238,233,0.08)" : "rgba(38,38,40,0.06)" }]}>
                    <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={rs(16)} color={theme.text} />
                  </View>
                </Pressable>

                {expanded ? (
                  <View style={{ gap: rs(16) }}>
                    {/* No transcription for tongue twisters — only the voice. */}
                    {isTongue ? null : (
                    <View style={{ gap: rs(6) }}>
                      <Text style={[st.devSubLabel, { color: isDark ? "rgba(240,238,233,0.4)" : theme.textMuted }]}>
                        {pickLang(lang, { ru: `ТРАНСКРИБАЦИЯ · ${wordCount} сл.`, en: `TRANSCRIPTION · ${wordCount} w.`, kk: `ТРАНСКРИПЦИЯ · ${wordCount} сөз` })}
                      </Text>
                      <Text style={[st.devTranscript, { color: r.transcript ? theme.textSecondary : isDark ? "rgba(240,238,233,0.45)" : theme.textMuted }]}>
                        {r.transcript
                          ? `«${r.transcript}»`
                          : isTongue
                            ? pickLang(lang, { ru: "Речь не распознана - проверь микрофон и связь", en: "Speech not recognized - check mic and connection", kk: "Сөз танылмады - микрофон мен байланысты тексеріңіз" })
                            : pickLang(lang, { ru: "Речь не распознана - нет связи с сервером", en: "Speech not recognized - no connection to the server", kk: "Сөз танылмады - сервермен байланыс жоқ" })}
                      </Text>
                    </View>
                    )}
                    <View style={{ gap: rs(12) }}>
                      {metrics.map((m) => (
                        <MetricRow key={m.label} label={m.label} value={m.value} isDark={isDark} />
                      ))}
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <Pressable
          onPress={onContinue}
          style={({ pressed }) => [
            st.devContinue,
            { backgroundColor: theme.accent, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Text style={[st.devContinueText, { color: theme.accentText }]}>{pickLang(lang, { ru: "Продолжить", en: "Continue", kk: "Жалғастыру" })}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 20, paddingRight: 20 },
  exitBtn: { width: 40, height: 40, alignItems: "flex-start", justifyContent: "center" },
  // Step progress (Figma 174:1892): 258pt wide, 28pt circles over an 8pt track.
  stepWrap: { width: 258, height: 28, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  stepTrack: { position: "absolute", left: 14, right: 14, top: 10, height: 8, borderRadius: 4, overflow: "hidden" },
  stepTrackDone: { height: 8, borderRadius: 4 },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  stepNum: { fontFamily: "Geologica_900Black", fontSize: 13 },
  titleWrap: { paddingHorizontal: 28, paddingTop: 18, gap: 4 },
  kicker: { fontSize: 12 },
  levelTitle: { fontSize: 22, lineHeight: 28, letterSpacing: -0.11 },
  stage: { flex: 1 },
  // Absolutely filled so the entering and exiting cards overlap in the SAME
  // spot during a swap (slide / cross-fade) instead of stacking in flow — the
  // latter made both task screens visible at once under reanimated 4.
  cardWrap: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: "center",
    paddingHorizontal: 22,
  },
  cardWrapScroll: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  cardScrollContent: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 22, paddingVertical: 12 },
  passThrough: { flex: 1 },
  passThroughContent: { flexGrow: 1, justifyContent: "center" },
  card: {
    borderRadius: 22,
    borderWidth: 2,
    overflow: "hidden",
    paddingVertical: 40,
    paddingHorizontal: 24,
    minHeight: 220,
    justifyContent: "center",
    gap: 16,
  },
  instruction: { fontSize: 14, lineHeight: 20, textAlign: "center" },
  contentText: { fontSize: 27, lineHeight: 36, textAlign: "center", letterSpacing: -0.27 },
  // Interview questions are longer — ~13% smaller so they fit the card fully.
  contentTextInterview: { fontSize: 23.5, lineHeight: 31, letterSpacing: -0.23 },
  controls: { paddingHorizontal: 24, alignItems: "center", gap: 12, minHeight: 150, justifyContent: "flex-end" },
  controlSlot: { width: "100%", alignItems: "center", minHeight: 64, justifyContent: "center" },
  emptyHint: { fontSize: 13, lineHeight: 18, textAlign: "center", paddingHorizontal: 12 },
  replaceQWrap: { alignItems: "center" },
  // "Другой вопрос" (Figma 37:5316): 40pt pill, 2pt hairline.
  replaceQBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    paddingLeft: 20,
    paddingRight: 14,
    borderRadius: 32,
    borderWidth: 2,
  },
  replaceQText: { fontSize: 13.5 },
  replaceQCost: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 20,
    marginLeft: 2,
    paddingHorizontal: 7,
    borderRadius: 32,
  },
  replaceQCostText: { fontSize: 12, fontFamily: "Geologica_800ExtraBold" },
  scoredWrap: { width: "100%", alignItems: "center", gap: 12 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minWidth: 240,
    paddingHorizontal: 30,
    height: 56,
    borderRadius: 32,
  },
  // "Анализирую…" (Figma 37:5601): full-width 64pt gold pill.
  analyzingPill: {
    width: "100%",
    height: 64,
    borderRadius: 32,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 6,
  },
  pillText: { fontSize: 16 },
  retryLink: { flexDirection: "row", alignItems: "center", justifyContent: "center", minHeight: 44, paddingHorizontal: 20 },
  retryText: { fontSize: 13 },
  mini: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 18,
    minWidth: 240,
  },
  miniScore: { fontSize: 34, letterSpacing: 0.5 },
  miniVerdict: { fontSize: 16 },
  starsRow: { flexDirection: "row", gap: 3, marginTop: 3 },


  // Answer breakdown (Figma 205:2052).
  devRoot: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 30 },
  devTitle: { fontFamily: "Geologica_900Black", fontSize: 28, lineHeight: 34, letterSpacing: -0.28 },
  devLabel: { fontFamily: "Geologica_600SemiBold", fontSize: 12, letterSpacing: 0.6 },
  devScoreRow: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  devScore: { fontFamily: "Geologica_900Black", fontSize: 96, lineHeight: 100, letterSpacing: -2.88 },
  devScoreMax: { fontFamily: "Geologica_700Bold", fontSize: 30, letterSpacing: -0.3 },
  devCard: { borderRadius: 22, borderWidth: 2, padding: 18 },
  devTip: { fontFamily: "Geologica_600SemiBold", fontSize: 16, lineHeight: 22 },
  devDivider: { height: 1, alignSelf: "stretch" },
  devNoteRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  devNoteNum: { minWidth: 16, fontFamily: "Geologica_600SemiBold", fontSize: 15, lineHeight: 21 },
  devMetrics: { flexDirection: "row", flexWrap: "wrap", borderWidth: 2, borderRadius: 22, paddingHorizontal: 13, paddingVertical: 12, rowGap: 12 },
  devMetricItem: { flexBasis: "50%", flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 4 },
  devMetricLabel: { width: 108, fontFamily: "Geologica_500Medium", fontSize: 12.5 },
  devMetricValue: { fontFamily: "Geologica_700Bold", fontSize: 14 },
  devNote: { flex: 1, fontFamily: "Geologica_500Medium", fontSize: 15, lineHeight: 21 },
  devAiNote: { fontFamily: "Geologica_400Regular", fontSize: 12.5, lineHeight: 17.5 },
  devRowHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 28 },
  devAnsScore: { flexDirection: "row", alignItems: "baseline", gap: 2 },
  devAnsScoreNum: { fontFamily: "Geologica_900Black", fontSize: 22, letterSpacing: -0.11 },
  devAnsScoreMax: { fontFamily: "Geologica_700Bold", fontSize: 13 },
  devQ: { fontFamily: "Geologica_800ExtraBold", fontSize: 17, lineHeight: 20.4 },
  devToggle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 30 },
  devToggleText: { fontFamily: "Geologica_700Bold", fontSize: 14 },
  devChevron: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  devSubLabel: { fontFamily: "Geologica_600SemiBold", fontSize: 11 },
  devTranscript: { fontFamily: "Geologica_400Regular", fontStyle: "italic", fontSize: 14, lineHeight: 18 },
  metricRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  metricLabel: { width: 134, fontFamily: "Geologica_700Bold", fontSize: 14 },
  metricTrack: { flex: 1, height: 6, borderRadius: 3, overflow: "hidden" },
  metricFill: { height: 6, borderRadius: 3 },
  metricValue: { width: 26, textAlign: "right", fontFamily: "Geologica_700Bold", fontSize: 15 },
  devContinue: {
    marginTop: 44,
    height: 58,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  devContinueText: { fontFamily: "Geologica_800ExtraBold", fontSize: 17 },

  // Recorder bar · Playback (Figma 151:1584)
  pbBar: {
    height: 66,
    borderRadius: 33,
    borderWidth: 3.5,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 9,
    paddingRight: 18,
    overflow: "hidden",
  },
  pbPlay: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  pbStop: { width: 11, height: 11, borderRadius: 2 },
  pbWave: { flex: 1, height: 50, marginLeft: 12, marginRight: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pbWaveBar: { width: 2.7, borderRadius: 1.4 },
  pbHead: { position: "absolute", top: 2, width: 7, alignItems: "center" },
  pbHeadDot: { width: 7, height: 7, borderRadius: 3.5 },
  pbHeadLine: { width: 2.3, height: 42, borderRadius: 1.2, marginTop: -3.5 },
  pbTime: { fontFamily: "Geologica_700Bold", fontSize: 12 },
});
