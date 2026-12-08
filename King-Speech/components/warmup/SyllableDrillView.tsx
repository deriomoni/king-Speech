import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "@/lib/haptics";
import NextChevron from "@/components/NextChevron";
import { useTheme } from "@/context/ThemeContext";
import { useLang, pickLang } from "@/context/LangContext";
import { warmupFonts } from "@/components/warmup/warmupTheme";
import { startBeat, type BeatHandle } from "@/lib/beat";
import SyllableBeatGrid from "@/components/warmup/SyllableBeatGrid";
import { BOOST_RATE, type SyllableTask } from "@/constants/voiceDrills";
import { rs } from "@/lib/responsive";

/**
 * Warm-up syllables on the beat: the rows of the current set are on screen,
 * the syllable to say lights up in time with a 90 BPM background beat. Sets
 * play back to back and loop until the task's time is up.
 */
interface Props {
  task: SyllableTask;
  topPad: number;
  onComplete: () => void;
  onBack: () => void;
}

export default function SyllableDrillView({ task, topPad, onComplete, onBack }: Props) {
  const { theme } = useTheme();
  const { lang } = useLang();
  const [running, setRunning] = useState(false);
  // The task's clock starts after the 3-2-1 countdown.
  const [ticking, setTicking] = useState(false);
  const [setIdx, setSetIdx] = useState(0);
  // «Готово» appears once two sets have been played through.
  const [passes, setPasses] = useState(0);
  const [left, setLeft] = useState(task.seconds);
  // «Ускорить» / «Медленнее» toggle under the grid.
  const [fast, setFast] = useState(false);
  const beatRef = useRef<BeatHandle | null>(null);
  const doneRef = useRef(onComplete);
  doneRef.current = onComplete;

  const set = task.sets[setIdx];

  const finish = () => {
    beatRef.current?.stop();
    beatRef.current = null;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    doneRef.current();
  };

  const start = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    startBeat().then((h) => {
      beatRef.current = h;
    });
    setRunning(true);
  };

  useEffect(() => () => beatRef.current?.stop(), []);

  // Countdown of the whole task.
  useEffect(() => {
    if (!ticking) return;
    if (left <= 0) {
      finish();
      return;
    }
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticking, left]);

  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");

  return (
    <View style={[st.root, { backgroundColor: theme.bg, paddingTop: topPad + rs(8) }]}>
      <View style={st.header}>
        <Pressable onPress={() => { beatRef.current?.stop(); onBack(); }} hitSlop={12} style={st.iconBtn}>
          <Ionicons name="chevron-back" size={rs(24)} color={theme.textSecondary} />
        </Pressable>
        <Text style={[st.timer, { color: ticking ? theme.text : theme.textMuted }]}>
          {mm}:{ss}
        </Text>
        <View style={st.iconBtn} />
      </View>

      <View style={st.center}>
        <Animated.View key={set.key} entering={FadeIn.duration(320)} style={st.titleBox}>
          <Text style={[st.kicker, { color: theme.accentInk }]}>{pickLang(lang, { ru: "ДИКЦИЯ ПОД БИТ", en: "DICTION ON THE BEAT", kk: "ЫРҒАҚПЕН ДИКЦИЯ" })}</Text>
          <Text style={[st.title, { color: theme.text }]}>{pickLang(lang, set.title)}</Text>
          <Text style={[st.hint, { color: theme.textSecondary }]}>{pickLang(lang, set.hint)}</Text>
        </Animated.View>

        <SyllableBeatGrid sets={task.sets} running={running} lang={lang} onSetChange={(i) => { setSetIdx(i); setPasses((p) => p + 1); }}
          onGo={() => setTicking(true)}
          speedUp={task.speedUp}
          boost={fast ? BOOST_RATE : 1}
          onRate={(r) => beatRef.current?.setRate(r)}
        />
      </View>

      <View style={st.footer}>
        {!running ? (
          <Animated.View entering={FadeInDown.delay(150)}>
            <Pressable onPress={start} style={({ pressed }) => [st.cta, { backgroundColor: theme.accent, borderColor: theme.ctaStroke, opacity: pressed ? 0.9 : 1 }]}>
              <Ionicons name="play" size={rs(13)} color={theme.accentText} />
              <Text style={[st.ctaText, { color: theme.accentText }]}>{pickLang(lang, { ru: "Включить бит", en: "Start the beat", kk: "Ырғақты қосу" })}</Text>
            </Pressable>
          </Animated.View>
        ) : null}
        {running && ticking ? (
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setFast((f) => !f);
            }}
            hitSlop={8}
            style={({ pressed }) => [st.speedBtn, { borderColor: fast ? theme.accent : theme.text + "33", opacity: pressed ? 0.7 : 1 }]}
          >
            <Ionicons name={fast ? "play-back" : "play-forward"} size={rs(14)} color={fast ? theme.accentInk : theme.text} />
            <Text style={[st.speedText, { color: fast ? theme.accentInk : theme.text }]}>
              {fast
                ? pickLang(lang, { ru: "Медленнее", en: "Slower", kk: "Баяуырақ" })
                : pickLang(lang, { ru: "Ускорить", en: "Speed up", kk: "Жылдамдату" })}
            </Text>
          </Pressable>
        ) : null}
        {running && passes >= 2 ? (
          <Animated.View entering={FadeInDown.duration(300)}>
            <Pressable onPress={finish} style={({ pressed }) => [st.cta, { backgroundColor: theme.accent, borderColor: theme.ctaStroke, opacity: pressed ? 0.9 : 1 }]}>
              <Text style={[st.ctaText, { color: theme.accentText }]}>{pickLang(lang, { ru: "Готово", en: "Done", kk: "Дайын" })}</Text>
              <NextChevron color={theme.accentText} size={rs(14)} />
            </Pressable>
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 20 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  timer: { fontFamily: warmupFonts.title, fontSize: 17, fontVariant: ["tabular-nums"] },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  titleBox: { alignItems: "center", marginBottom: 28, paddingHorizontal: 8 },
  kicker: { fontFamily: warmupFonts.title, fontSize: 12.5, letterSpacing: 1 },
  title: { fontFamily: warmupFonts.title, fontSize: 28, lineHeight: 34, marginTop: 4, textAlign: "center" },
  hint: { fontFamily: warmupFonts.body, fontSize: 15, lineHeight: 21, marginTop: 8, textAlign: "center", maxWidth: 320 },
  footer: { paddingBottom: 24, alignItems: "center", gap: 6 },
  cta: { flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 34, height: 56, borderRadius: 32, borderWidth: 2 },
  ctaText: { fontSize: 17, fontFamily: warmupFonts.title },
  speedBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 22, height: 44, borderRadius: 24, borderWidth: 1.5, marginBottom: 8 },
  speedText: { fontFamily: warmupFonts.title, fontSize: 15 },
  skip: { padding: 10 },
  skipText: { fontFamily: warmupFonts.body, fontSize: 14 },
});
