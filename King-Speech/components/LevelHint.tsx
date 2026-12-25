// The one «how to play» hint every mode shows the first time a player opens it:
// a bottom card over a dimmed screen — the mode's name, one plain sentence of
// what to do and «Понятно». It rises gently once the level screen is open. `LevelHint` is driven by the caller;
// `FirstTimeHint` remembers on its own which kinds were already shown.
import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, SlideInDown, SlideOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "@/lib/haptics";
import { useTheme } from "@/context/ThemeContext";
import { useLang, pickLang, type Lang } from "@/context/LangContext";
import { rs } from "@/lib/responsive";

export type HintKind = "warmup" | "interview" | "tonguetwister" | "reading" | "vocabulary" | "showtime";

type L = { ru: string; en: string; kk: string };
const HINTS: Record<HintKind, { title: L; text: L }> = {
  warmup: {
    title: { ru: "Разминка", en: "Warm-up", kk: "Жаттығу" },
    text: {
      ru: "Повторяйте упражнения за подсказками на экране и делайте их вслух — так голос разогреется перед выступлением.",
      en: "Follow the cues on the screen and do each exercise out loud — it warms your voice up before you speak.",
      kk: "Экрандағы нұсқаулар бойынша жаттығуларды дауыстап орындаңыз — дауыс сөйлеуге дайындалады.",
    },
  },
  interview: {
    title: { ru: "Интервью", en: "Interview", kk: "Сұхбат" },
    text: {
      ru: "Прочитайте вопрос, нажмите запись и ответьте своими словами — как на настоящем интервью.",
      en: "Read the question, tap record and answer in your own words — just like a real interview.",
      kk: "Сұрақты оқып, жазуды басыңыз да, өз сөзіңізбен жауап беріңіз — нағыз сұхбаттағыдай.",
    },
  },
  tonguetwister: {
    title: { ru: "Скороговорки", en: "Tongue twisters", kk: "Жаңылтпаштар" },
    text: {
      ru: "Читайте вслух скороговорки в удобном для вас темпе.",
      en: "Read the tongue twisters out loud at a pace that feels right for you.",
      kk: "Жаңылтпаштарды өзіңізге ыңғайлы қарқынмен дауыстап оқыңыз.",
    },
  },
  reading: {
    title: { ru: "Чтение", en: "Reading", kk: "Оқу" },
    text: {
      ru: "Нажмите запись и читайте текст вслух спокойно, с паузами. Оскар оценит подачу и точность.",
      en: "Tap record and read the text out loud, calmly, with pauses. Oscar will score your delivery and accuracy.",
      kk: "Жазуды басып, мәтінді асықпай, кідірістермен дауыстап оқыңыз. Оскар жеткізу мен дәлдікті бағалайды.",
    },
  },
  vocabulary: {
    title: { ru: "Словарный запас", en: "Vocabulary", kk: "Сөздік қор" },
    text: {
      ru: "Остановите барабан, чтобы получить слово, и называйте вслух как можно больше синонимов.",
      en: "Stop the drum to get a word, then say as many synonyms out loud as you can.",
      kk: "Сөз алу үшін барабанды тоқтатып, мүмкіндігінше көп синонимді дауыстап айтыңыз.",
    },
  },
  showtime: {
    title: { ru: "Show Time", en: "Show Time", kk: "Show Time" },
    text: {
      ru: "Произнесите речь вслух перед залом. Жёлтая стрелка листает текст, а зал реагирует на вашу подачу.",
      en: "Give the speech out loud to the hall. The yellow arrow scrolls the text, and the hall reacts to your delivery.",
      kk: "Зал алдында сөзді дауыстап айтыңыз. Сары жебе мәтінді айналдырады, ал зал сіздің жеткізуіңізге жауап береді.",
    },
  },
};

/** wait for the level screen to finish opening before the hint comes up */
const OPEN_DELAY_MS = 700;
const RISE = Easing.out(Easing.cubic);

export function LevelHint({ kind, visible, onDone, lang: langProp }: { kind: HintKind; visible: boolean; onDone: () => void; lang?: Lang }) {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const { lang: ctxLang } = useLang();
  const lang = langProp ?? ctxLang;
  const insets = useSafeAreaInsets();
  const h = HINTS[kind];
  const ink = (a: number) => (isDark ? `rgba(240,238,233,${a})` : `rgba(38,38,40,${a})`);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!visible) {
      setReady(false);
      return;
    }
    const t = setTimeout(() => setReady(true), OPEN_DELAY_MS);
    return () => clearTimeout(t);
  }, [visible]);
  const close = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onDone();
  };
  const shown = visible && ready;
  return (
    <Modal visible={shown} transparent animationType="none" statusBarTranslucent onRequestClose={close}>
      {shown ? (
        <View style={styles.root}>
          <Animated.View entering={FadeIn.duration(350)} exiting={FadeOut.duration(220)} style={[StyleSheet.absoluteFill, styles.dim]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={pickLang(lang, { ru: "Закрыть", en: "Close", kk: "Жабу" })} />
          </Animated.View>
          <Animated.View
            entering={SlideInDown.duration(480).easing(RISE)}
            exiting={SlideOutDown.duration(240)}
            style={[styles.card, { backgroundColor: theme.bg, paddingBottom: insets.bottom + rs(16) }]}
          >
            <View style={[styles.grabber, { backgroundColor: ink(0.15) }]} />
            <Text style={[styles.title, { color: theme.text }]}>{pickLang(lang, h.title)}</Text>
            <Text style={[styles.text, { color: ink(0.75) }]}>{pickLang(lang, h.text)}</Text>
            <Pressable
              onPress={close}
              style={({ pressed }) => [styles.btn, { backgroundColor: theme.accent, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
              accessibilityRole="button"
            >
              <Text style={[styles.btnText, { color: theme.accentText }]}>{pickLang(lang, { ru: "Понятно", en: "Got it", kk: "Түсінікті" })}</Text>
            </Pressable>
          </Animated.View>
        </View>
      ) : null}
    </Modal>
  );
}

const SEEN_KEY = "@kingspeech_level_hints_seen_v1";
let seen: Set<string> | null = null;
async function loadSeen(): Promise<Set<string>> {
  if (seen) return seen;
  try {
    const raw = await AsyncStorage.getItem(SEEN_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    seen = new Set(Array.isArray(arr) ? arr : []);
  } catch {
    seen = new Set();
  }
  return seen;
}

/** Shows the hint for `kind` once per install, then never again. */
export function FirstTimeHint({ kind, active = true }: { kind: HintKind; active?: boolean }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let alive = true;
    loadSeen().then((s) => {
      if (alive && !s.has(kind)) setShow(true);
    });
    return () => {
      alive = false;
    };
  }, [kind]);
  const done = () => {
    setShow(false);
    loadSeen().then((s) => {
      s.add(kind);
      AsyncStorage.setItem(SEEN_KEY, JSON.stringify([...s])).catch(() => {});
    });
  };
  return <LevelHint kind={kind} visible={show && active} onDone={done} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  dim: { backgroundColor: "rgba(0,0,0,0.5)" },
  card: { borderTopLeftRadius: rs(28), borderTopRightRadius: rs(28), paddingHorizontal: rs(24), paddingTop: rs(10) },
  grabber: { alignSelf: "center", width: rs(40), height: rs(4), borderRadius: rs(2), marginBottom: rs(20) },
  title: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(26), lineHeight: rs(32), letterSpacing: -0.4 },
  text: { fontFamily: "Geologica_500Medium", fontSize: rs(17), lineHeight: rs(25), marginTop: rs(10), marginBottom: rs(28) },
  btn: { height: rs(56), borderRadius: rs(28), alignItems: "center", justifyContent: "center" },
  btnText: { fontFamily: "Geologica_700Bold", fontSize: rs(17) },
});
