import { MAX_RETAKES, showtimeRetakesUsed, addShowtimeRetake } from "@/constants/retakes";
import React, { useState, useEffect, useRef } from "react";
import { appAlert } from "@/lib/appAlert";
import { ageGroupParam } from "@/lib/audience";
import { playerGender } from "@/lib/gender";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  ActivityIndicator,
  } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router, useNavigation } from "expo-router";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  FadeIn,
  FadeInUp,
  FadeInDown,
  ZoomIn,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import NextChevron from "@/components/NextChevron";
import * as Haptics from "@/lib/haptics";
import { SvgXml } from "react-native-svg";
import { useGame, getRankForSection, coinsForScore } from "@/context/GameContext";
import { useLang, pickLang } from "@/context/LangContext";
import { useTheme } from "@/context/ThemeContext";
import { getApiUrl } from "@/lib/query-client";
import { playSfx } from "@/lib/sfx";
import { useAudioWaveform } from "@/hooks/useAudioWaveform";
import { getLevelsData } from "@/constants/gameContent";
import SpeechAnalyzingLoader from "@/components/SpeechAnalyzingLoader";
import StageGlassDialog from "@/components/showtime/StageGlassDialog";
import LevelCompleteModal from "@/components/LevelCompleteModal";
import OscarMascot from "@/components/OscarMascot";
import CoinIcon from "@/components/CoinIcon";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRoyalAccess } from "@/lib/subscription";
import OscarDeepReport from "@/components/oscar/OscarDeepReport";
import { useStudioTrials } from "@/lib/studioTrials";
import { showtimeHeadline } from "@/constants/showtimeHeadlines";
import { aspectsFromMetrics5 } from "@/components/ScoreFlower";
import { headphonesXml } from "@/assets/figma/showtime-stage/svgs";
import RoundStar from "@/components/RoundStar";
import { rs } from "@/lib/responsive";
import { persistRecording } from "@/lib/recordingFiles";
import { WavePill, WavePlayButton, WaveBars } from "@/components/VoiceWave";
import { SHOWTIME_AFTER_TIP } from "@/constants/speechTips";

let Audio: any = null;
if (Platform.OS !== "web") {
  Audio = require("@/lib/av").Audio;
}

// Show Time · Разбор выступления (Figma 209:2262 metrics / 209:2485 stars):
// big overall score + verdict, a coaching tip, then the performance card with
// the replay "Recorder bar" and the collapsible per-aspect bars.

// ── WAVEFORM (real amplitude of the recording) ───────────────────────────────
const AP_BARS = 30;
// Deterministic placeholder shape when the audio can't be decoded.
const AP_FALLBACK = [0.35, 0.55, 0.25, 0.75, 0.45, 0.9, 0.6, 0.3, 0.7, 1, 0.5, 0.4, 0.85, 0.65, 0.25, 0.55, 0.95, 0.75, 0.35, 0.6, 0.45, 0.8, 0.3, 0.7, 0.9, 0.5, 0.65, 0.4, 0.75, 0.55];
function resample(src: number[] | undefined, n: number): number[] {
  const w = src && src.length ? src : AP_FALLBACK;
  if (w.length === n) return w.map((v) => Math.max(0, Math.min(1, v || 0)));
  return Array.from({ length: n }, (_, i) => {
    const a = Math.floor((i * w.length) / n);
    const b = Math.max(a + 1, Math.floor(((i + 1) * w.length) / n));
    let m = 0;
    for (let k = a; k < b && k < w.length; k++) m = Math.max(m, w[k] || 0);
    return Math.max(0, Math.min(1, m));
  });
}

const fmt = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

// ── AUDIO PLAYER · Figma "Recorder bar" (Playback) ───────────────────────────
function AudioPlayer({ uri, waveform, onPlaybackComplete }: { uri: string; waveform?: number[]; onPlaybackComplete?: () => void }) {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const wf = useAudioWaveform(uri, AP_BARS);
  const bars = resample(
    waveform && waveform.length ? waveform : wf.status === "ready" ? wf.samples : undefined,
    AP_BARS,
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [waveW, setWaveW] = useState(0);
  const soundRef = useRef<any>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const t = setTimeout(() => handlePlay(), 1800);
    return () => {
      clearTimeout(t);
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (Platform.OS === "web") audioElRef.current?.pause();
      else soundRef.current?.unloadAsync();
    };
  }, []);

  const handlePlay = async () => {
    if (!uri) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isPlaying) {
      if (Platform.OS === "web") audioElRef.current?.pause();
      else await soundRef.current?.pauseAsync();
      setIsPlaying(false);
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    if (Platform.OS === "web") {
      if (!audioElRef.current) {
        const audio = new window.Audio(uri);
        audioElRef.current = audio;
        audio.ondurationchange = () => setDuration(Math.round(audio.duration));
        audio.onended = () => { setIsPlaying(false); setPosition(0); if (intervalRef.current) clearInterval(intervalRef.current); onPlaybackComplete?.(); };
      }
      audioElRef.current.play();
      setIsPlaying(true);
      intervalRef.current = setInterval(() => setPosition(Math.round(audioElRef.current?.currentTime ?? 0)), 500);
    } else {
      try {
        // The stage screen leaves the audio session in recording mode, where
        // iOS routes playback to the earpiece and mutes it entirely while the
        // ringer switch is on silent — which is why the take seemed not to
        // start at all. Hand the session back to playback before every play.
        try {
          await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
        } catch {}

        if (!soundRef.current) {
          const { sound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: false });
          soundRef.current = sound;
          const status = await sound.getStatusAsync();
          if (status?.isLoaded && status.durationMillis) setDuration(Math.round(status.durationMillis / 1000));
          sound.setOnPlaybackStatusUpdate((st: any) => {
            if (!st?.isLoaded) return;
            if (st.durationMillis) setDuration(Math.round(st.durationMillis / 1000));
            setPosition(Math.round((st.positionMillis ?? 0) / 1000));
            if (st.didJustFinish) { setIsPlaying(false); setPosition(0); onPlaybackComplete?.(); }
          });
        }
        // A take that already played sits at its end — rewind, or play() is a
        // no-op and nothing is heard.
        const st = await soundRef.current.getStatusAsync();
        const atEnd =
          st?.durationMillis > 0 && st?.positionMillis >= st.durationMillis - 120;
        if (atEnd || position === 0) {
          try { await soundRef.current.setPositionAsync(0); } catch {}
        }
        await soundRef.current.playAsync();
        setIsPlaying(true);
      } catch (e) { console.warn("Playback error:", e); }
    }
  };

  const progress = duration > 0 && Number.isFinite(duration) ? Math.min(1, position / duration) : 0;
  // At rest the whole take reads solid; while playing, bars right of the
  // already-heard bars stay solid and the rest dim (brightness only, no playhead).
  const showHead = isPlaying || progress > 0;
  const played = showHead ? progress : 1;

  return (
    <WavePill>
      <WavePlayButton playing={isPlaying} onPress={handlePlay} disabled={!uri} />
      <WaveBars values={bars} lit={Math.round(played * bars.length)} />
    </WavePill>
  );
}

const ap = StyleSheet.create({
  bar: { height: 66, borderRadius: 33, borderWidth: 3.5, flexDirection: "row", alignItems: "center", paddingLeft: 9, paddingRight: 18, overflow: "hidden" },
  play: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  pause: { width: 11, height: 11, borderRadius: 2 },
  wave: { flex: 1, height: 50, marginLeft: 12, marginRight: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  waveBar: { width: 2.7, borderRadius: 1.4 },
  head: { position: "absolute", top: 2, width: 7, alignItems: "center" },
  headDot: { width: 7, height: 7, borderRadius: 3.5 },
  headLine: { width: 2.3, height: 42, borderRadius: 1.2, marginTop: -3.5 },
  time: { fontFamily: "Geologica_700Bold", fontSize: 12 },
});

/** Per-text run counter + last coin reward for the Show Time coin ladder. */
const RUNS_KEY = "@kingspeech_showtime_runs_v1";

// ── AI ANALYSIS ───────────────────────────────────────────────────────────────
interface AnalysisResult {
  stars: number;
  score: number;
  silent: boolean;
  feedback: string;
  categories?: {
    diction: { score: number; label: string };
    expressiveness: { score: number; label: string };
    voice: { score: number; label: string };
    confidence: { score: number; label: string };
  };
  // Per-metric weakness scores (1-5) keyed by canonical names used for tips.
  // Includes tempo + pauses on top of the four headline categories.
  metrics?: {
    clarity: number;
    expressiveness: number;
    volume: number;
    confidence: number;
    tempo: number;
    pauses: number;
  };
  errors?: string[];
  /** Personal coaching tip from the server, derived from the weakest criterion. */
  tip?: string;
  // Hidden Show Time signals (never shown to the player).
  textMatch?: number | null; // 0..1 — fraction of the script's words that were said
  wordCount?: number;
  durationSec?: number | null;
  readOk?: boolean; // false = didn't actually read the text (skip / noise)
}

// The score is exactly the average of the four characteristics shown under it
// (clarity, confidence, volume, expressiveness — each 1..5, shown ×2), so the
// number and the breakdown always agree. A take where the text wasn't read is
// handled separately (isSilent → "not counted").
function summarize(result: AnalysisResult) {
  const { metrics, score } = result;
  // Rushing reads as nerves: words per minute over ~155 caps confidence
  // (the server applies the same cap; repeated here for older servers).
  const wpm = typeof result.wordCount === "number" && result.durationSec && result.durationSec > 3
    ? result.wordCount / (result.durationSec / 60)
    : null;
  const confCap = wpm == null ? 5 : wpm > 175 ? 2 : wpm > 155 ? 3 : 5;
  const deliveryVals = metrics
    ? [metrics.clarity, metrics.expressiveness, metrics.volume, Math.min(metrics.confidence, confCap)]
    : [];
  const base10 = deliveryVals.length
    ? (deliveryVals.reduce((a, b) => a + b, 0) / deliveryVals.length) * 2
    : score;
  // Fairness (Dec 2026): the delivery alone can't carry a run that skipped
  // most of the prompter. `textMatch` is the share of the script's words that
  // were actually said; speech recognition misses some words even on a full
  // read, so ~75% coverage already counts as the whole text.
  //   score × (0.35 + 0.65 × read share), and hard caps for barely-read runs.
  let fair = Math.min(10, base10);
  if (typeof result.textMatch === "number") {
    const read = Math.min(1, result.textMatch / 0.75);
    fair *= 0.35 + 0.65 * read;
    if (read < 0.25) fair = Math.min(fair, 3);
    else if (read < 0.5) fair = Math.min(fair, 5);
    else if (read < 0.8) fair = Math.min(fair, 7.5);
  }
  if (typeof result.wordCount === "number" && result.wordCount < 12) fair = Math.min(fair, 2);
  const overall10 = Math.round(Math.max(0, fair) * 10) / 10;
  // Tier / XP all follow the SHOWN overall so nothing contradicts it.
  const finalStars = overall10 >= 8.5 ? 3 : overall10 >= 6 ? 2 : 1;
  const xp = finalStars === 3 ? 10 : finalStars === 2 ? 7 : 4;
  return { overall10, finalStars, xp };
}

// DEV preview data for the Skip button — showcases the score window without a
// recording.
const DEMO_RESULT: AnalysisResult = {
  stars: 3,
  score: 8,
  silent: false,
  feedback: "Пример оценки: уверенное, живое выступление — поработай над паузами и громкостью.",
  categories: {
    diction: { score: 5, label: "Дикция" },
    expressiveness: { score: 5, label: "Выразительность" },
    voice: { score: 3, label: "Голос" },
    confidence: { score: 4, label: "Уверенность" },
  },
  metrics: { clarity: 5, expressiveness: 5, volume: 3, confidence: 4, tempo: 4, pauses: 2 },
  errors: ["Пример: паузы проскакивают — дай ключевым словам прозвучать"],
  tip: "Делай чуть больше осмысленных пауз после ключевых строк.",
};

// Figma order of the "Характеристики" rows.
const METRIC_ORDER = ["clarity", "confidence", "volume", "expressiveness"] as const;

function MetricRow({ label, value }: { label: string; value: number }) {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const v = Math.max(0, Math.min(10, value));
  return (
    <View style={pb.metricRow}>
      <Text numberOfLines={1} style={[pb.metricLabel, { color: isDark ? "rgba(240,238,233,0.85)" : theme.text }]}>{label}</Text>
      <View style={[pb.metricTrack, { backgroundColor: isDark ? "rgba(240,238,233,0.08)" : "rgba(38,38,40,0.08)" }]}>
        {v > 0 ? <View style={[pb.metricFill, { width: `${v * 10}%`, backgroundColor: theme.accent }]} /> : null}
      </View>
      <Text style={[pb.metricValue, { color: theme.text }]}>{Number.isInteger(v) ? String(v) : v.toFixed(1)}</Text>
    </View>
  );
}

// ── MAIN PLAYBACK SCREEN ──────────────────────────────────────────────────────
export default function ShowtimePlaybackScreen() {
  const { recordingUri, title, taskNumber: taskNumberParam, levelId: levelIdParam, mode: modeParam, demo: demoParam, scriptText: scriptTextParam, waveform: waveformParam, draftId: draftIdParam, category: categoryParam } = useLocalSearchParams<{
    draftId?: string;
    category?: string;
    recordingUri: string;
    title: string;
    taskNumber?: string;
    levelId?: string;
    mode?: string;
    demo?: string;
    scriptText?: string;
    waveform?: string;
  }>();
  // Real amplitude envelope of THIS recording, captured during recording.
  const recordedWaveform = React.useMemo<number[] | undefined>(() => {
    if (!waveformParam) return undefined;
    try {
      const arr = JSON.parse(waveformParam);
      return Array.isArray(arr) && arr.length ? arr.map((v: any) => Number(v) || 0) : undefined;
    } catch {
      return undefined;
    }
  }, [waveformParam]);
  // DEV preview: opened from the Skip button to show the score window with
  // example data, no recording required. demo=2 previews the "no metrics"
  // (stars) variant.
  const isDemo = demoParam === "1" || demoParam === "2";
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const { completeTask, getLevelById, addShowTimeRecording, recordMetricScores, logActivity, claimLevelReward, addCoins } = useGame();
  // First clear of a Path Show Time level → trophy + coins, then move on.
  const [victory, setVictory] = useState<{ coins: number; score: number; dur: number } | null>(null);
  // Length of the take, read from the file — the trophy screen falls back to
  // it when the analysis didn't report a duration (it used to show 0:00).
  const recDurRef = React.useRef(0);
  useEffect(() => {
    if (!recordingUri || !Audio) return;
    let snd: any = null;
    let alive = true;
    (async () => {
      try {
        const { sound } = await Audio.Sound.createAsync({ uri: recordingUri }, { shouldPlay: false });
        snd = sound;
        const st = await sound.getStatusAsync();
        if (alive && st?.isLoaded && st.durationMillis) recDurRef.current = Math.round(st.durationMillis / 1000);
      } catch {}
      try { await snd?.unloadAsync(); } catch {}
    })();
    return () => { alive = false; };
  }, [recordingUri]);
  const { t, lang } = useLang();
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const taskNumber = parseInt(taskNumberParam ?? "1", 10) || 1;
  void taskNumber;
  const levelId = levelIdParam ?? "showtime";
  // A My Studio draft read on the stage: no Path progress, can be published.
  const isAuthorRun = modeParam === "author";
  // A ready toast (app/toast/[id].tsx) read the same way: draftId "toast:<id>".
  const toastId = isAuthorRun && draftIdParam?.startsWith("toast:") ? draftIdParam.slice(6) : null;
  // How many times this text was already completed, and the last reward.
  const runKey = isAuthorRun
    ? `author:${draftIdParam || title || ""}`
    : modeParam === "trainer"
      ? `trainer:${levelIdParam || title || ""}`
      : `path:${levelIdParam || ""}`;
  const [runInfo, setRunInfo] = React.useState<{ runs: number; last: number } | null>(null);
  React.useEffect(() => {
    AsyncStorage.getItem(RUNS_KEY)
      .then((raw) => {
        const all = raw ? JSON.parse(raw) : {};
        const rec = all[runKey];
        if (rec) return setRunInfo({ runs: rec.runs ?? 0, last: rec.last ?? 0 });
        // Path levels finished before this ladder existed count as one clear.
        // The trainer / own texts keep their own count and never look at the
        // Path's progress (they only share the coin wallet).
        const lv = runKey.startsWith("path:") && levelIdParam ? getLevelById(levelIdParam) : undefined;
        setRunInfo({ runs: lv?.completed ? 1 : 0, last: 0 });
      })
      .catch(() => setRunInfo({ runs: 0, last: 0 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey]);
  const isTrainer = modeParam === "trainer" || isAuthorRun;
  // Path level: at most MAX_RETAKES re-records, then «Ещё раз» is hidden.
  // The standalone Show Time mode (trainer / author / free play) is unlimited.
  const isPathRun = !isTrainer && !!getLevelById(levelId);
  const canRetake = !isPathRun || showtimeRetakesUsed(levelId) < MAX_RETAKES;
  const { hasRoyal } = useRoyalAccess();
  const studioTrials = useStudioTrials();
  const [paywallOpen, setPaywallOpen] = useState(false);
  const publishDraft = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!hasRoyal) {
      setPaywallOpen(true);
      return;
    }
    // TODO(backend): upload the speech (title, category, text) to the shared catalog.
    appAlert(
      pickLang(lang, { ru: "Скоро", en: "Coming soon", kk: "Жақында" }),
      pickLang(lang, { ru: "Публикация в каталог появится в ближайшем обновлении.", en: "Publishing to the catalog arrives in an upcoming update.", kk: "Каталогқа жариялау жақын арада қосылады." }),
    );
  };

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  // Oscar v6.7 (Royal / Emperor): once the take is scored, the deep review
  // opens first; «Продолжить» reveals the usual review underneath.
  const [oscarSeen, setOscarSeen] = useState(false);
  // Owner: right after the stage, go straight to Oscar "thinking" — the loader
  // is shown from the first frame while the audio session settles (the real
  // analysis still starts after a short delay).
  const [warmingUp, setWarmingUp] = useState(!isDemo);
  const showOscar = (analyzing || warmingUp) && !analysisResult;
  const [completing, setCompleting] = useState(false);
  const [hasListenedFully, setHasListenedFully] = useState(false);
  const [showListenPrompt, setShowListenPrompt] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);

  const handlePlaybackComplete = () => {
    setHasListenedFully(true);
  };

  const navigation = useNavigation();

  useEffect(() => {
    if (hasListenedFully || !recordingUri) return;
    const unsubscribe = navigation.addListener("beforeRemove" as any, (e: any) => {
      e.preventDefault();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    });
    return unsubscribe;
  }, [hasListenedFully, recordingUri, navigation]);

  const headerOpacity = useSharedValue(0);
  const contentY = useSharedValue(rs(40));
  const contentOpacity = useSharedValue(0);

  useEffect(() => {
    headerOpacity.value = withTiming(1, { duration: 600 });
    contentY.value = withDelay(300, withSpring(0, { damping: 16 }));
    contentOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));

    // DEV preview: show example results immediately, skip real analysis.
    if (isDemo) {
      setHasListenedFully(true);
      setAnalysisResult(
        demoParam === "2"
          ? { stars: 2, score: 7, silent: false, feedback: "", errors: [] }
          : DEMO_RESULT,
      );
      return;
    }

    // Always trigger analysis — handles both recorded and missing audio
    const timer = setTimeout(() => runAnalysis(), 2200);
    return () => clearTimeout(timer);
  }, []);

  const runAnalysis = async () => {
    if (analyzing || analysisResult) return;
    setAnalyzing(true);
    setWarmingUp(false);

    // If no recording available, give a default score so the user can still proceed
    if (!recordingUri) {
      setTimeout(() => {
        setAnalysisResult({ stars: 2, score: 7, silent: false, feedback: t("recordingNotSavedFallback"), errors: [] });
        setAnalyzing(false);
      }, 800);
      return;
    }

    try {
      let audioBase64 = "";
      if (Platform.OS === "web") {
        const response = await fetch(recordingUri);
        const blob = await response.blob();
        const reader = new FileReader();
        audioBase64 = await new Promise<string>((resolve, reject) => {
          reader.onload = () => {
            const result = reader.result as string;
            resolve(result.split(",")[1] ?? "");
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } else {
        // Use string literal "base64" — EncodingType enum not reliably accessible via require()
        const FileSystem = require("expo-file-system/legacy");
        audioBase64 = await FileSystem.readAsStringAsync(recordingUri, { encoding: "base64" });
      }

      if (!audioBase64) {
        setAnalysisResult({ stars: 2, score: 7, silent: false, feedback: t("couldNotReadRecording"), errors: [] });
        return;
      }

      const apiUrl = new URL("/api/analyze-speech", getApiUrl()).toString();
      // Module number drives the analyzer's leniency: early modules are scored
      // gently and encouragingly, later ones more honestly (see /api/analyze-speech).
      const moduleNumber = getLevelById(levelId)?.module;
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audioBase64, title, moduleNumber, scriptText: scriptTextParam ?? "", lang, ageGroup: ageGroupParam(), gender: playerGender() }),
      });
      const data = await res.json();
      if (typeof data.stars === "number") {
        setAnalysisResult({
          stars: data.stars,
          score: data.score,
          silent: data.silent ?? false,
          feedback: data.feedback ?? "",
          categories: data.categories,
          metrics: (() => {
            // Shown confidence follows the same fast-pace cap as the score.
            const m = data.metrics;
            const words = typeof data.wordCount === "number" ? data.wordCount : 0;
            const secs = typeof data.durationSec === "number" ? data.durationSec : 0;
            if (!m || secs <= 3) return m;
            const wpm = words / (secs / 60);
            const cap = wpm > 175 ? 2 : wpm > 155 ? 3 : 5;
            return { ...m, confidence: Math.min(m.confidence, cap) };
          })(),
          errors: data.errors ?? [],
          tip: typeof data.tip === "string" ? data.tip : undefined,
          textMatch: typeof data.textMatch === "number" ? data.textMatch : null,
          wordCount: typeof data.wordCount === "number" ? data.wordCount : 0,
          durationSec: typeof data.durationSec === "number" ? data.durationSec : null,
          readOk: data.readOk !== false,
        });
        if (data.stars === 0) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } else {
          Haptics.notificationAsync(
            data.stars === 3
              ? Haptics.NotificationFeedbackType.Success
              : Haptics.NotificationFeedbackType.Warning
          );
        }
      } else {
        setAnalysisResult({ stars: 2, score: 7, silent: false, feedback: t("goodPerformanceFallback"), errors: [] });
      }
    } catch (e) {
      console.warn("Analysis error:", e);
      setAnalysisResult({ stars: 2, score: 7, silent: false, feedback: t("analysisUnavailable"), errors: [] });
    } finally {
      setAnalyzing(false);
    }
  };

  // After Show Time, advance to the next path level instead of dumping the
  // player back on the map. Trainer mode (free play) still returns to map.
  const goAfterShowTime = () => {
    // Show Time is a TWO-screen modal stack: showtime-stage → showtime-playback.
    // Replacing only the top (playback) leaves showtime-stage mounted underneath,
    // so the next level (e.g. Reading) renders as a window ON TOP of the lingering
    // Show Time screen. Collapse the whole Show Time flow back to the map first,
    // then open the next level fresh — exactly like tapping its tile on the map.
    if (isAuthorRun) {
      // Back to My Studio (the stage and this screen close) — or to the toast.
      if (toastId?.startsWith("author-")) router.dismissTo({ pathname: "/toast-author", params: { id: toastId.slice(7) } });
      else if (toastId) router.dismissTo({ pathname: "/toast/[id]", params: { id: toastId } });
      else router.dismissTo("/author");
      return;
    }
    router.dismissAll();

    if (isTrainer) return; // dismissAll already returned to the map
    const all = getLevelsData(lang);
    const idx = all.findIndex((l) => l.id === levelId);
    const next = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;
    if (!next) return;
    if (next.id.startsWith("showtime")) {
      router.push({ pathname: "/showtime-stage", params: { levelId: next.id, mode: "game" } });
    } else if (next.id.startsWith("vocabulary")) {
      router.push({ pathname: "/vocabulary-level", params: { levelId: next.id, moduleId: String(next.module) } });
    } else {
      router.push({ pathname: "/level/[id]", params: { id: next.id } });
    }
  };

  // Actual completion: record progress and move on. Called either after the
  // player listened fully, or when they explicitly skip the self-listen prompt.
  const proceed = () => {
    if (completing) return;
    setCompleting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    playSfx("success").catch(() => {});

    // «В ударе»: a Path Show Time level is credited as a Path level by
    // completeTask; any other run (trainer, own text, topics) is Show Time.
    if (!isDemo && (isTrainer || !getLevelById(levelId))) logActivity("other");

    // Coins for this run (ladder above). Path first clear goes through
    // claimLevelReward so the level is marked as rewarded too.
    if (!isDemo && runPlan) {
      const sc = analysisResult ? summarize(analysisResult).overall10 : 7;
      let paid = 0;
      if (runPlan.pays) {
        const amount = coinsForScore(sc, runPlan.max);
        if (runPlan.isPath && runPlan.runs === 0) paid = claimLevelReward(levelId, sc) || amount;
        else { addCoins(amount); paid = amount; }
      }
      AsyncStorage.getItem(RUNS_KEY)
        .then((raw) => {
          const all = raw ? JSON.parse(raw) : {};
          all[runKey] = { runs: runPlan.runs + 1, last: runPlan.pays ? paid : runInfo?.last ?? 0 };
          return AsyncStorage.setItem(RUNS_KEY, JSON.stringify(all));
        })
        .catch(() => {});
    }
    if (!isTrainer && !isDemo) {
      // The level's score is the one shown on this screen.
      const shown = analysisResult ? summarize(analysisResult).overall10 : null;
      const score = shown ?? analysisResult?.score ?? 7;
      completeTask(levelId as any, 1, score);
      completeTask(levelId as any, 2, score);
      completeTask(levelId as any, 3, score);

      // Only attribute archives & weak metrics to a rank when the levelId
      // resolves to a real Path level — otherwise this is trainer/free-play
      // and would pollute rank-1 data.
      const pathLevel = getLevelById(levelId);
      if (pathLevel) {
        const rank = getRankForSection(pathLevel.module).index;

        if (recordingUri) {
          // Out of the OS cache into documents, so the library can still play it later.
          const take = recordingUri;
          persistRecording(take, "showtime").then((u) => addShowTimeRecording(rank, u));
        }

        // Persist every metric score (not just weak ones) so RankUpScreen
        // can rank metrics by their average across the whole rank window.
        // Prefer the richer `metrics` payload (clarity/volume/tempo/pauses
        // already mapped to RankUp tip names); fall back to the legacy
        // `categories` shape if an older server response is in flight.
        const metrics = analysisResult?.metrics;
        if (metrics) {
          recordMetricScores(rank, {
            clarity: metrics.clarity,
            expressiveness: metrics.expressiveness,
            volume: metrics.volume,
            confidence: metrics.confidence,
            tempo: metrics.tempo,
            pauses: metrics.pauses,
          });
        } else {
          const cats = analysisResult?.categories;
          if (cats) {
            recordMetricScores(rank, {
              clarity: cats.diction.score,
              expressiveness: cats.expressiveness.score,
              volume: cats.voice.score,
              confidence: cats.confidence.score,
            });
          }
        }
      }
    }

    // Coins are paid above; Show Time has no separate trophy screen — its own
    // score screen is the finale.
    goAfterShowTime();
  };

  // Royal: Oscar v6.7 is the whole review — it opens straight after the stage
  // (its own loader with the checks), and «Продолжить» completes the level
  // without the standard review underneath. Only a silent take falls back to
  // the standard screen, which blocks progression.
  const royalFlow = hasRoyal && !demoParam && !!recordingUri;
  const [royalDone, setRoyalDone] = useState(false);
  const finishRoyal = () => {
    // Oscar already played the take back — release the leave-guard first so
    // the navigation in proceed() (next render) isn't blocked.
    setHasListenedFully(true);
    setRoyalDone(true);
  };
  useEffect(() => {
    if (!royalDone || !analysisResult || completing) return;
    if (analysisResult.silent || analysisResult.stars === 0) {
      setOscarSeen(true);
      return;
    }
    proceed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [royalDone, analysisResult]);

  const handleDone = () => {
    if (completing) return;
    // Block progression if the player said nothing
    if (analysisResult && (analysisResult.silent || analysisResult.stars === 0)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    // Encourage full self-listening before moving on — but allow skipping.
    if (!hasListenedFully && recordingUri) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setShowListenPrompt(true);
      return;
    }
    proceed();
  };

  const skipListening = () => {
    // TODO (task 1.15 — monetization): gate this skip behind a rewarded ad,
    // i.e. only allow proceeding here once the player has watched an ad.
    // Ads are intentionally NOT wired up yet — for now the prompt is a soft
    // nudge and skipping is always allowed.
    setShowListenPrompt(false);
    setHasListenedFully(true);
    proceed();
  };

  // Didn't speak → blocks progression (must read the text and try again).
  // NOTE: we block only on true silence, not on the low-text-match signal, since
  // STT on a long Show Time script isn't reliable enough to fail a genuine read.
  const isSilent = !!analysisResult && (analysisResult.silent || analysisResult.stars === 0);

  const headerStyle = useAnimatedStyle(() => ({ opacity: headerOpacity.value }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: contentOpacity.value, transform: [{ translateY: contentY.value }] }));

  const sum = analysisResult && !isSilent ? summarize(analysisResult) : null;
  // Coins from the score calculator — paid only on the first clear of a Path
  // level (see proceed()), so replays / trainer / own texts show 0.
  // Coin ladder per run (see RUNS_KEY): Path — 1st clear up to 20, 2nd up to
  // 10; trainer / own text — up to 10 for the first two runs; from the 3rd
  // run on the screen shows the last reward but pays nothing.
  const runPlan = React.useMemo(() => {
    if (!runInfo) return null;
    const isPath = !isTrainer && !!getLevelById(levelId);
    const runs = runInfo.runs;
    const max = isPath && runs === 0 ? 20 : runs < 2 ? 10 : 0;
    return { isPath, runs, max, pays: max > 0 };
  }, [runInfo, isTrainer, levelId]); // eslint-disable-line react-hooks/exhaustive-deps
  const earnedCoins = !sum
    ? 0
    : isDemo
      ? coinsForScore(sum.overall10, 20)
      : runPlan?.pays
        ? coinsForScore(sum.overall10, runPlan.max)
        : runInfo?.last ?? 0;
  const rewardEligible = isDemo || !!runPlan?.pays;
  // Oscar + headline at the top: follows the score, a fresh line each time.
  const headlineSeed = React.useMemo(() => Math.random(), [analysisResult]);
  const headline = analysisResult ? showtimeHeadline(sum ? sum.overall10 : null, isSilent, headlineSeed) : null;
  const metrics = analysisResult?.metrics;
  const metricRows = metrics
    ? METRIC_ORDER.map((k) => aspectsFromMetrics5(metrics, lang).find((a) => a.key === k)).filter(Boolean) as { key: string; label: string; score: number }[]
    : [];
  const tip = (analysisResult?.tip ?? "").trim();
  const feedbackText = (analysisResult?.feedback ?? "").trim();
  const improve = (analysisResult?.errors ?? [])
    .map((e) => (typeof e === "string" ? e.trim() : ""))
    .filter((e) => e && e.toLowerCase() !== tip.toLowerCase())
    .slice(0, 3);

  const labelColor = isDark ? "rgba(240,238,233,0.5)" : theme.textSecondary;
  const dimColor = isDark ? "rgba(240,238,233,0.35)" : theme.textMuted;
  const cardStyle = {
    backgroundColor: isDark ? "rgba(240,238,233,0.05)" : theme.card,
    borderColor: isDark ? "rgba(240,238,233,0.08)" : theme.cardBorder,
  };
  const dividerColor = isDark ? "rgba(240,238,233,0.08)" : theme.cardBorder;

  return (
    <View style={[pb.container, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[pb.scroll, { paddingTop: topPad + rs(55), paddingBottom: bottomPad + rs(40) }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[pb.hero, headerStyle]}>
          <OscarMascot emotion={headline?.emotion ?? "idle"} size={rs(150)} tight />
          <Animated.Text key={headline ? pickLang(lang, headline.line) : "review"} entering={FadeIn.duration(400)} style={[pb.title, pb.heroTitle, { color: theme.text }]}>
            {headline
              ? pickLang(lang, headline.line)
              : pickLang(lang, { ru: "Разбор выступления", en: "Performance review", kk: "Сөз сөйлеуді талдау" })}
          </Animated.Text>
        </Animated.View>

        <Animated.View style={[contentStyle, { flexGrow: 1 }]}>
          {/* Overall score + verdict */}
          {sum ? (
            <Animated.View entering={FadeInUp.delay(100).duration(500)} style={pb.scoreBlock}>
              {/* Two-cell tab: score | coins earned (calculator: coinsForLevel) */}
              <View style={[pb.statTab, cardStyle]}>
                <Animated.View entering={ZoomIn.delay(250).duration(400)} style={pb.statCell}>
                  <Text style={[pb.label, { color: labelColor }]}>{pickLang(lang, { ru: "ОЦЕНКА", en: "SCORE", kk: "БАҒА" })}</Text>
                  <View style={pb.scoreRow}>
                    <Text style={[pb.scoreNum, { color: theme.text }]}>{sum.overall10.toFixed(1)}</Text>
                    <Text style={[pb.scoreMax, { color: dimColor }]}>/10</Text>
                  </View>
                </Animated.View>
                <View style={[pb.statDivider, { backgroundColor: dividerColor }]} />
                <Animated.View entering={ZoomIn.delay(400).duration(400)} style={pb.statCell}>
                  <Text style={[pb.label, { color: labelColor }]}>{pickLang(lang, { ru: "МОНЕТЫ", en: "COINS", kk: "МОНЕТАЛАР" })}</Text>
                  <View style={pb.scoreRow}>
                    <Text style={[pb.scoreNum, { color: theme.text }]}>{rewardEligible ? "+" : ""}{earnedCoins}</Text>
                    <CoinIcon size={rs(30)} color={theme.text} />
                  </View>
                  {runInfo && !rewardEligible ? (
                    <Text style={[pb.statNote, { color: dimColor }]}>
                      {pickLang(lang, { ru: "прошлая награда · не начисляется", en: "last reward · not paid again", kk: "соңғы сыйлық · қайта берілмейді" })}
                    </Text>
                  ) : null}
                </Animated.View>
              </View>
              {/* Without the per-aspect breakdown the stars carry the tier
                  (Figma 209:2485). */}
              {!metrics ? (
                <View style={[pb.starsRow, { marginTop: rs(14) }]}>
                  {[1, 2, 3].map((n) => (
                    <Animated.View key={n} entering={ZoomIn.delay(300 + n * 150).duration(300)}>
                      <RoundStar
                        size={rs(30)}
                        filled={n <= sum.finalStars}
                        emptyColor={isDark ? "#F0EEE9" : "#262628"}
                        emptyOpacity={0.12}
                      />
                    </Animated.View>
                  ))}
                </View>
              ) : null}
            </Animated.View>
          ) : null}

          {/* Didn't read the text → not counted */}
          {isSilent ? (
            <Animated.View entering={FadeInUp.delay(100).duration(500)} style={[pb.card, cardStyle, { marginTop: rs(28), gap: rs(12) }]}>
              <Text style={[pb.label, { color: labelColor }]}>{t("notCounted").toUpperCase()}</Text>
              <Text style={[pb.tip, { color: theme.text }]}>
                {pickLang(lang, {
                  ru: "Кажется, ты не читал текст вслух. Прочитай его и пройди уровень снова.",
                  en: "Looks like the text wasn't read aloud. Read it and pass the level again.",
                  kk: "Мәтінді дауыстап оқымаған сияқтысыз. Оны оқып, деңгейден қайта өтіңіз.",
                })}
              </Text>
            </Animated.View>
          ) : null}

          {/* Coaching tip — surfaced from /api/analyze-speech.tip */}
          {sum && tip ? (
            <Animated.View entering={FadeIn.delay(600).duration(400)} style={[pb.card, cardStyle, { marginTop: rs(28), gap: rs(16) }]}>
              <Text style={[pb.label, { color: labelColor }]}>{pickLang(lang, { ru: "СОВЕТ", en: "TIP", kk: "КЕҢЕС" })}</Text>
              <Text style={[pb.tip, { color: theme.text }]}>{tip}</Text>
            </Animated.View>
          ) : null}

          {/* Feedback: what the jury heard + numbered points to improve. */}
          {sum && (feedbackText || improve.length) ? (
            <Animated.View entering={FadeIn.delay(700).duration(400)} style={[pb.card, cardStyle, { marginTop: rs(16), gap: rs(14) }]}>
              {feedbackText ? (
                <>
                  <Text style={[pb.label, { color: labelColor }]}>{pickLang(lang, { ru: "РАЗБОР", en: "FEEDBACK", kk: "ТАЛДАУ" })}</Text>
                  <Text style={[pb.feedback, { color: theme.text }]}>{feedbackText}</Text>
                </>
              ) : null}
              {feedbackText && improve.length ? <View style={[pb.fbDivider, { backgroundColor: isDark ? "rgba(240,238,233,0.08)" : theme.cardBorder }]} /> : null}
              {improve.length ? (
                <>
                  <Text style={[pb.label, { color: labelColor }]}>{pickLang(lang, { ru: "ЧТО УЛУЧШИТЬ", en: "TO IMPROVE", kk: "НЕНІ ЖАҚСАРТУ КЕРЕК" })}</Text>
                  <View style={{ gap: rs(10) }}>
                    {improve.map((e, k) => (
                      <View key={k} style={pb.noteRow}>
                        <Text style={[pb.noteNum, { color: labelColor }]}>{k + 1}.</Text>
                        <Text style={[pb.fbNote, { color: theme.text }]}>{e}</Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : null}
            </Animated.View>
          ) : null}

          {/* "How, not only what" — a standing reminder after every performance. */}
          {sum ? (
            <Animated.View entering={FadeIn.delay(800).duration(400)} style={[pb.card, cardStyle, { marginTop: rs(16), gap: rs(12) }]}>
              <Text style={[pb.label, { color: labelColor }]}>{pickLang(lang, SHOWTIME_AFTER_TIP.title).toUpperCase()}</Text>
              <Text style={[pb.feedback, { color: theme.text }]}>{pickLang(lang, SHOWTIME_AFTER_TIP.body)}</Text>
            </Animated.View>
          ) : null}

          {/* Before the result: what to listen for while it's being analysed. */}
          {!analysisResult && !showOscar ? (
            <View style={[pb.card, cardStyle, { marginTop: rs(28), gap: rs(10) }]}>
              <Text style={[pb.label, { color: labelColor }]}>{t("whatToEvaluate").toUpperCase()}</Text>
              {[t("evalQ1"), t("evalQ2"), t("evalQ3"), t("evalQ4"), t("evalQ5")].map((q, i) => (
                <Animated.View key={i} entering={FadeInDown.delay(600 + i * 80).duration(350)} style={pb.evalRow}>
                  <Text style={[pb.evalNum, { color: labelColor }]}>{i + 1}</Text>
                  <Text style={[pb.evalText, { color: theme.text }]}>{q}</Text>
                </Animated.View>
              ))}
            </View>
          ) : null}

          {showOscar ? (
            <View style={[pb.card, cardStyle, { marginTop: rs(28), flexDirection: "row", alignItems: "center", justifyContent: "center", gap: rs(12) }]}>
              <ActivityIndicator color={theme.accent} size="small" />
              <Text style={[pb.evalText, { color: theme.textSecondary }]}>{t("aiAnalyzing")}</Text>
            </View>
          ) : null}

          <Text style={[pb.label, { color: labelColor, marginTop: rs(36), marginBottom: rs(12) }]}>
            {pickLang(lang, { ru: "ВЫСТУПЛЕНИЕ", en: "PERFORMANCE", kk: "СӨЗ СӨЙЛЕУ" })}
          </Text>

          {/* Performance card: theme, replay, characteristics */}
          <View style={[pb.card, cardStyle, { gap: rs(14) }]}>
            <View style={pb.cardHead}>
              <Text style={[pb.label, { color: labelColor }]}>{pickLang(lang, { ru: "ТЕМА", en: "TOPIC", kk: "ТАҚЫРЫП" })}</Text>
              {sum ? (
                <View style={pb.ansScore}>
                  <Text style={[pb.ansScoreNum, { color: theme.text }]}>{sum.overall10.toFixed(1)}</Text>
                  <Text style={[pb.ansScoreMax, { color: dimColor }]}>/10</Text>
                </View>
              ) : null}
            </View>
            {title ? <Text style={[pb.topic, { color: theme.text }]}>«{title}»</Text> : null}

            <AudioPlayer uri={recordingUri ?? ""} waveform={recordedWaveform} onPlaybackComplete={handlePlaybackComplete} />

            {!recordingUri ? (
              <Text style={[pb.note, { color: isDark ? "rgba(240,238,233,0.4)" : theme.textMuted }]}>{t("recordingNotSaved")}</Text>
            ) : !hasListenedFully ? (
              <Text style={[pb.note, { color: isDark ? "rgba(240,238,233,0.4)" : theme.textMuted }]}>{t("listenToEnd")}</Text>
            ) : null}

            {metricRows.length && !isSilent ? (
              <>
                <View style={[pb.divider, { backgroundColor: dividerColor }]} />
                <Pressable
                  onPress={() => setDetailsOpen((v) => !v)}
                  style={pb.toggle}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: detailsOpen }}
                >
                  <Text style={[pb.toggleText, { color: isDark ? "rgba(240,238,233,0.7)" : theme.textSecondary }]}>
                    {pickLang(lang, { ru: "Характеристики", en: "Breakdown", kk: "Көрсеткіштер" })}
                  </Text>
                  <View style={[pb.chevron, { backgroundColor: isDark ? "rgba(240,238,233,0.08)" : "rgba(38,38,40,0.06)" }]}>
                    <Ionicons name={detailsOpen ? "chevron-up" : "chevron-down"} size={rs(16)} color={theme.text} />
                  </View>
                </Pressable>
                {detailsOpen ? (
                  <View style={{ gap: rs(12) }}>
                    {metricRows.map((a) => (
                      <MetricRow key={a.key} label={a.label} value={a.score} />
                    ))}
                  </View>
                ) : null}
              </>
            ) : null}
          </View>

          <View style={{ flexGrow: 1, minHeight: rs(44) }} />

          {/* My Studio draft: publish to the catalog — Royal plan only */}
          {isAuthorRun && !toastId && sum ? (
            <Pressable
              onPress={publishDraft}
              style={({ pressed }) => [pb.btn, pb.publishBtn, { backgroundColor: theme.text, opacity: pressed ? 0.85 : 1 }]}
              accessibilityRole="button"
            >
              <Ionicons name={hasRoyal ? "megaphone" : "lock-closed"} size={rs(16)} color={theme.bg} />
              <Text style={[pb.btnTextPrimary, { color: theme.bg }]} numberOfLines={1}>
                {pickLang(lang, { ru: "Опубликовать", en: "Publish", kk: "Жариялау" })}
              </Text>
              {!hasRoyal ? (
                <View style={pb.royalTag}>
                  <Text style={pb.royalTagText}>{pickLang(lang, { ru: "КОРОЛЕВСКИЙ", en: "ROYAL", kk: "ПАТША" })}</Text>
                </View>
              ) : null}
            </Pressable>
          ) : null}

          {/* Actions */}
          <View style={pb.actions}>
            {canRetake ? (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                // replace (not push) so playback doesn't stack on top of stage.
                if (isAuthorRun) {
                  // Free plan out of My Studio trial runs → the subscription.
                  if (!studioTrials.canRun) {
                    router.push("/subscription");
                    return;
                  }
                  router.replace({ pathname: "/showtime-stage", params: { source: "author", title: title ?? "", text: scriptTextParam ?? "", category: categoryParam ?? "", draftId: draftIdParam ?? "" } });
                  return;
                }
                if (isPathRun) addShowtimeRetake(levelId);
                router.replace({ pathname: "/showtime-stage", params: { levelId, mode: isTrainer ? "trainer" : "game", retake: "1" } });
              }}
              style={({ pressed }) => [
                pb.btn,
                {
                  backgroundColor: isDark ? "#2E2E2F" : theme.card,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[pb.btnTextSecondary, { color: theme.text }]} numberOfLines={1}>{t("again")}</Text>
            </Pressable>
            ) : null}
            <Pressable
              onPress={handleDone}
              disabled={completing || isSilent || !analysisResult}
              style={({ pressed }) => [
                pb.btn,
                isSilent
                  ? { backgroundColor: isDark ? "rgba(240,238,233,0.06)" : theme.card }
                  : { backgroundColor: theme.accent },
                { opacity: pressed || completing || !analysisResult ? 0.5 : 1 },
              ]}
            >
              {completing ? (
                <ActivityIndicator size="small" color={theme.accentText} />
              ) : isSilent ? (
                <>
                  <Ionicons name="book-outline" size={rs(16)} color={theme.textMuted} />
                  <Text style={[pb.btnTextPrimary, { color: theme.textMuted }]}>
                    {pickLang(lang, { ru: "Прочитай текст", en: "Read the text", kk: "Мәтінді оқу" })}
                  </Text>
                </>
              ) : (
                <>
                  <Text style={[pb.btnTextPrimary, { color: theme.accentText }]} numberOfLines={1}>{t("forward")}</Text>
                  <NextChevron color={theme.accentText} size={rs(14)} />
                </>
              )}
            </Pressable>
          </View>
        </Animated.View>
      </ScrollView>

      <SpeechAnalyzingLoader visible={showOscar && !royalFlow} lang={lang} />

      {victory ? (
        <LevelCompleteModal
          visible
          levelTitle=""
          xpEarned={victory.coins}
          avgScore={victory.score}
          bestScore={victory.score}
          durationSec={victory.dur}
          hasNext
          onNext={goAfterShowTime}
          onMap={() => router.dismissAll()}
          onClose={() => router.dismissAll()}
          t={t}
          lang={lang}
        />
      ) : null}

      <StageGlassDialog
        visible={paywallOpen}
        icon={<Ionicons name="lock-closed" size={rs(32)} color={theme.text} />}
        title={pickLang(lang, { ru: "Публикация — с подпиской", en: "Publishing needs a plan", kk: "Жариялау — жазылыммен" })}
        message={pickLang(lang, {
          ru: "Публиковать свои выступления в каталог можно с подпиской «Королевский».",
          en: "Publishing your speeches to the catalog comes with the Royal plan.",
          kk: "Өз сөздеріңізді каталогқа «Патша» жазылымымен жариялай аласыз.",
        })}
        stacked
        onRequestClose={() => setPaywallOpen(false)}
        buttons={[
          { label: pickLang(lang, { ru: "Оформить подписку", en: "Get Royal", kk: "Жазылымды рәсімдеу" }), variant: "primary", onPress: () => { setPaywallOpen(false); router.push("/subscription"); } },
          { label: pickLang(lang, { ru: "Не сейчас", en: "Not now", kk: "Қазір емес" }), variant: "link", onPress: () => setPaywallOpen(false) },
        ]}
      />

      {/* Figma 36:1228 "Show Time · Послушай себя (modal)" */}
      <StageGlassDialog
        visible={showListenPrompt}
        icon={<SvgXml xml={headphonesXml.replace(/#FFD857/g, isDark ? "#F0EEE9" : "#000000")} width={rs(38)} height={rs(38)} />}
        title={pickLang(lang, { ru: "Послушай себя", en: "Listen to yourself", kk: "Өзіңізді тыңдаңыз" })}
        message={
          pickLang(lang, {
            ru: "Прослушай свою речь до конца - честный самоанализ это шаг к тому, чтобы стать лучше.",
            en: "Listen to your speech to the end — honest self-reflection is a real step toward getting better.",
            kk: "Сөзіңізді соңына дейін тыңдаңыз - өзіңізді шынайы талдау жақсаруға жасалған қадам.",
          })
        }
        stacked
        onRequestClose={() => setShowListenPrompt(false)}
        buttons={[
          { label: pickLang(lang, { ru: "Дослушать", en: "Listen", kk: "Тыңдау" }), variant: "primary", onPress: () => setShowListenPrompt(false) },
          { label: pickLang(lang, { ru: "Пропустить", en: "Skip", kk: "Өткізіп жіберу" }), variant: "link", onPress: skipListening },
        ]}
      />

      {royalFlow && !oscarSeen ? (
        <OscarDeepReport
          clips={[{ uri: recordingUri, label: String(title || "Show Time"), text: typeof scriptTextParam === "string" ? scriptTextParam.slice(0, 2000) : undefined }]}
          lang={lang}
          kind={isAuthorRun ? "studio" : "showtime"}
          topPad={topPad}
          bottomPad={bottomPad}
          onContinue={finishRoyal}
        />
      ) : null}
    </View>
  );
}

const pb = StyleSheet.create({
  container: { flex: 1 },
  // maxWidth only bites on tablets (480 × UI_SCALE): a centred results column
  scroll: { flexGrow: 1, paddingHorizontal: 20, width: "100%", maxWidth: 480, alignSelf: "center" },
  title: { fontFamily: "Geologica_900Black", fontSize: 28, lineHeight: 34, letterSpacing: -0.28 },
  hero: { alignItems: "center", marginTop: -rs(30) },
  heroTitle: { textAlign: "center", marginTop: rs(6) },
  label: { fontFamily: "Geologica_600SemiBold", fontSize: 12, letterSpacing: 0.6 },
  scoreBlock: { marginTop: 28, gap: 4 },
  statTab: { flexDirection: "row", borderRadius: 24, borderWidth: 1.5, paddingVertical: 18 },
  statCell: { flex: 1, paddingHorizontal: 18, gap: 6 },
  statDivider: { width: 1.5, marginVertical: 2 },
  statNote: { fontFamily: "Geologica_500Medium", fontSize: 11 },
  feedback: { fontFamily: "Geologica_500Medium", fontSize: 15, lineHeight: 21 },
  fbDivider: { height: 1.5, borderRadius: 1 },
  noteRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  noteNum: { minWidth: 16, fontFamily: "Geologica_600SemiBold", fontSize: 15, lineHeight: 21 },
  fbNote: { flex: 1, fontFamily: "Geologica_500Medium", fontSize: 15, lineHeight: 21 },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  scoreNum: { fontFamily: "Geologica_900Black", fontSize: 46, lineHeight: 52, letterSpacing: -1.2 },
  scoreMax: { fontFamily: "Geologica_700Bold", fontSize: 18, letterSpacing: -0.2 },
  starsRow: { flexDirection: "row", gap: 8 },
  verdictRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 10 },
  verdict: { fontFamily: "Geologica_800ExtraBold", fontSize: 17 },
  xpPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 32 },
  xpText: { fontFamily: "Geologica_700Bold", fontSize: 13, letterSpacing: 0.65 },
  card: { borderRadius: 22, borderWidth: 2, padding: 20 },
  tip: { fontFamily: "Geologica_600SemiBold", fontSize: 16, lineHeight: 22 },
  evalRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  evalNum: { fontFamily: "Geologica_600SemiBold", fontSize: 14, width: 14, lineHeight: 20 },
  evalText: { flex: 1, fontFamily: "Geologica_500Medium", fontSize: 14, lineHeight: 20 },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  ansScore: { flexDirection: "row", alignItems: "baseline", gap: 2 },
  ansScoreNum: { fontFamily: "Geologica_900Black", fontSize: 22, letterSpacing: -0.11 },
  ansScoreMax: { fontFamily: "Geologica_700Bold", fontSize: 13 },
  topic: { fontFamily: "Geologica_800ExtraBold", fontSize: 17, lineHeight: 23 },
  note: { fontFamily: "Geologica_400Regular", fontSize: 12.5 },
  divider: { height: 1 },
  toggle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  toggleText: { fontFamily: "Geologica_700Bold", fontSize: 14 },
  chevron: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  metricRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  metricLabel: { width: 134, fontFamily: "Geologica_700Bold", fontSize: 14 },
  metricTrack: { flex: 1, height: 6, borderRadius: 3, overflow: "hidden" },
  metricFill: { height: 6, borderRadius: 3 },
  metricValue: { width: 24, textAlign: "right", fontFamily: "Geologica_700Bold", fontSize: 15 },
  actions: { flexDirection: "row", gap: 12 },
  publishBtn: { flex: 0, alignSelf: "stretch", marginBottom: 12 },
  royalTag: { backgroundColor: "#FFD857", borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  royalTagText: { color: "#262628", fontSize: 10, letterSpacing: 0.6, fontFamily: "Geologica_800ExtraBold" },
  btn: { flex: 1, minHeight: 50, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 32, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  btnTextSecondary: { fontFamily: "Geologica_600SemiBold", fontSize: 15, textAlign: "center", flexShrink: 1 },
  btnTextPrimary: { fontFamily: "Geologica_700Bold", fontSize: 15, textAlign: "center", flexShrink: 1 },
});
