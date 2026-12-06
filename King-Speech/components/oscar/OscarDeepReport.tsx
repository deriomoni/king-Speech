// ─────────────────────────────────────────────────────────────────────────────
// Oscar v6.7 — the Royal review screen. Replaces the standard score screen on
// graded levels for Royal / Emperor players (TaskFlowView, reading, Show Time).
//
//   loading  → Oscar listens (steps tick by while the server works)
//   report   → a voice score; a timeline per take: the loudness wave with
//              coloured marks where the voice broke, got quieter, wobbled,
//              paused, said a filler word or rushed (tap a mark → its row);
//              the list of moments; filler words; Oscar's review and tips;
//              1–2 drills (breathing / a tongue twister / voice).
//   error    → retry or skip (the level never gets stuck on this screen).
// Always dark — it is the «royal box».
// ─────────────────────────────────────────────────────────────────────────────
import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import Animated, { FadeIn, FadeInDown, useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import OscarMascot from "@/components/OscarMascot";
import NextChevron from "@/components/NextChevron";
import * as Haptics from "@/lib/haptics";
import { pickLang, type Lang } from "@/context/LangContext";
import { rs } from "@/lib/responsive";
import { runOscarDeep, type OscarClip, type OscarEvent, type OscarEventKind, type OscarReport } from "@/services/oscarDeep";

const BG = "#0E0E10";
const CARD = "#19191C";
const INK = "#F4F2EE";
const MUTED = "rgba(244,242,238,0.55)";
const GOLD = "#FFCF34";

const KIND: Record<OscarEventKind, { color: string; icon: keyof typeof Ionicons.glyphMap; ru: string; en: string; kk: string }> = {
  break: { color: "#FF5A5A", icon: "flash", ru: "Голос сорвался", en: "Voice cracked", kk: "Дауыс үзілді" },
  quiet: { color: "#6C8CFF", icon: "volume-low", ru: "Стало тише", en: "Got quieter", kk: "Дауыс бәсеңдеді" },
  unstable: { color: "#FFB547", icon: "pulse", ru: "Неустойчиво", en: "Unsteady", kk: "Тұрақсыз" },
  pause: { color: "#9AA0B4", icon: "pause", ru: "Долгая пауза", en: "Long pause", kk: "Ұзақ үзіліс" },
  filler: { color: "#C77DFF", icon: "chatbubble-ellipses", ru: "Слово-паразит", en: "Filler word", kk: "Арам сөз" },
  rush: { color: "#3EE08F", icon: "speedometer", ru: "Ускорение", en: "Rushed", kk: "Асығыс" },
};
const ORDER: OscarEventKind[] = ["break", "quiet", "unstable", "pause", "filler", "rush"];

const fmtT = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function LoadingView({ lang }: { lang: Lang }) {
  const steps = [
    pickLang(lang, { ru: "Слушаю запись…", en: "Listening to your take…", kk: "Жазбаны тыңдап жатырмын…" }),
    pickLang(lang, { ru: "Измеряю громкость и высоту голоса", en: "Measuring loudness and pitch", kk: "Дауыс қаттылығы мен биіктігін өлшеймін" }),
    pickLang(lang, { ru: "Ищу срывы, паузы и слова-паразиты", en: "Finding cracks, pauses and fillers", kk: "Үзілістер мен арам сөздерді іздеймін" }),
    pickLang(lang, { ru: "Готовлю советы и упражнения", en: "Preparing tips and drills", kk: "Кеңестер мен жаттығулар дайындаймын" }),
  ];
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(steps.length - 1, s + 1)), 2600);
    return () => clearInterval(id);
  }, []);
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, []);
  const ring = useAnimatedStyle(() => ({ opacity: 0.25 + 0.5 * p.value, transform: [{ scale: 0.92 + 0.12 * p.value }] }));
  return (
    <View style={s.center}>
      <View style={{ alignItems: "center", justifyContent: "center" }}>
        <Animated.View style={[s.ring, ring]} />
        <OscarMascot emotion="notsure" size={rs(170)} tight />
      </View>
      <View style={s.badge}>
        <Ionicons name="sparkles" size={rs(12)} color={BG} />
        <Text style={s.badgeText}>Oscar v6.7</Text>
      </View>
      <View style={{ marginTop: rs(26), gap: rs(10), alignSelf: "stretch", paddingHorizontal: rs(40) }}>
        {steps.map((t, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: rs(10), opacity: i <= step ? 1 : 0.3 }}>
            <Ionicons name={i < step ? "checkmark-circle" : "ellipse-outline"} size={rs(16)} color={i < step ? GOLD : MUTED} />
            <Text style={[s.body, { color: i <= step ? INK : MUTED }]}>{t}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** the loudness wave of one take with the event marks on it */
function ClipTimeline({ report, clip, selected, onSelect, lang }: {
  report: OscarReport; clip: number; selected: number | null; onSelect: (i: number) => void; lang: Lang;
}) {
  const c = report.clips[clip];
  const dur = Math.max(0.5, c.durationSec);
  const events = report.events.map((e, i) => ({ e, i })).filter(({ e }) => e.clip === clip);
  const H = rs(64);
  return (
    <View style={{ marginTop: rs(14) }}>
      {report.clips.length > 1 ? <Text style={s.clipLabel}>{c.label}</Text> : null}
      <View style={{ height: H + rs(26) }}>
        {/* the wave */}
        <View style={{ position: "absolute", left: 0, right: 0, top: rs(18), height: H, flexDirection: "row", alignItems: "center", gap: 2 }}>
          {c.envelope.map((v, i) => (
            <View key={i} style={{ flex: 1, height: Math.max(2, v * H), borderRadius: 2, backgroundColor: "rgba(244,242,238,0.28)" }} />
          ))}
        </View>
        {/* stretches (quiet / unsteady / pause / rush) as tinted bands */}
        {events.filter(({ e }) => e.dur >= 0.5).map(({ e, i }) => (
          <View
            key={`b${i}`}
            pointerEvents="none"
            style={{
              position: "absolute", top: rs(18), height: H, borderRadius: rs(6),
              left: `${(e.t / dur) * 100}%`, width: `${Math.max(1.5, (Math.min(e.dur, dur - e.t) / dur) * 100)}%`,
              backgroundColor: KIND[e.kind].color, opacity: selected === i ? 0.38 : 0.16,
            }}
          />
        ))}
        {/* marks */}
        {events.map(({ e, i }) => (
          <Pressable
            key={`m${i}`}
            onPress={() => onSelect(i)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`${pickLang(lang, KIND[e.kind])} ${fmtT(e.t)}`}
            style={{ position: "absolute", top: 0, left: `${(e.t / dur) * 100}%`, marginLeft: -rs(8), alignItems: "center" }}
          >
            <View style={[s.mark, { backgroundColor: KIND[e.kind].color, transform: [{ scale: selected === i ? 1.25 : 1 }] }]}>
              <Ionicons name={KIND[e.kind].icon} size={rs(9)} color={BG} />
            </View>
            <View style={{ width: 1.5, height: H + rs(2), backgroundColor: KIND[e.kind].color, opacity: selected === i ? 0.9 : 0.45 }} />
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={s.axis}>0:00</Text>
        <Text style={s.axis}>{fmtT(dur / 2)}</Text>
        <Text style={s.axis}>{fmtT(dur)}</Text>
      </View>
    </View>
  );
}

export default function OscarDeepReport({ clips, lang, kind, topPad, bottomPad, onContinue, continueLabel }: {
  clips: OscarClip[];
  lang: Lang;
  /** what was recorded: "interview" | "tongue" | "reading" | "showtime" | "studio" */
  kind: string;
  topPad: number;
  bottomPad: number;
  onContinue: () => void;
  continueLabel?: string;
}) {
  const [report, setReport] = useState<OscarReport | null>(null);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const scrollRef = useRef<any>(null);
  const rowY = useRef<Record<number, number>>({});
  const listY = useRef(0);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const load = useCallback(() => {
    setError(false);
    setReport(null);
    runOscarDeep({ clips, lang, kind })
      .then((r) => {
        if (!alive.current) return;
        setReport(r);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      })
      .catch((e) => {
        console.warn("[oscar] deep review failed:", e);
        if (alive.current) setError(true);
      });
  }, [clips, lang, kind]);
  useEffect(load, []);

  const select = (i: number) => {
    setSelected(i);
    Haptics.selectionAsync().catch(() => {});
    const y = rowY.current[i];
    if (y != null) scrollRef.current?.scrollTo({ y: Math.max(0, listY.current + y - rs(120)), animated: true });
  };

  const cta = continueLabel ?? pickLang(lang, { ru: "Продолжить", en: "Continue", kk: "Жалғастыру" });

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: BG, zIndex: 300, elevation: 300 }]}>
      <LinearGradient colors={["#2A1E05", BG]} locations={[0, 0.45]} style={StyleSheet.absoluteFill} pointerEvents="none" />

      {!report && !error ? (
        <View style={{ flex: 1, paddingTop: topPad }}>
          <LoadingView lang={lang} />
        </View>
      ) : null}

      {error ? (
        <View style={[s.center, { paddingTop: topPad, paddingHorizontal: rs(32) }]}>
          <OscarMascot emotion="sad" size={rs(150)} tight />
          <Text style={[s.h2, { marginTop: rs(18), textAlign: "center" }]}>
            {pickLang(lang, { ru: "Oscar не смог дослушать запись", en: "Oscar couldn't finish listening", kk: "Oscar жазбаны тыңдап үлгермеді" })}
          </Text>
          <Text style={[s.body, { color: MUTED, textAlign: "center", marginTop: rs(8) }]}>
            {pickLang(lang, { ru: "Проверь интернет и попробуй ещё раз.", en: "Check your connection and try again.", kk: "Интернетті тексеріп, қайталап көріңіз." })}
          </Text>
          <Pressable onPress={load} style={({ pressed }) => [s.cta, { marginTop: rs(24), alignSelf: "stretch", opacity: pressed ? 0.85 : 1 }]}>
            <Text style={s.ctaText}>{pickLang(lang, { ru: "Повторить", en: "Retry", kk: "Қайталау" })}</Text>
          </Pressable>
          <Pressable onPress={onContinue} hitSlop={10} style={{ marginTop: rs(16) }}>
            <Text style={[s.body, { color: MUTED }]}>{pickLang(lang, { ru: "Пропустить", en: "Skip", kk: "Өткізу" })}</Text>
          </Pressable>
        </View>
      ) : null}

      {report ? (
        <>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={{ paddingTop: topPad + rs(12), paddingBottom: bottomPad + rs(110), paddingHorizontal: rs(18) }}
            showsVerticalScrollIndicator={false}
          >
            {/* header: Oscar + version + the voice score */}
            <Animated.View entering={FadeIn.duration(400)} style={{ flexDirection: "row", alignItems: "center" }}>
              <OscarMascot emotion={report.voiceScore >= 8 ? "thumbup" : report.voiceScore >= 6 ? "happy" : "notsure"} size={rs(92)} tight />
              <View style={{ flex: 1, marginLeft: rs(10) }}>
                <View style={[s.badge, { alignSelf: "flex-start", marginTop: 0 }]}>
                  <Ionicons name="sparkles" size={rs(11)} color={BG} />
                  <Text style={s.badgeText}>Oscar v6.7</Text>
                </View>
                <Text style={[s.h1, { marginTop: rs(6) }]}>
                  {pickLang(lang, { ru: "Королевский разбор", en: "Royal review", kk: "Корольдік талдау" })}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={s.score}>{report.voiceScore.toFixed(1)}</Text>
                <Text style={s.scoreLabel}>{pickLang(lang, { ru: "голос", en: "voice", kk: "дауыс" })}</Text>
              </View>
            </Animated.View>

            <Animated.Text entering={FadeInDown.delay(120).duration(400)} style={[s.body, { marginTop: rs(14) }]}>
              {report.summary}
            </Animated.Text>

            {/* timeline */}
            <Animated.View entering={FadeInDown.delay(220).duration(450)} style={[s.card, { marginTop: rs(18) }]}>
              <Text style={s.kicker}>{pickLang(lang, { ru: "ТАЙМЛАЙН ГОЛОСА", en: "VOICE TIMELINE", kk: "ДАУЫС ТАЙМЛАЙНЫ" })}</Text>
              {report.clips.map((_, ci) => (
                <ClipTimeline key={ci} report={report} clip={ci} selected={selected} onSelect={select} lang={lang} />
              ))}
              <View style={s.legend}>
                {ORDER.map((k) => {
                  const n = report.events.filter((e) => e.kind === k).length;
                  if (!n) return null;
                  return (
                    <View key={k} style={s.legendItem}>
                      <View style={[s.legendDot, { backgroundColor: KIND[k].color }]} />
                      <Text style={s.legendText}>{`${pickLang(lang, KIND[k])} · ${n}`}</Text>
                    </View>
                  );
                })}
              </View>
            </Animated.View>

            {/* moments */}
            <View onLayout={(e) => { listY.current = e.nativeEvent.layout.y; }}>
              {report.events.length ? (
                <Animated.View entering={FadeInDown.delay(320).duration(450)} style={[s.card, { marginTop: rs(12), paddingVertical: rs(6) }]}>
                  {report.events.map((e: OscarEvent, i) => (
                    <Pressable
                      key={i}
                      onLayout={(ev) => { rowY.current[i] = ev.nativeEvent.layout.y; }}
                      onPress={() => setSelected(i)}
                      style={[s.row, selected === i && { backgroundColor: "rgba(255,255,255,0.05)" }, i > 0 && s.rowLine]}
                    >
                      <View style={[s.timeChip, { borderColor: KIND[e.kind].color }]}>
                        <Text style={[s.timeText, { color: KIND[e.kind].color }]}>
                          {report.clips.length > 1 ? `${e.clip + 1} · ` : ""}{fmtT(e.t)}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.rowTitle}>{pickLang(lang, KIND[e.kind])}{e.kind === "filler" && e.word ? ` «${e.word}»` : ""}</Text>
                        {e.kind !== "filler" && e.word ? <Text style={s.rowSub} numberOfLines={1}>{`«…${e.word}…»`}</Text> : null}
                      </View>
                      <View style={{ flexDirection: "row", gap: 2 }}>
                        {[1, 2, 3].map((d) => (
                          <View key={d} style={{ width: rs(4), height: rs(4 + d * 3), borderRadius: 2, alignSelf: "flex-end", backgroundColor: d <= e.severity ? KIND[e.kind].color : "rgba(255,255,255,0.12)" }} />
                        ))}
                      </View>
                    </Pressable>
                  ))}
                </Animated.View>
              ) : (
                <Animated.View entering={FadeInDown.delay(320).duration(450)} style={[s.card, { marginTop: rs(12), flexDirection: "row", alignItems: "center", gap: rs(10) }]}>
                  <Ionicons name="checkmark-circle" size={rs(22)} color="#3EE08F" />
                  <Text style={[s.body, { flex: 1 }]}>
                    {pickLang(lang, { ru: "Голос звучал ровно — ни одного срыва или провала.", en: "Your voice was steady — no cracks or drops.", kk: "Дауыс біркелкі шықты — бірде-бір үзіліс жоқ." })}
                  </Text>
                </Animated.View>
              )}
            </View>

            {/* numbers */}
            <Animated.View entering={FadeInDown.delay(400).duration(450)} style={s.statsRow}>
              {[
                { v: report.stats.wpm ? String(report.stats.wpm) : "—", l: pickLang(lang, { ru: "слов/мин", en: "words/min", kk: "сөз/мин" }) },
                { v: String(report.stats.fillers), l: pickLang(lang, { ru: "паразиты", en: "fillers", kk: "арам сөз" }) },
                { v: report.stats.pitchRangeSt ? `${Math.round(report.stats.pitchRangeSt)}` : "—", l: pickLang(lang, { ru: "диапазон, пт", en: "range, st", kk: "диапазон" }) },
                { v: `${report.stats.steadiness}%`, l: pickLang(lang, { ru: "ровность", en: "steadiness", kk: "біркелкілік" }) },
              ].map((x, i) => (
                <View key={i} style={s.stat}>
                  <Text style={s.statV}>{x.v}</Text>
                  <Text style={s.statL}>{x.l}</Text>
                </View>
              ))}
            </Animated.View>

            {report.stats.fillerWords.length ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: rs(6), marginTop: rs(12) }}>
                {report.stats.fillerWords.map((f) => (
                  <View key={f.word} style={s.fillerChip}>
                    <Text style={s.fillerText}>{`«${f.word}» ×${f.count}`}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {/* Oscar's tips */}
            {report.strengths.length || report.tips.length ? (
              <Animated.View entering={FadeInDown.delay(480).duration(450)} style={[s.card, { marginTop: rs(18) }]}>
                <Text style={s.kicker}>{pickLang(lang, { ru: "СОВЕТЫ OSCAR", en: "OSCAR'S TIPS", kk: "OSCAR КЕҢЕСТЕРІ" })}</Text>
                {report.strengths.map((t, i) => (
                  <View key={`s${i}`} style={s.tipRow}>
                    <Ionicons name="star" size={rs(14)} color={GOLD} style={{ marginTop: rs(2) }} />
                    <Text style={[s.body, { flex: 1 }]}>{t}</Text>
                  </View>
                ))}
                {report.tips.map((t, i) => (
                  <View key={`t${i}`} style={s.tipRow}>
                    <Ionicons name="bulb" size={rs(14)} color="#7FD6FF" style={{ marginTop: rs(2) }} />
                    <Text style={[s.body, { flex: 1 }]}>{t}</Text>
                  </View>
                ))}
              </Animated.View>
            ) : null}

            {/* drills */}
            {report.drills.length ? (
              <Animated.View entering={FadeInDown.delay(560).duration(450)} style={{ marginTop: rs(18) }}>
                <Text style={[s.kicker, { marginLeft: rs(4) }]}>{pickLang(lang, { ru: "ЗАДАНИЯ ОТ OSCAR", en: "DRILLS FROM OSCAR", kk: "OSCAR ТАПСЫРМАЛАРЫ" })}</Text>
                {report.drills.map((d, i) => (
                  <View key={i} style={[s.drill, { marginTop: rs(10) }]}>
                    <View style={[s.drillIcon, { backgroundColor: d.type === "tongue" ? "#C77DFF" : d.type === "voice" ? "#FFB547" : "#6C8CFF" }]}>
                      <Ionicons name={d.type === "tongue" ? "chatbubbles" : d.type === "voice" ? "mic" : "leaf"} size={rs(16)} color={BG} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.rowTitle}>{d.title}</Text>
                      <Text style={[s.body, { marginTop: rs(4), fontFamily: d.type === "tongue" ? "Geologica_700Bold" : "Geologica_500Medium" }]}>{d.text}</Text>
                      {d.why ? <Text style={[s.rowSub, { marginTop: rs(6) }]}>{d.why}</Text> : null}
                    </View>
                  </View>
                ))}
              </Animated.View>
            ) : null}
          </ScrollView>

          <View style={[s.footer, { paddingBottom: bottomPad + rs(14) }]} pointerEvents="box-none">
            <LinearGradient colors={["rgba(14,14,16,0)", BG]} style={StyleSheet.absoluteFill} pointerEvents="none" />
            <Pressable onPress={onContinue} style={({ pressed }) => [s.cta, { transform: [{ translateY: pressed ? 2 : 0 }] }]}>
              <Text style={s.ctaText}>{cta}</Text>
              <NextChevron size={rs(14)} color={BG} />
            </Pressable>
          </View>
        </>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", width: rs(200), height: rs(200), borderRadius: rs(100), backgroundColor: "rgba(255,207,52,0.18)" },
  badge: {
    marginTop: rs(10), flexDirection: "row", alignItems: "center", gap: rs(4),
    backgroundColor: GOLD, borderRadius: rs(10), paddingHorizontal: rs(8), paddingVertical: rs(3),
  },
  badgeText: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(11), color: BG, letterSpacing: 0.3 },
  h1: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(22), color: INK, letterSpacing: -0.3 },
  h2: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(19), color: INK },
  body: { fontFamily: "Geologica_500Medium", fontSize: rs(14), lineHeight: rs(20), color: INK },
  score: { fontFamily: "Geologica_900Black", fontSize: rs(40), color: GOLD, letterSpacing: -1, lineHeight: rs(44) },
  scoreLabel: { fontFamily: "Geologica_600SemiBold", fontSize: rs(11), color: MUTED, marginTop: -rs(2) },
  card: { backgroundColor: CARD, borderRadius: rs(20), padding: rs(16) },
  kicker: { fontFamily: "Geologica_700Bold", fontSize: rs(11), letterSpacing: 1.1, color: MUTED },
  clipLabel: { fontFamily: "Geologica_600SemiBold", fontSize: rs(12), color: MUTED, marginBottom: rs(2) },
  mark: { width: rs(16), height: rs(16), borderRadius: rs(8), alignItems: "center", justifyContent: "center" },
  axis: { fontFamily: "Geologica_600SemiBold", fontSize: rs(10), color: MUTED, marginTop: rs(4) },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: rs(10), marginTop: rs(14) },
  legendItem: { flexDirection: "row", alignItems: "center", gap: rs(5) },
  legendDot: { width: rs(8), height: rs(8), borderRadius: rs(4) },
  legendText: { fontFamily: "Geologica_600SemiBold", fontSize: rs(11), color: MUTED },
  row: { flexDirection: "row", alignItems: "center", gap: rs(12), paddingVertical: rs(10), paddingHorizontal: rs(6), borderRadius: rs(12) },
  rowLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(255,255,255,0.08)" },
  timeChip: { borderWidth: 1.5, borderRadius: rs(9), paddingHorizontal: rs(7), paddingVertical: rs(3), minWidth: rs(48), alignItems: "center" },
  timeText: { fontFamily: "Geologica_700Bold", fontSize: rs(12), fontVariant: ["tabular-nums"] },
  rowTitle: { fontFamily: "Geologica_700Bold", fontSize: rs(14), color: INK },
  rowSub: { fontFamily: "Geologica_500Medium", fontSize: rs(12), color: MUTED, marginTop: rs(2) },
  statsRow: { flexDirection: "row", gap: rs(8), marginTop: rs(12) },
  stat: { flex: 1, backgroundColor: CARD, borderRadius: rs(16), paddingVertical: rs(12), alignItems: "center" },
  statV: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(19), color: INK },
  statL: { fontFamily: "Geologica_600SemiBold", fontSize: rs(10), color: MUTED, marginTop: rs(2), textAlign: "center" },
  fillerChip: { backgroundColor: "rgba(199,125,255,0.16)", borderRadius: rs(12), paddingHorizontal: rs(10), paddingVertical: rs(5) },
  fillerText: { fontFamily: "Geologica_700Bold", fontSize: rs(12), color: "#D9A8FF" },
  tipRow: { flexDirection: "row", gap: rs(10), marginTop: rs(12) },
  drill: { flexDirection: "row", gap: rs(12), backgroundColor: CARD, borderRadius: rs(20), padding: rs(16) },
  drillIcon: { width: rs(34), height: rs(34), borderRadius: rs(17), alignItems: "center", justifyContent: "center" },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: rs(30), paddingHorizontal: rs(18) },
  cta: {
    height: rs(54), borderRadius: rs(27), backgroundColor: GOLD,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: rs(6),
  },
  ctaText: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(16), color: BG },
});
