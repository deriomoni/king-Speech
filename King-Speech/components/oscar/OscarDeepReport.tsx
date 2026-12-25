// ─────────────────────────────────────────────────────────────────────────────
// Oscar v6.7 — the Royal review, played as a short story:
//
// three pages, moved through with the Back / Next buttons at the bottom:
//   1. Oscar, the score and two lines about the performance;
//   2. the take — on the first visit it plays back live: the wave fills up,
//      the words light up and each moment drops onto the timeline when the
//      playback reaches it (four kinds per level type — server KIND_SETS);
//   3. the take again on top, Oscar's advice and his task. A time in the
//      advice («0:15») is a link: it plays the take from a few seconds before.
//
// While the server works, the standard analysing screen is shown with
// Oscar's own steps and a faint «Oscar v6.7» at the bottom.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Platform, useWindowDimensions } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import OscarMascot from "@/components/OscarMascot";
import NextChevron from "@/components/NextChevron";
import { Ionicons } from "@expo/vector-icons";
import SpeechAnalyzingLoader from "@/components/SpeechAnalyzingLoader";
import { MEMES, MEME_ASPECT } from "@/lib/memes";
import * as Haptics from "@/lib/haptics";
import { useTheme } from "@/context/ThemeContext";
import { pickLang, type Lang } from "@/context/LangContext";
import { rs } from "@/lib/responsive";
import { runOscarDeep, type OscarClip, type OscarEventKind, type OscarLevelKind, type OscarReport, type OscarWord } from "@/services/oscarDeep";

const META: Record<OscarEventKind, { color: string; ru: string; en: string; kk: string }> = {
  filler: { color: "#FF9F1C", ru: "Слова-паразиты", en: "Filler words", kk: "Арам сөздер" },
  pause: { color: "#9B6BFF", ru: "Паузы", en: "Pauses", kk: "Үзілістер" },
  rush: { color: "#3D8BFF", ru: "Быстро", en: "Too fast", kk: "Жылдам" },
  quiet: { color: "#F5C518", ru: "Тихо", en: "Too quiet", kk: "Ақырын" },
  accent: { color: "#22C55E", ru: "Акценты", en: "Accents", kk: "Екпін" },
  slip: { color: "#FF5A5A", ru: "Оговорки", en: "Slips", kk: "Шатасу" },
};

const DOT = rs(14);
const MARK_H = DOT * 2 + rs(6);

const fmtT = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** a marker dot */
function Dot({ color }: { color: string }) {
  return <View style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: color }} />;
}

/** only what the player did: accents they stressed count, missed ones are not shown */
function onlyDone(r: OscarReport): OscarReport {
  return {
    ...r,
    events: r.events.filter((e) => !(e.kind === "accent" && e.good === false)),
    clips: r.clips.map((c) => ({ ...c, words: c.words.map((w) => (w.f === "miss" ? { ...w, f: undefined } : w)) })),
  };
}

// ── playback: one clip at a time (or all of them in a row on the first run) ──

/** waits until the player has the file loaded; play() before that is dropped on iOS */
async function whenLoaded(s: any, maxMs = 2500) {
  const t = Date.now();
  while (Date.now() - t < maxMs) {
    try {
      const st = await s.getStatusAsync();
      if (st?.isLoaded && (st.durationMillis ?? 0) > 0) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 60));
  }
}

function usePlayback(clips: OscarClip[], durations: number[]) {
  const [clip, setClip] = useState(0);
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const sound = useRef<any>(null);
  // one playable file per clip, made once: re-writing it on every tap could
  // race the player and leave a take silent
  const sources = useRef<Map<number, string | null>>(new Map());
  const urls = useRef<string[]>([]);
  const timer = useRef<any>(null);
  const t0 = useRef(0);
  const gen = useRef(0);

  const unload = async () => {
    clearInterval(timer.current);
    const s = sound.current;
    sound.current = null;
    if (s) { try { await s.stopAsync?.(); } catch {} try { await s.unloadAsync?.(); } catch {} }
  };

  const sourceFor = async (i: number): Promise<string | null> => {
    if (sources.current.has(i)) return sources.current.get(i) ?? null;
    const c = clips[i];
    let out: string | null = null;
    try {
      if (c.uri) out = c.uri;
      else if (c.base64 && Platform.OS === "web") {
        const blob = await (await fetch(`data:${c.mime || "audio/webm"};base64,${c.base64}`)).blob();
        out = URL.createObjectURL(blob);
        urls.current.push(out);
      } else if (c.base64) {
        const FileSystem = require("expo-file-system/legacy");
        const ext = (c.mime?.split("/").pop() || "m4a").replace(/[^a-z0-9]/gi, "") || "m4a";
        out = `${FileSystem.cacheDirectory}oscar_take_${Date.now()}_${i}.${ext}`;
        await FileSystem.writeAsStringAsync(out, c.base64, { encoding: "base64" });
        urls.current.push(out);
      }
    } catch {
      out = null;
    }
    sources.current.set(i, out);
    return out;
  };

  /**
   * Plays clip `i` from `from` seconds. `chain`: go on to the next clips
   * (the first run through the whole performance).
   */
  const playClip = useCallback(async (i: number, from = 0, chain = false) => {
    const g = ++gen.current;
    await unload();
    if (g !== gen.current) return;
    const dur = durations[i] || 1;
    const start = Math.max(0, Math.min(from, dur - 0.5));
    setClip(i);
    setPos(start);
    setPlaying(true);
    // audio if it can play; the clock keeps the animation going either way
    try {
      const { Audio } = require("@/lib/av");
      const uri = await sourceFor(i);
      if (uri && g === gen.current) {
        await Audio.setAudioModeAsync?.({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
        const { sound: s } = await Audio.Sound.createAsync({ uri }, { shouldPlay: false });
        if (g !== gen.current) { s.unloadAsync?.(); return; }
        sound.current = s;
        await whenLoaded(s);
        if (g !== gen.current) return;
        if (start > 0) await s.setPositionAsync(start * 1000);
        await s.playAsync();
      }
    } catch (e) {
      console.warn("[oscar] playback failed, the timeline runs on its own:", e);
    }
    if (g !== gen.current) return;
    t0.current = Date.now() - start * 1000;
    timer.current = setInterval(async () => {
      if (g !== gen.current) return;
      let p = (Date.now() - t0.current) / 1000;
      const s = sound.current;
      if (s) {
        try {
          const stt = await s.getStatusAsync();
          const ap = (stt?.positionMillis ?? 0) / 1000;
          // while it plays, the audio is the clock; once it stops (the file can
          // end a little before the analysed length) the clock carries on
          if (stt?.isLoaded && stt.isPlaying && ap > 0) { p = ap; t0.current = Date.now() - ap * 1000; }
          if (stt?.didJustFinish) p = dur;
        } catch {}
      }
      if (g !== gen.current) return;
      if (p >= dur - 0.1) {
        clearInterval(timer.current);
        setPos(dur);
        if (chain && i + 1 < clips.length) setTimeout(() => { if (g === gen.current) playClip(i + 1, 0, true); }, 500);
        else { setPlaying(false); unload(); }
        return;
      }
      setPos(p);
    }, 80);
  }, [clips, durations]);

  /** stop and show clip `i` as fully reviewed */
  const show = useCallback((i: number) => {
    gen.current++;
    unload();
    setPlaying(false);
    setClip(i);
    setPos(durations[i] || 0);
  }, [durations]);

  useEffect(() => () => {
    gen.current++;
    unload();
    urls.current.forEach((u) => {
      if (u.startsWith("blob:")) { try { URL.revokeObjectURL(u); } catch {} }
      else { try { require("expo-file-system/legacy").deleteAsync(u, { idempotent: true }).catch(() => {}); } catch {} }
    });
  }, []);

  return { clip, pos, playing, playClip, show };
}


// ── the timeline of one take ────────────────────────────────────────────────

function Timeline({ report, clip, pos, live, firstRun, lang }: { report: OscarReport; clip: number; pos: number; live: boolean; firstRun: boolean; lang: Lang }) {
  const { theme, themeMode } = useTheme();
  const dark = themeMode === "dark";
  const c = report.clips[clip];
  const dur = Math.max(0.5, c.durationSec);
  const [w, setW] = useState(0);
  const H = rs(70);

  // markers: one row, a second row when two would overlap
  const drops = useMemo(() => {
    const lastX = [-99, -99];
    return report.events
      .filter((e) => e.clip === clip && report.kinds.includes(e.kind))
      .map((e) => {
        const x = (Math.min(e.t, dur) / dur) * w;
        const row = x - lastX[0] >= DOT + 3 ? 0 : x - lastX[1] >= DOT + 3 ? 1 : 0;
        lastX[row] = x;
        return { e, x, row };
      });
  }, [report, clip, w, dur]);

  const played = Math.min(1, pos / dur);
  return (
    <View>
      <View onLayout={(ev) => setW(ev.nativeEvent.layout.width)}>
        <View style={{ height: MARK_H }} />
        <View style={{ height: H, flexDirection: "row", alignItems: "center", gap: 2 }}>
          {c.envelope.map((v, i) => (
            <View
              key={i}
              style={{
                flex: 1, height: Math.max(3, v * H), borderRadius: 2,
                backgroundColor: i / c.envelope.length <= played ? theme.text : dark ? "rgba(240,238,233,0.18)" : "rgba(38,38,40,0.14)",
              }}
            />
          ))}
          {live ? (
            <View style={{ position: "absolute", top: -rs(4), bottom: -rs(4), left: `${played * 100}%`, width: 2, borderRadius: 1, backgroundColor: theme.accent }} />
          ) : null}
        </View>
        {/* a dot on a line that runs down through the wave to the exact moment */}
        {w > 0 && drops.map(({ e, x, row }, i) => {
          if (firstRun && pos < e.t) return null;
          const color = META[e.kind].color;
          const top = row === 0 ? MARK_H - DOT : 0;
          return (
            <Animated.View
              key={`${clip}-${i}`}
              entering={FadeIn.duration(220)}
              pointerEvents="none"
              style={{ position: "absolute", left: x - DOT / 2, width: DOT, top, bottom: -rs(4), alignItems: "center" }}
            >
              <View style={{ position: "absolute", top: DOT / 2, bottom: 0, width: 2, borderRadius: 1, backgroundColor: color, opacity: 0.9 }} />
              <Animated.View entering={ZoomIn.springify().damping(11)}>
                <Dot color={color} />
              </Animated.View>
            </Animated.View>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: rs(6) }}>
        <Text style={[st.axis, { color: theme.textMuted }]}>{live ? fmtT(pos) : "0:00"}</Text>
        <Text style={[st.axis, { color: theme.textMuted }]}>{fmtT(dur)}</Text>
      </View>
      <Captions words={c.words} pos={pos} lang={lang} />
    </View>
  );
}

/** the words around the playhead; flagged ones light up in their colour */
function Captions({ words, pos, lang }: { words: OscarWord[]; pos: number; lang: Lang }) {
  const { theme } = useTheme();
  if (!words.length) return null;
  let cur = -1;
  for (let i = 0; i < words.length; i++) if (words[i].s <= pos) cur = i;
  const from = Math.max(0, Math.min(cur - 4, words.length - 9));
  const slice = words.slice(from, from + 9);
  const color = (f?: OscarWord["f"]) =>
    f === "filler" ? META.filler.color : f === "slip" ? META.slip.color : f === "accent" ? META.accent.color : undefined;
  return (
    <Text style={[st.captions, { color: theme.textMuted }]} numberOfLines={2} accessibilityLabel={pickLang(lang, { ru: "Текст записи", en: "Transcript", kk: "Жазба мәтіні" })}>
      {slice.map((w, j) => {
        const i = from + j;
        const said = i <= cur;
        const c = said ? color(w.f) : undefined;
        return (
          <Text
            key={i}
            style={{
              color: c ?? (said ? theme.text : theme.textMuted),
              opacity: said ? 1 : 0.45,
              fontFamily: c ? "Geologica_800ExtraBold" : "Geologica_500Medium",
              textDecorationColor: META.accent.color,
            }}
          >
            {w.w + " "}
          </Text>
        );
      })}
    </Text>
  );
}

// ── the screen ──────────────────────────────────────────────────────────────

/** the three steps of the review; the player moves between them with the buttons */
type Page = 0 | 1 | 2;

/** «0:15» in the advice: which take and second it points at */
const ORDINALS: RegExp[] = [
  /(перв|first|бірінші)/i,
  /(втор|second|екінші)/i,
  /(трет|third|үшінші)/i,
  /(четв[её]рт|fourth|төртінші)/i,
  /(пят|fifth|бесінші)/i,
];

/** «во втором ответе на 0:14» → clip 1: the ordinal right before the time wins */
function ordinalBefore(text: string): number | null {
  const tail = text.slice(-48);
  let best: { i: number; at: number } | null = null;
  ORDINALS.forEach((re, i) => {
    const m = [...tail.matchAll(new RegExp(re.source, "gi"))].pop();
    if (m && (m.index ?? -1) > (best?.at ?? -1)) best = { i, at: m.index ?? 0 };
  });
  return best ? (best as { i: number }).i : null;
}

function resolveTime(report: OscarReport, t: number, fallbackClip: number, hint: number | null) {
  if (hint != null && hint < report.clips.length) return hint;
  const near = report.events.find((e) => Math.abs(e.t - t) <= 2);
  if (near) return near.clip;
  if (t <= (report.clips[fallbackClip]?.durationSec ?? 0)) return fallbackClip;
  const i = report.clips.findIndex((c) => t <= c.durationSec);
  return i >= 0 ? i : fallbackClip;
}

/** advice text with every «m:ss» as a blue link that plays that moment */
function AdviceText({ text, onTime, style }: { text: string; onTime: (sec: number, clipHint: number | null) => void; style: any }) {
  const parts: React.ReactNode[] = [];
  const re = /\b(\d{1,2}):([0-5]\d)\b/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const sec = Number(m[1]) * 60 + Number(m[2]);
    const hint = ordinalBefore(text.slice(0, m.index));
    parts.push(
      <Text key={m.index} onPress={() => onTime(sec, hint)} style={{ color: TIME_LINK }} suppressHighlighting={false}>
        {m[0]}
      </Text>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <Text style={style}>{parts}</Text>;
}

const TIME_LINK = "#3D8BFF";
/** a moment from the advice plays from a little before it, for context */
const LEAD_IN_SEC = 5;

export default function OscarDeepReport({ clips, lang, kind, topPad, bottomPad, onContinue, continueLabel }: {
  clips: OscarClip[];
  lang: Lang;
  kind: OscarLevelKind;
  topPad: number;
  bottomPad: number;
  onContinue: () => void;
  continueLabel?: string;
}) {
  const { theme, themeMode } = useTheme();
  const { height: screenH } = useWindowDimensions();
  const [report, setReport] = useState<OscarReport | null>(null);
  const [error, setError] = useState(false);
  const [page, setPage] = useState<Page>(0);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const load = useCallback(() => {
    setError(false);
    setReport(null);
    runOscarDeep({ clips, lang, kind })
      .then((r) => { if (alive.current) setReport(onlyDone(r)); })
      .catch((e) => {
        console.warn("[oscar] deep review failed:", e);
        if (alive.current) setError(true);
      });
  }, [clips, lang, kind]);
  useEffect(load, []);

  const durations = useMemo(() => report?.clips.map((c) => c.durationSec) ?? [], [report]);
  const player = usePlayback(clips, durations);

  useEffect(() => {
    if (report) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [report]);

  // The take plays through once, the first time its page opens; after that
  // the player starts it with the play button or a time in the advice.
  const firstRunDone = useRef(false);
  const [firstRun, setFirstRun] = useState(false);
  useEffect(() => {
    if (!report) return;
    if (page === 1 && !firstRunDone.current) {
      firstRunDone.current = true;
      setFirstRun(true);
      player.playClip(0, 0, true);
    }
  }, [page, report]);
  useEffect(() => {
    if (firstRun && !player.playing && player.pos > 0 && player.clip === (report?.clips.length ?? 1) - 1) setFirstRun(false);
  }, [player.playing]);

  const scroll = useRef<any>(null);
  const go = (to: Page) => {
    Haptics.selectionAsync().catch(() => {});
    // leaving a page stops the sound; the review stays on screen
    if (player.playing) player.show(player.clip);
    setFirstRun(false);
    setPage(to);
    scroll.current?.scrollTo?.({ y: 0, animated: false });
  };
  const next = () => (page < 2 ? go((page + 1) as Page) : onContinue());
  const back = () => { if (page > 0) go((page - 1) as Page); };

  // a light tick when a drop lands
  const landed = useRef(0);
  useEffect(() => {
    if (!report || !player.playing) return;
    const n = report.events.filter((e) => report.kinds.includes(e.kind) && (e.clip < player.clip || (e.clip === player.clip && e.t <= player.pos))).length;
    if (n > landed.current) Haptics.selectionAsync().catch(() => {});
    landed.current = n;
  }, [player.pos, player.clip]);

  const clipNow = report ? Math.min(player.clip, report.clips.length - 1) : 0;
  const togglePlay = () => {
    Haptics.selectionAsync().catch(() => {});
    setFirstRun(false);
    if (player.playing) player.show(clipNow);
    else player.playClip(clipNow);
  };
  /** a time in the advice: lift the take card into view and play from just before it */
  const playAt = (sec: number, clipHint: number | null) => {
    if (!report) return;
    Haptics.selectionAsync().catch(() => {});
    setFirstRun(false);
    scroll.current?.scrollTo?.({ y: 0, animated: true });
    const ci = resolveTime(report, sec, clipNow, clipHint);
    player.playClip(ci, Math.max(0, sec - LEAD_IN_SEC));
  };

  const steps = [
    pickLang(lang, { ru: "Слушаю запись…", en: "Listening to your take…", kk: "Жазбаны тыңдап жатырмын…" }),
    pickLang(lang, { ru: "Измеряю громкость и высоту голоса…", en: "Measuring loudness and pitch…", kk: "Дауыс қаттылығы мен биіктігін өлшеймін…" }),
    kind === "interview"
      ? pickLang(lang, { ru: "Ищу паузы и слова-паразиты…", en: "Finding pauses and filler words…", kk: "Үзілістер мен арам сөздерді іздеймін…" })
      : kind === "tongue"
        ? pickLang(lang, { ru: "Проверяю чёткость звуков…", en: "Checking how clear the sounds are…", kk: "Дыбыстардың анықтығын тексеремін…" })
        : pickLang(lang, { ru: "Слушаю, где ты ставишь акценты…", en: "Listening for your accents…", kk: "Екпінді қайда түсіргеніңізді тыңдаймын…" }),
    pickLang(lang, { ru: "Готовлю совет и задание…", en: "Preparing advice and a task…", kk: "Кеңес пен тапсырма дайындаймын…" }),
  ];

  // during the first run the marks appear as the playback reaches them
  const live = firstRun || player.playing;
  const shownUpTo = (clipIdx: number, t: number) => !firstRun || clipIdx < player.clip || (clipIdx === player.clip && t <= player.pos);
  const dark = themeMode === "dark";
  const cardBg = dark ? "rgba(240,238,233,0.06)" : theme.card;
  const FOOTER_H = rs(54) + rs(14) + rs(22) + bottomPad;

  /** the take: play button, take switcher, wave with the marks, captions */
  const takeCard = report ? (
    <>
      <Text style={[st.kicker, { color: theme.textMuted }]}>
        {pickLang(lang, { ru: "ЗАПИСЬ ВЫСТУПЛЕНИЯ", en: "YOUR TAKE", kk: "СӨЗ ЖАЗБАСЫ" })}
        {report.clips.length > 1 ? `  ·  ${report.clips[clipNow].label}` : ""}
      </Text>
      <View style={[st.card, { backgroundColor: cardBg, marginTop: rs(12) }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: rs(8), marginBottom: rs(6) }}>
          <Pressable
            onPress={togglePlay}
            hitSlop={8}
            accessibilityLabel={player.playing ? pickLang(lang, { ru: "Стоп", en: "Stop", kk: "Тоқтату" }) : pickLang(lang, { ru: "Слушать запись", en: "Play the take", kk: "Жазбаны тыңдау" })}
            style={({ pressed }) => [st.play, { backgroundColor: theme.accent, transform: [{ scale: pressed ? 0.92 : 1 }] }]}
          >
            <Ionicons name={player.playing ? "pause" : "play"} size={rs(18)} color="#262628" style={player.playing ? null : { marginLeft: rs(3) }} />
          </Pressable>
          <View style={{ flex: 1 }} />
          {report.clips.length > 1
            ? report.clips.map((_, i) => (
                <Pressable
                  key={i}
                  onPress={() => { setFirstRun(false); player.show(i); }}
                  style={[st.chip, { backgroundColor: i === clipNow ? theme.text : "transparent", borderWidth: i === clipNow ? 0 : 1.5, borderColor: dark ? "rgba(240,238,233,0.2)" : "rgba(38,38,40,0.15)" }]}
                >
                  <Text style={[st.chipText, { color: i === clipNow ? theme.bg : theme.text }]}>{String(i + 1)}</Text>
                </Pressable>
              ))
            : null}
        </View>
        <Timeline report={report} clip={clipNow} pos={player.pos} live={live} firstRun={firstRun} lang={lang} />
      </View>
    </>
  ) : null;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.bg, zIndex: 300, elevation: 300 }]}>
      {!report && !error ? <SpeechAnalyzingLoader visible lang={lang} phrases={steps} footer="Oscar v6.7" checklist art={{ source: MEMES.scientist, aspect: MEME_ASPECT.scientist }} /> : null}

      {error ? (
        <View style={[st.center, { paddingTop: topPad, paddingHorizontal: rs(32) }]}>
          <OscarMascot emotion="sad" size={rs(150)} tight />
          <Text style={[st.h2, { color: theme.text, marginTop: rs(18), textAlign: "center" }]}>
            {pickLang(lang, { ru: "Oscar не смог дослушать запись", en: "Oscar couldn't finish listening", kk: "Oscar жазбаны тыңдап үлгермеді" })}
          </Text>
          <Text style={[st.body, { color: theme.textMuted, textAlign: "center", marginTop: rs(8) }]}>
            {pickLang(lang, { ru: "Проверь интернет и попробуй ещё раз.", en: "Check your connection and try again.", kk: "Интернетті тексеріп, қайталап көріңіз." })}
          </Text>
          <Pressable onPress={load} style={({ pressed }) => [st.cta, { backgroundColor: theme.accent, marginTop: rs(24), alignSelf: "stretch", opacity: pressed ? 0.85 : 1 }]}>
            <Text style={st.ctaText}>{pickLang(lang, { ru: "Повторить", en: "Retry", kk: "Қайталау" })}</Text>
          </Pressable>
          <Pressable onPress={onContinue} hitSlop={10} style={{ marginTop: rs(16) }}>
            <Text style={[st.body, { color: theme.textMuted }]}>{pickLang(lang, { ru: "Пропустить", en: "Skip", kk: "Өткізу" })}</Text>
          </Pressable>
        </View>
      ) : null}

      {report ? (
        <>
          {/* One page at a time. A page only scrolls when it is taller than the
              screen, and never past its own top or bottom. */}
          <ScrollView
            ref={scroll}
            key={`page-${page}`}
            bounces={false}
            alwaysBounceVertical={false}
            overScrollMode="never"
            contentContainerStyle={{ flexGrow: 1, paddingTop: topPad + rs(8), paddingBottom: FOOTER_H + rs(24), paddingHorizontal: rs(20) }}
            showsVerticalScrollIndicator={false}
          >
            {page === 0 ? (
              /* 1 · Oscar, the score, two lines */
              <View style={{ flex: 1, justifyContent: "center", minHeight: screenH * 0.6 }}>
                <Animated.View entering={FadeIn.duration(500)} style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: rs(8) }}>
                  <OscarMascot emotion={report.score >= 8 ? "thumbup" : report.score >= 6 ? "happy" : "notsure"} size={rs(150)} tight />
                  <View>
                    <Animated.Text entering={ZoomIn.delay(350).springify().damping(10)} style={[st.score, { color: theme.text }]}>
                      {report.score.toFixed(1)}
                    </Animated.Text>
                    <Text style={[st.scoreLabel, { color: theme.textMuted }]}>{pickLang(lang, { ru: "из 10", en: "out of 10", kk: "10-нан" })}</Text>
                  </View>
                </Animated.View>
                <Animated.Text entering={FadeInDown.delay(700).duration(500)} style={[st.summary, { color: theme.text }]}>
                  {report.summary}
                </Animated.Text>
              </View>
            ) : page === 1 ? (
              /* 2 · the take, with the four things this level is checked on */
              <Animated.View entering={FadeIn.duration(350)} style={{ flex: 1, justifyContent: "center" }}>
                {takeCard}
                <View style={st.legend}>
                  {report.kinds.map((k) => {
                    const n = report.events.filter((e) => e.kind === k && shownUpTo(e.clip, e.t)).length;
                    return (
                      <View key={k} style={[st.legendItem, { backgroundColor: cardBg }]}>
                        <Dot color={META[k].color} />
                        <Text style={[st.legendText, { color: theme.text }]} numberOfLines={1}>{pickLang(lang, META[k])}</Text>
                        <Text style={[st.legendCount, { color: theme.text }]}>{String(n)}</Text>
                      </View>
                    );
                  })}
                </View>
              </Animated.View>
            ) : (
              /* 3 · the take on top (times in the advice play it), the advice, the task */
              <Animated.View entering={FadeIn.duration(350)}>
                {takeCard}
                <Animated.View entering={FadeInDown.delay(150).duration(500)} style={[st.card, { backgroundColor: cardBg, marginTop: rs(12) }]}>
                  <Text style={[st.kicker, { color: theme.textMuted }]}>{pickLang(lang, { ru: "СОВЕТ", en: "ADVICE", kk: "КЕҢЕС" })}</Text>
                  <AdviceText text={report.advice} onTime={playAt} style={[st.advice, { color: theme.text }]} />
                </Animated.View>
                <Animated.View entering={FadeInDown.delay(450).duration(500)} style={[st.card, { backgroundColor: cardBg, marginTop: rs(12) }]}>
                  <Text style={[st.kicker, { color: theme.textMuted }]}>{pickLang(lang, { ru: "ЗАДАНИЕ", en: "TASK", kk: "ТАПСЫРМА" })}</Text>
                  {report.task.title ? <Text style={[st.taskTitle, { color: theme.text }]}>{report.task.title}</Text> : null}
                  <Text style={[st.body, { color: theme.text, marginTop: rs(8) }]}>{report.task.text}</Text>
                </Animated.View>
              </Animated.View>
            )}
          </ScrollView>

          {/* Back / Next: the player decides when to move on */}
          <View style={[st.footer, { paddingBottom: bottomPad + rs(14) }]}>
            <LinearGradient colors={[theme.bg + "00", theme.bg]} locations={[0, 0.45]} style={StyleSheet.absoluteFill} pointerEvents="none" />
            <View style={{ flexDirection: "row", gap: rs(10) }}>
              {page > 0 ? (
                <Pressable
                  onPress={back}
                  accessibilityLabel={pickLang(lang, { ru: "Назад", en: "Back", kk: "Артқа" })}
                  style={({ pressed }) => [st.cta, st.backBtn, { backgroundColor: cardBg, transform: [{ translateY: pressed ? 2 : 0 }] }]}
                >
                  <Ionicons name="chevron-back" size={rs(18)} color={theme.text} />
                  <Text style={[st.ctaText, { color: theme.text }]}>{pickLang(lang, { ru: "Назад", en: "Back", kk: "Артқа" })}</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={next} style={({ pressed }) => [st.cta, { flex: 1, backgroundColor: theme.accent, transform: [{ translateY: pressed ? 2 : 0 }] }]}>
                <Text style={st.ctaText}>
                  {page < 2
                    ? pickLang(lang, { ru: "Дальше", en: "Next", kk: "Әрі қарай" })
                    : continueLabel ?? pickLang(lang, { ru: "Продолжить", en: "Continue", kk: "Жалғастыру" })}
                </Text>
                <NextChevron size={rs(14)} color="#262628" />
              </Pressable>
            </View>
            {/* where the player is: three dots */}
            <View style={st.dots}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={[st.pageDot, { backgroundColor: i === page ? theme.text : dark ? "rgba(240,238,233,0.2)" : "rgba(38,38,40,0.15)" }]} />
              ))}
            </View>
          </View>
        </>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  h2: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(19) },
  body: { fontFamily: "Geologica_500Medium", fontSize: rs(15), lineHeight: rs(22) },
  score: { fontFamily: "Geologica_900Black", fontSize: rs(64), letterSpacing: -2, lineHeight: rs(68) },
  scoreLabel: { fontFamily: "Geologica_600SemiBold", fontSize: rs(13), marginTop: -rs(2), marginLeft: rs(4) },
  summary: { fontFamily: "Geologica_600SemiBold", fontSize: rs(17), lineHeight: rs(24), textAlign: "center", marginTop: rs(22), paddingHorizontal: rs(8) },
  kicker: { fontFamily: "Geologica_700Bold", fontSize: rs(11), letterSpacing: 1.1 },
  card: { borderRadius: rs(22), padding: rs(16) },
  axis: { fontFamily: "Geologica_600SemiBold", fontSize: rs(11), fontVariant: ["tabular-nums"] },
  captions: { fontFamily: "Geologica_500Medium", fontSize: rs(15), lineHeight: rs(22), marginTop: rs(12), minHeight: rs(44) },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: rs(8), marginTop: rs(12) },
  legendItem: { flexBasis: "46%", flexGrow: 1, flexDirection: "row", alignItems: "center", gap: rs(8), borderRadius: rs(14), paddingVertical: rs(10), paddingHorizontal: rs(12) },
  legendText: { flex: 1, fontFamily: "Geologica_600SemiBold", fontSize: rs(13) },
  legendCount: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(15), fontVariant: ["tabular-nums"] },
  chip: { width: rs(34), height: rs(34), borderRadius: rs(17), alignItems: "center", justifyContent: "center" },
  chipText: { fontFamily: "Geologica_700Bold", fontSize: rs(14) },
  link: { fontFamily: "Geologica_600SemiBold", fontSize: rs(14) },
  advice: { fontFamily: "Geologica_700Bold", fontSize: rs(17), lineHeight: rs(24), marginTop: rs(8) },
  play: { width: rs(40), height: rs(40), borderRadius: rs(20), alignItems: "center", justifyContent: "center" },
  taskTitle: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(18), marginTop: rs(8) },
  skip: { position: "absolute", right: rs(16), width: rs(42), height: rs(42), borderRadius: rs(21), alignItems: "center", justifyContent: "center", paddingLeft: rs(2) },
  backBtn: { paddingHorizontal: rs(18) },
  dots: { flexDirection: "row", justifyContent: "center", gap: rs(6), marginTop: rs(12) },
  pageDot: { width: rs(6), height: rs(6), borderRadius: rs(3) },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: rs(40), paddingHorizontal: rs(20) },
  cta: { height: rs(54), borderRadius: rs(27), flexDirection: "row", alignItems: "center", justifyContent: "center", gap: rs(6) },
  ctaText: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(16), color: "#262628" },
});
