// The one «how to play» hint every mode shows the first time a player opens it:
// a bottom card over a dimmed screen — title, one line of what it is, three
// short numbered steps and «Понятно». `LevelHint` is driven by the caller;
// `FirstTimeHint` remembers on its own which kinds were already shown.
import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "@/lib/haptics";
import { useTheme } from "@/context/ThemeContext";
import { useLang, pickLang, type Lang } from "@/context/LangContext";
import { rs } from "@/lib/responsive";

export type HintKind =
  | "warmup"
  | "interview"
  | "tonguetwister"
  | "reading"
  | "reading-breath"
  | "reading-slow"
  | "vocabulary"
  | "showtime";

type L = { ru: string; en: string; kk: string };
const HINTS: Record<HintKind, { title: L; sub: L; steps: L[] }> = {
  warmup: {
    title: { ru: "Разминка", en: "Warm-up", kk: "Жаттығу" },
    sub: { ru: "Готовим голос перед выступлением", en: "Getting your voice ready", kk: "Дауысты сөйлеуге дайындаймыз" },
    steps: [
      { ru: "Смотри на подсказку на экране", en: "Follow the cue on the screen", kk: "Экрандағы нұсқауды қара" },
      { ru: "Делай упражнение вслух", en: "Do the exercise out loud", kk: "Жаттығуды дауыстап жаса" },
      { ru: "Пройди все — и голос готов", en: "Finish them all — your voice is ready", kk: "Барлығын өт — дауыс дайын" },
    ],
  },
  interview: {
    title: { ru: "Интервью", en: "Interview", kk: "Сұхбат" },
    sub: { ru: "Отвечай на вопросы вслух", en: "Answer the questions out loud", kk: "Сұрақтарға дауыстап жауап бер" },
    steps: [
      { ru: "Прочитай вопрос и нажми запись", en: "Read the question and tap record", kk: "Сұрақты оқып, жазуды бас" },
      { ru: "Ответь своими словами", en: "Answer in your own words", kk: "Өз сөзіңмен жауап бер" },
      { ru: "Нажми «Далее» — Оскар оценит", en: "Tap «Next» — Oscar will score it", kk: "«Әрі қарай» бас — Оскар бағалайды" },
    ],
  },
  tonguetwister: {
    title: { ru: "Скороговорки", en: "Tongue twisters", kk: "Жаңылтпаштар" },
    sub: { ru: "Тренируем чёткость речи", en: "Training clear speech", kk: "Сөздің анықтығын жаттықтырамыз" },
    steps: [
      { ru: "Прочитай скороговорку про себя", en: "Read the twister to yourself", kk: "Жаңылтпашты іштей оқы" },
      { ru: "Нажми запись и скажи её вслух", en: "Tap record and say it out loud", kk: "Жазуды басып, дауыстап айт" },
      { ru: "Сначала чётко, потом быстрее", en: "Clear first, then faster", kk: "Алдымен анық, сосын жылдам" },
    ],
  },
  reading: {
    title: { ru: "Чтение", en: "Reading", kk: "Оқу" },
    sub: { ru: "Читаем текст вслух", en: "Reading a text out loud", kk: "Мәтінді дауыстап оқимыз" },
    steps: [
      { ru: "Нажми запись и читай вслух", en: "Tap record and read out loud", kk: "Жазуды басып, дауыстап оқы" },
      { ru: "Не спеши, делай паузы на точках", en: "Don't rush, pause at full stops", kk: "Асықпа, нүктеде кідір" },
      { ru: "Оскар оценит подачу и точность", en: "Oscar scores delivery and accuracy", kk: "Оскар жеткізу мен дәлдікті бағалайды" },
    ],
  },
  "reading-breath": {
    title: { ru: "Речевое дыхание", en: "Speech breathing", kk: "Сөйлеу тынысы" },
    sub: { ru: "Перед чтением — дыхание", en: "Breathing before the reading", kk: "Оқу алдында — тыныс" },
    steps: [
      { ru: "Сделай спокойный вдох", en: "Take a calm breath in", kk: "Баяу дем ал" },
      { ru: "Прочитай фразу на одном выдохе", en: "Read the phrase on one breath out", kk: "Фразаны бір демде оқы" },
      { ru: "Нажми «Следующий вдох»", en: "Tap «Next breath»", kk: "«Келесі дем» бас" },
    ],
  },
  "reading-slow": {
    title: { ru: "Медленное чтение", en: "Slow reading", kk: "Баяу оқу" },
    sub: { ru: "Отучаемся спешить", en: "Breaking the habit of rushing", kk: "Асығуды қоямыз" },
    steps: [
      { ru: "Слова загораются по одному", en: "Words light up one by one", kk: "Сөздер бір-бірден жанады" },
      { ru: "Читай вслух только горящее слово", en: "Read only the lit word out loud", kk: "Тек жанған сөзді оқы" },
      { ru: "В паузе молчи", en: "Stay silent in the pause", kk: "Кідірісте үндеме" },
    ],
  },
  vocabulary: {
    title: { ru: "Словарный запас", en: "Vocabulary", kk: "Сөздік қор" },
    sub: { ru: "Синонимы на скорость", en: "Synonyms against the clock", kk: "Жылдамдыққа синонимдер" },
    steps: [
      { ru: "Нажми «Стоп» — получишь слово", en: "Tap «Stop» — you'll get a word", kk: "«Стоп» бас — сөз аласың" },
      { ru: "Нажми «Старт» и говори синонимы", en: "Tap «Start» and say synonyms", kk: "«Старт» басып, синонимдер айт" },
      { ru: "За каждый синоним +3 очка", en: "+3 points for each synonym", kk: "Әр синоним үшін +3 ұпай" },
    ],
  },
  showtime: {
    title: { ru: "Show Time", en: "Show Time", kk: "Show Time" },
    sub: { ru: "Выступление перед залом", en: "A speech in front of a hall", kk: "Зал алдында сөйлеу" },
    steps: [
      { ru: "Говори речь вслух, глядя в зал", en: "Give the speech out loud to the hall", kk: "Залға қарап, дауыстап сөйле" },
      { ru: "Жёлтая стрелка листает текст", en: "The yellow arrow scrolls the text", kk: "Сары жебе мәтінді айналдырады" },
      { ru: "Зал реагирует на твою подачу", en: "The hall reacts to your delivery", kk: "Зал сенің жеткізуіңе жауап береді" },
    ],
  },
};

export function LevelHint({ kind, visible, onDone, lang: langProp }: { kind: HintKind; visible: boolean; onDone: () => void; lang?: Lang }) {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const { lang: ctxLang } = useLang();
  const lang = langProp ?? ctxLang;
  const insets = useSafeAreaInsets();
  const h = HINTS[kind];
  const ink = (a: number) => (isDark ? `rgba(240,238,233,${a})` : `rgba(38,38,40,${a})`);
  const close = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onDone();
  };
  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={close}>
      {visible ? (
        <View style={styles.root}>
          <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(180)} style={[StyleSheet.absoluteFill, styles.dim]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={pickLang(lang, { ru: "Закрыть", en: "Close", kk: "Жабу" })} />
          </Animated.View>
          <Animated.View
            entering={SlideInDown.springify().damping(18).stiffness(160)}
            exiting={SlideOutDown.duration(200)}
            style={[styles.card, { backgroundColor: theme.bg, paddingBottom: insets.bottom + rs(16) }]}
          >
            <View style={[styles.grabber, { backgroundColor: ink(0.15) }]} />
            <Text style={[styles.kicker, { color: theme.accentInk }]}>{pickLang(lang, { ru: "ПОДСКАЗКА", en: "HOW IT WORKS", kk: "КЕҢЕС" })}</Text>
            <Text style={[styles.title, { color: theme.text }]}>{pickLang(lang, h.title)}</Text>
            <Text style={[styles.sub, { color: ink(0.55) }]}>{pickLang(lang, h.sub)}</Text>
            <View style={styles.steps}>
              {h.steps.map((s, i) => (
                <View key={i} style={styles.stepRow}>
                  <View style={[styles.num, { backgroundColor: "rgba(255,216,87,0.18)" }]}>
                    <Text style={[styles.numText, { color: theme.accentInk }]}>{i + 1}</Text>
                  </View>
                  <Text style={[styles.stepText, { color: theme.text }]}>{pickLang(lang, s)}</Text>
                </View>
              ))}
            </View>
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
  dim: { backgroundColor: "rgba(0,0,0,0.55)" },
  card: { borderTopLeftRadius: rs(28), borderTopRightRadius: rs(28), paddingHorizontal: rs(24), paddingTop: rs(10) },
  grabber: { alignSelf: "center", width: rs(40), height: rs(4), borderRadius: rs(2), marginBottom: rs(18) },
  kicker: { fontFamily: "Geologica_700Bold", fontSize: rs(12), letterSpacing: 1 },
  title: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(28), lineHeight: rs(34), letterSpacing: -0.5, marginTop: rs(6) },
  sub: { fontFamily: "Geologica_500Medium", fontSize: rs(15), marginTop: rs(4) },
  steps: { gap: rs(14), marginTop: rs(22), marginBottom: rs(26) },
  stepRow: { flexDirection: "row", alignItems: "center", gap: rs(14) },
  num: { width: rs(32), height: rs(32), borderRadius: rs(16), alignItems: "center", justifyContent: "center" },
  numText: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(15) },
  stepText: { flex: 1, fontFamily: "Geologica_500Medium", fontSize: rs(16), lineHeight: rs(22) },
  btn: { height: rs(56), borderRadius: rs(28), alignItems: "center", justifyContent: "center" },
  btnText: { fontFamily: "Geologica_700Bold", fontSize: rs(17) },
});
