// ─────────────────────────────────────────────────────────────────────────────
// Oscar v6.7 — the Royal review, played as a short story:
//
//   1. intro   — Oscar, the score and two lines about the performance;
//   2. listen  — the screen scrolls down, the intro fades away and the take
//                plays back live: the wave fills up, the words light up, and
//                each moment drops onto the timeline as an upside-down drop
//                when the playback reaches it (four kinds per level type —
//                see server/oscarDeep.ts KIND_SETS);
//   3. advice  — scrolls on: Oscar's advice (plain text), then his task.
//
// While the server works, the standard analysing screen is shown with
// Oscar's own steps and a faint «Oscar v6.7» at the bottom.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Platform, useWindowDimensions } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn, useSharedValue, useAnimatedStyle, withTiming, Easing } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import OscarMascot from "@/components/OscarMascot";
import NextChevron from "@/components/NextChevron";
import { Ionicons } from "@expo/vector-icons";
import SpeechAnalyzingLoader from "@/components/SpeechAnalyzingLoader";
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

const INTRO_MS = 3400;
const DOT = rs(14);
const MARK_H = DOT * 2 + rs(6);

const fmtT = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** a marker dot; a missed accent is a hollow ring */
function Dot({ color, hollow }: { color: string; hollow?: boolean }) {
  return (
    <View
      style={{
        width: DOT, height: DOT, borderRadius: DOT / 2,
        backgroundColor: hollow ? "transparent" : color,
        borderWidth: hollow ? rs(3) : 0, borderColor: color,
      }}
    />
  );
}

// ── playback: the clips one after another, the position drives everything ────

function usePlayback(clips: OscarClip[], durations: number[], onEnd: () => void) {
  const [clip, setClip] = useState(0);
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const sound = useRef<any>(null);
  const urls = useRef<string[]>([]);
  const timer = useRef<any>(null);
  const t0 = useRef(0);
  const gen = useRef(0);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;

  const unload = async () => {
    clearInterval(timer.current);
    const s = sound.current;
    sound.current = null;
    if (s) { try { await s.stopAsync?.(); } catch {} try { await s.unloadAsync?.(); } catch {} }
  };

  const sourceFor = async (c: OscarClip): Promise<string | null> => {
    if (c.uri) return c.uri;
    if (!c.base64) return null;
    try {
      if (Platform.OS === "web") {
        const blob = await (await fetch(`data:${c.mime || "audio/webm"};base64,${c.base64}`)).blob();
        const u = URL.createObjectURL(blob);
        urls.current.push(u);
        return u;
      }
      const FileSystem = require("expo-file-system/legacy");
      const ext = (c.mime?.split("/").pop() || "m4a").replace(/[^a-z0-9]/gi, "") || "m4a";
      const path = `${FileSystem.cacheDirectory}oscar_take_${Date.now()}.${ext}`;
      await FileSystem.writeAsStringAsync(path, c.base64, { encoding: "base64" });
      urls.current.push(path);
      return path;
    } catch {
      return null;
    }
  };

  const playClip = useCallback(async (i: number) => {
    const g = ++gen.current;
    await unload();
    if (g !== gen.current) return;
    setClip(i);
    setPos(0);
    setPlaying(true);
    // audio if it can play; the clock keeps the animation going either way
    try {
      const { Audio } = require("@/lib/av");
      const uri = await sourceFor(clips[i]);
      if (uri && g === gen.current) {
        await Audio.setAudioModeAsync?.({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
        const { sound: s } = await Audio.Sound.createAsync({ uri }, { shouldPlay: false });
        if (g !== gen.current) { s.unloadAsync?.(); return; }
        sound.current = s;
        await s.playAsync();
      }
    } catch (e) {
      console.warn("[oscar] playback failed, the timeline runs on its own:", e);
    }
    if (g !== gen.current) return;
    t0.current = Date.now();
    const dur = durations[i] || 1;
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
        if (i + 1 < clips.length) setTimeout(() => { if (g === gen.current) playClip(i + 1); }, 500);
        else { setPlaying(false); unload(); onEndRef.current(); }
        return;
      }
      setPos(p);
    }, 80);
  }, [clips, durations]);

  /** jump to the end: everything shown, nothing playing */
  const finish = useCallback(() => {
    gen.current++;
    unload();
    setPlaying(false);
    setClip(Math.max(0, clips.length - 1));
    setPos(durations[clips.length - 1] || 0);
  }, [clips, durations]);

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

  return { clip, pos, playing, playClip, finish, show };
}

// ── the timeline of one take ────────────────────────────────────────────────

function Timeline({ report, clip, pos, live, lang }: { report: OscarReport; clip: number; pos: number; live: boolean; lang: Lang }) {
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
          if (pos < e.t) return null;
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
                <Dot color={color} hollow={e.kind === "accent" && e.good === false} />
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
    f === "filler" ? META.filler.color : f === "slip" ? META.slip.color : f === "accent" || f === "miss" ? META.accent.color : undefined;
  return (
    <Text style={[st.captions, { color: theme.textMuted }]} numberOfLines={2} accessibilityLabel={pickLang(lang, { ru: "Текст записи", en: "Transcript", kk: "Жазба мәтіні" })}>
      {slice.map((w, j) => {
        const i = from + j;
        const said = i <= cur;
        const c = said && w.f !== "miss" ? color(w.f) : undefined;
        return (
          <Text
            key={i}
            style={{
              color: c ?? (said ? theme.text : theme.textMuted),
              opacity: said ? 1 : 0.45,
              fontFamily: c ? "Geologica_800ExtraBold" : "Geologica_500Medium",
              textDecorationLine: said && w.f === "miss" ? "underline" : "none",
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

type Stage = "intro" | "listen" | "advice";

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
  const [stage, setStage] = useState<Stage>("intro");
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const load = useCallback(() => {
    setError(false);
    setReport(null);
    runOscarDeep({ clips, lang, kind })
      .then((r) => { if (alive.current) setReport(r); })
      .catch((e) => {
        console.warn("[oscar] deep review failed:", e);
        if (alive.current) setError(true);
      });
  }, [clips, lang, kind]);
  useEffect(load, []);

  const durations = useMemo(() => report?.clips.map((c) => c.durationSec) ?? [], [report]);
  const toAdvice = useCallback(() => { setTimeout(() => { if (alive.current) setStage("advice"); }, 600); }, []);
  const player = usePlayback(clips, durations, toAdvice);

  // the story: intro → listen → advice
  const scroll = useRef<any>(null);
  const recY = useRef(0);
  const adviceY = useRef(0);
  const introOp = useSharedValue(1);
  const introStyle = useAnimatedStyle(() => ({ opacity: introOp.value, transform: [{ translateY: (1 - introOp.value) * -rs(24) }] }));
  useEffect(() => {
    if (!report) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const id = setTimeout(() => { if (alive.current) setStage((s) => (s === "intro" ? "listen" : s)); }, INTRO_MS);
    return () => clearTimeout(id);
  }, [report]);
  useEffect(() => {
    if (stage === "listen") {
      introOp.value = withTiming(0, { duration: 650, easing: Easing.out(Easing.quad) });
      setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, recY.current - rs(8)), animated: true }), 60);
      player.playClip(0);
    } else if (stage === "advice") {
      setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, adviceY.current - screenH * 0.42), animated: true }), 150);
      // once the task card has faded in, bring it fully above the button
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 1700);
    }
  }, [stage]);

  // a light tick when a drop lands
  const landed = useRef(0);
  useEffect(() => {
    if (!report || stage !== "listen") return;
    const n = report.events.filter((e) => report.kinds.includes(e.kind) && (e.clip < player.clip || (e.clip === player.clip && e.t <= player.pos))).length;
    if (n > landed.current) Haptics.selectionAsync().catch(() => {});
    landed.current = n;
  }, [player.pos, player.clip]);

  const skip = () => {
    player.finish();
    introOp.value = withTiming(0, { duration: 300 });
    setStage("advice");
  };
  /** after the first run: play / stop the take shown, the review stays on screen */
  const togglePlay = () => {
    Haptics.selectionAsync().catch(() => {});
    if (stage !== "advice") return skip();
    if (player.playing) player.show(clipNow);
    else player.playClip(clipNow);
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

  const live = stage === "listen" || player.playing;
  const clipNow = report ? Math.min(player.clip, report.clips.length - 1) : 0;
  const shownUpTo = (clipIdx: number, t: number) => !live || clipIdx < player.clip || (clipIdx === player.clip && t <= player.pos);
  const dark = themeMode === "dark";
  const cardBg = dark ? "rgba(240,238,233,0.06)" : theme.card;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.bg, zIndex: 300, elevation: 300 }]}>
      {!report && !error ? <SpeechAnalyzingLoader visible lang={lang} phrases={steps} footer="Oscar v6.7" /> : null}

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
          <ScrollView
            ref={scroll}
            scrollEnabled={stage === "advice"}
            contentContainerStyle={{ paddingTop: topPad, paddingBottom: bottomPad + rs(120), paddingHorizontal: rs(20) }}
            showsVerticalScrollIndicator={false}
          >
            {/* 1 · intro: Oscar, the score, two lines */}
            <Animated.View style={[{ minHeight: screenH - topPad - bottomPad - rs(40), justifyContent: "center" }, introStyle]}>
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
            </Animated.View>

            {/* 2 · the take, played back live */}
            <View onLayout={(e) => { recY.current = e.nativeEvent.layout.y; }} style={{ minHeight: screenH * 0.55 }}>
              {stage !== "intro" ? (
                <Animated.View entering={FadeIn.delay(250).duration(700)}>
                  <Text style={[st.kicker, { color: theme.textMuted }]}>
                    {pickLang(lang, { ru: "ЗАПИСЬ ВЫСТУПЛЕНИЯ", en: "YOUR TAKE", kk: "СӨЗ ЖАЗБАСЫ" })}
                    {report.clips.length > 1 ? `  ·  ${report.clips[clipNow].label}` : ""}
                  </Text>
                  <View style={[st.card, { backgroundColor: cardBg, marginTop: rs(12) }]}>
                    {/* play / stop: during the first run it stops and jumps to the review */}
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
                      {stage === "advice" && report.clips.length > 1
                        ? report.clips.map((_, i) => (
                            <Pressable key={i} onPress={() => player.playClip(i)} style={[st.chip, { backgroundColor: i === clipNow ? theme.text : "transparent", borderWidth: i === clipNow ? 0 : 1.5, borderColor: dark ? "rgba(240,238,233,0.2)" : "rgba(38,38,40,0.15)" }]}>
                              <Text style={[st.chipText, { color: i === clipNow ? theme.bg : theme.text }]}>{String(i + 1)}</Text>
                            </Pressable>
                          ))
                        : null}
                    </View>
                    <Timeline report={report} clip={clipNow} pos={player.pos} live={live} lang={lang} />
                  </View>

                  {/* the four things this level is checked on */}
                  <View style={st.legend}>
                    {report.kinds.map((k) => {
                      const evs = report.events.filter((e) => e.kind === k && shownUpTo(e.clip, e.t));
                      const n = k === "accent" ? evs.filter((e) => e.good).length : evs.length;
                      const total = k === "accent" ? report.events.filter((e) => e.kind === "accent").length : null;
                      return (
                        <View key={k} style={[st.legendItem, { backgroundColor: cardBg }]}>
                          <Dot color={META[k].color} />
                          <Text style={[st.legendText, { color: theme.text }]} numberOfLines={1}>{pickLang(lang, META[k])}</Text>
                          <Text style={[st.legendCount, { color: theme.text }]}>{total != null && !live ? `${n}/${total}` : String(n)}</Text>
                        </View>
                      );
                    })}
                  </View>

                </Animated.View>
              ) : null}
            </View>

            {/* 3 · Oscar's advice, then his task — text only */}
            <View onLayout={(e) => { adviceY.current = e.nativeEvent.layout.y; }}>
              {stage === "advice" ? (
                <>
                  <Animated.View entering={FadeInDown.delay(250).duration(550)} style={[st.card, { backgroundColor: cardBg, marginTop: rs(8) }]}>
                    <Text style={[st.kicker, { color: theme.textMuted }]}>{pickLang(lang, { ru: "СОВЕТ", en: "ADVICE", kk: "КЕҢЕС" })}</Text>
                    <Text style={[st.advice, { color: theme.text }]}>{report.advice}</Text>
                  </Animated.View>
                  <Animated.View entering={FadeInDown.delay(1050).duration(550)} style={[st.card, { backgroundColor: cardBg, marginTop: rs(12) }]}>
                    <Text style={[st.kicker, { color: theme.textMuted }]}>{pickLang(lang, { ru: "ЗАДАНИЕ", en: "TASK", kk: "ТАПСЫРМА" })}</Text>
                    {report.task.title ? <Text style={[st.taskTitle, { color: theme.text }]}>{report.task.title}</Text> : null}
                    <Text style={[st.body, { color: theme.text, marginTop: rs(8) }]}>{report.task.text}</Text>
                  </Animated.View>
                </>
              ) : null}
            </View>
          </ScrollView>

          {stage !== "advice" ? (
            <Pressable
              onPress={skip}
              hitSlop={10}
              accessibilityLabel={pickLang(lang, { ru: "Дальше", en: "Next", kk: "Әрі қарай" })}
              style={({ pressed }) => [st.skip, { top: topPad + rs(8), backgroundColor: cardBg, transform: [{ scale: pressed ? 0.92 : 1 }] }]}
            >
              <NextChevron size={rs(15)} color={theme.text} />
            </Pressable>
          ) : (
            <Animated.View entering={FadeIn.delay(1500).duration(400)} style={[st.footer, { paddingBottom: bottomPad + rs(14) }]}>
              <LinearGradient colors={[theme.bg + "00", theme.bg]} locations={[0, 0.45]} style={StyleSheet.absoluteFill} pointerEvents="none" />
              <Pressable onPress={onContinue} style={({ pressed }) => [st.cta, { backgroundColor: theme.accent, transform: [{ translateY: pressed ? 2 : 0 }] }]}>
                <Text style={st.ctaText}>{continueLabel ?? pickLang(lang, { ru: "Продолжить", en: "Continue", kk: "Жалғастыру" })}</Text>
                <NextChevron size={rs(14)} color="#262628" />
              </Pressable>
            </Animated.View>
          )}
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
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: rs(40), paddingHorizontal: rs(20) },
  cta: { height: rs(54), borderRadius: rs(27), flexDirection: "row", alignItems: "center", justifyContent: "center", gap: rs(6) },
  ctaText: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(16), color: "#262628" },
});
