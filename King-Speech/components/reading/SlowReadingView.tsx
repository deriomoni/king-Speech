import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withTiming, Easing } from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "@/lib/haptics";
import { useLang, pickLang } from "@/context/LangContext";
import { useTheme } from "@/context/ThemeContext";
import { reading as R } from "@/theme/tokens";
import ReadingText, { tokenizeReading } from "@/components/ReadingText";
import { readingInk, readingTint } from "@/components/reading/readingTheme";
import { rs } from "@/lib/responsive";
import { SpecialTaskIntro, RuleFlash } from "@/components/reading/SpecialTask";
import { BODY_LINE, BODY_SIZE, heroSizeFor } from "@/components/ReadingLevelView";

type LaidLine = { text: string; y: number };

/**
 * «Медленное чтение» (Reading level, every other module): the same text, but
 * the game lights ONE word at a time, and after each word waits as long as the
 * word took — long word, long pause; short word, short pause. The player reads
 * only the lit word and stays silent in the pause, which breaks the habit of
 * rushing. No recording and no analysis in this mode.
 */

const VOWELS = /[аеёиоуыэюяәіөұүaeiouy]/gi;
const MS_PER_SYLLABLE = 260;
const MIN_WORD_MS = 360;

/** Rough spoken length of a word: syllables (vowels) × ~260 ms. */
export function wordMs(word: string): number {
  const syl = (word.match(VOWELS) ?? []).length || 1;
  return Math.max(MIN_WORD_MS, syl * MS_PER_SYLLABLE);
}

interface Props {
  fullText: string;
  moduleColor: string;
  bgColor: string;
  topPad: number;
  bottomPad: number;
  workTitle?: string;
  author?: string;
  onComplete: () => void;
}

type Phase = "idle" | "reading" | "paused" | "done";

export default function SlowReadingView({ fullText, moduleColor, bgColor, topPad, bottomPad, workTitle, author, onComplete }: Props) {
  const { lang } = useLang();
  const { theme, themeMode } = useTheme();
  const dark = themeMode === "dark";
  const tint = readingTint(moduleColor, dark);
  const { tokens, wordCount } = useMemo(() => tokenizeReading(fullText), [fullText]);
  const words = useMemo(() => tokens.filter((t) => t.isWord).map((t) => t.text), [tokens]);
  // Character offset where each word starts — maps a word to a laid-out line for autoscroll.
  const wordCharStart = useMemo(() => {
    const out: number[] = [];
    let pos = 0;
    for (const t of tokens) {
      if (t.isWord) out[t.wordIndex] = pos;
      pos += t.text.length;
    }
    return out;
  }, [tokens]);

  const [phase, setPhase] = useState<Phase>("idle");
  const [word, setWord] = useState(-1);
  const [lit, setLit] = useState(true);
  // «Начать» first flashes the rule, then the words start.
  const [showRule, setShowRule] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Word → pause → next word, each pause as long as its word.
  useEffect(() => {
    if (phase !== "reading" || word < 0) return;
    const ms = wordMs(words[word] ?? "");
    timer.current = setTimeout(() => {
      if (lit) {
        setLit(false);
      } else if (word >= wordCount - 1) {
        setPhase("done");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else {
        setWord(word + 1);
        setLit(true);
      }
    }, ms);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [phase, word, lit, words, wordCount]);

  // Autoscroll: keep the lit word around 40% of the viewport.

  const scrollRef = useRef<any>(null);
  const linesRef = useRef<LaidLine[]>([]);
  const canvasTop = useRef(0);
  const viewportH = useRef(600);
  const lastLine = useRef(-1);
  useEffect(() => {
    if (word < 0 || !linesRef.current.length) return;
    const start = wordCharStart[word] ?? 0;
    let acc = 0;
    let li = linesRef.current.length - 1;
    for (let i = 0; i < linesRef.current.length; i++) {
      acc += linesRef.current[i].text.length;
      if (start < acc) {
        li = i;
        break;
      }
    }
    if (li === lastLine.current) return;
    lastLine.current = li;
    const y = linesRef.current[li]?.y ?? 0;
    scrollRef.current?.scrollTo({ y: Math.max(0, canvasTop.current + y - viewportH.current * 0.4), animated: true });
  }, [word, wordCharStart]);

  const prog = useSharedValue(0);
  useEffect(() => {
    prog.value = withTiming(word < 0 ? 0 : (word + (lit ? 0.5 : 1)) / Math.max(1, wordCount), { duration: 300, easing: Easing.out(Easing.cubic) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word, lit, wordCount]);
  const progStyle = useAnimatedStyle(() => ({ width: `${prog.value * 100}%` }));

  const start = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setShowRule(true);
  };
  const begin = () => {
    setShowRule(false);
    setWord(0);
    setLit(true);
    setPhase("reading");
  };
  const togglePause = () => {
    Haptics.selectionAsync().catch(() => {});
    setPhase((p) => (p === "reading" ? "paused" : "reading"));
  };

  const colors = {
    read: readingInk(dark, 0.42),
    active: tint,
    unread: phase === "idle" ? readingInk(dark, 0.6) : readingInk(dark, 0.2),
  };

  const label = (ru: string, en: string, kk: string) => pickLang(lang, { ru, en, kk });
  // the special-task screen first, then the text preview with «Начать»
  const [introDone, setIntroDone] = useState(false);

  return (
    <View style={[st.root, { backgroundColor: bgColor }]}>
      <ScrollView
        ref={scrollRef}
        onLayout={(e) => (viewportH.current = e.nativeEvent.layout.height)}
        contentContainerStyle={{ paddingTop: topPad + rs(52), paddingBottom: bottomPad + rs(170), paddingHorizontal: rs(28) }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(420)} style={st.head}>
          {phase !== "idle" ? (
            <Text style={[st.kicker, { color: tint }]}>{label("МЕДЛЕННОЕ ЧТЕНИЕ", "SLOW READING", "БАЯУ ОҚУ")}</Text>
          ) : null}
          {workTitle ? (
            <Text
              style={[
                st.title,
                { color: theme.text, fontSize: rs(heroSizeFor(workTitle)), lineHeight: rs(Math.round(heroSizeFor(workTitle) * 1.025)), letterSpacing: -rs(heroSizeFor(workTitle)) * 0.02 },
              ]}
            >
              {workTitle}
            </Text>
          ) : null}
          {author ? <Text numberOfLines={1} style={[st.author, { color: readingInk(dark, 0.55) }]}>{author.toUpperCase()}</Text> : null}
        </Animated.View>


        <View onLayout={(e) => (canvasTop.current = e.nativeEvent.layout.y)} style={{ marginTop: rs(26) }}>
          <ReadingText
            tokens={tokens}
            activeLine={-1}
            activeWord={phase === "idle" ? undefined : word}
            activeWordLit={lit && phase !== "done"}
            colors={colors}
            fontFamily={R.type.bodyFont}
            activeFontFamily="Literata_600SemiBold"
            fontSize={rs(BODY_SIZE)}
            lineHeight={rs(BODY_LINE)}
            onTextLayout={(l) => (linesRef.current = l)}
          />
        </View>
      </ScrollView>

      {phase !== "idle" ? (
        <View pointerEvents="none" style={[st.track, { bottom: bottomPad + rs(104), backgroundColor: readingInk(dark, 0.12) }]}>
          <Animated.View style={[st.fill, { backgroundColor: tint }, progStyle]} />
        </View>
      ) : null}

      <View style={[st.footer, { bottom: bottomPad + rs(28) }]}>
        {phase === "idle" && showRule ? null : phase === "idle" ? (
          <Animated.View entering={FadeIn.delay(300)}>
            <Pressable onPress={start} style={({ pressed }) => [st.cta, { backgroundColor: theme.accent, borderColor: theme.ctaStroke, opacity: pressed ? 0.9 : 1 }]}>
              <Ionicons name="play" size={rs(14)} color={theme.accentText} />
              <Text style={[st.ctaText, { color: theme.accentText }]}>{label("Начать", "Start", "Бастау")}</Text>
            </Pressable>
          </Animated.View>
        ) : phase === "done" ? (
          <Animated.View entering={FadeIn}>
            <Pressable onPress={onComplete} style={({ pressed }) => [st.cta, { backgroundColor: theme.accent, borderColor: theme.ctaStroke, opacity: pressed ? 0.9 : 1 }]}>
              <Text style={[st.ctaText, { color: theme.accentText }]}>{label("Завершить", "Finish", "Аяқтау")}</Text>
            </Pressable>
          </Animated.View>
        ) : (
          <Pressable onPress={togglePause} hitSlop={10} style={({ pressed }) => [st.pauseBtn, { borderColor: readingInk(dark, 0.2), opacity: pressed ? 0.7 : 1 }]}>
            <Ionicons name={phase === "paused" ? "play" : "pause"} size={rs(16)} color={theme.text} />
            <Text style={[st.pauseText, { color: theme.text }]}>
              {phase === "paused" ? label("Продолжить", "Resume", "Жалғастыру") : label("Пауза", "Pause", "Кідірту")}
            </Text>
          </Pressable>
        )}
      </View>

      {!introDone ? (
        <SpecialTaskIntro
          lang={lang}
          tint={tint}
          bgColor={bgColor}
          topPad={topPad}
          bottomPad={bottomPad}
          name={label("Медленное чтение", "Slow reading", "Баяу оқу")}
          how={label(
                "Читай вслух только подсвеченное слово. После каждого слова — пауза такой же длины: молчи и держи темп. Так ты отучаешься тараторить и вдумываешься в каждое слово. Запись не ведётся.",
                "Read aloud only the lit word. After each word comes a pause just as long — stay silent and keep the pace. It breaks the habit of rushing and makes you weigh every word. Nothing is recorded.",
                "Тек жарқыраған сөзді дауыстап оқыңыз. Әр сөзден кейін дәл сондай ұзақ үзіліс болады — үндемей, қарқынды ұстаңыз. Осылай асығыс сөйлеуден арылып, әр сөзге ой жүгіртесіз. Жазба жүргізілмейді.",
              )}
          onDone={() => setIntroDone(true)}
        />
      ) : null}

      {showRule ? (
        <RuleFlash
          lang={lang}
          bgColor={bgColor}
          rule={label(
            "Читай только подсвеченное слово. В паузе — молчи.",
            "Read only the lit word. Stay silent in the pause.",
            "Тек жарқыраған сөзді оқыңыз. Үзілісте үндемеңіз.",
          )}
          onDone={begin}
        />
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1 },
  head: { gap: 6 },
  kicker: { fontFamily: "Geologica_700Bold", fontSize: 12.5, letterSpacing: 1.2 },
  // Same type as the regular Reading level (ReadingLevelView): hero title + kicker.
  title: { fontFamily: "Geologica_700Bold" },
  author: { fontFamily: "Geologica_700Bold", fontSize: rs(11), letterSpacing: rs(0.55), marginTop: rs(5) },
  track: { position: "absolute", left: 28, right: 28, height: 4, borderRadius: 2, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2 },
  footer: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  cta: { flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 40, height: 56, borderRadius: 32, borderWidth: 2 },
  ctaText: { fontFamily: "Geologica_700Bold", fontSize: 17 },
  pauseBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 22, height: 46, borderRadius: 24, borderWidth: 1.5 },
  pauseText: { fontFamily: "Geologica_600SemiBold", fontSize: 15 },
});
