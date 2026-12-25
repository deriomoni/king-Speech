import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "@/context/ThemeContext";
import { pickLang, type Lang } from "@/context/LangContext";
import type { SpeechTip } from "@/constants/speechTips";
import { rs } from "@/lib/responsive";
import { fetchAnswerHint, type AnswerHint } from "@/services/answerHint";
import { gx } from "@/lib/gender";
import Svg, { Path } from "react-native-svg";

/** Shared by the hint and the question card so both glide together. */
export const HINT_LAYOUT = LinearTransition.duration(460).easing(Easing.out(Easing.cubic));

/** A check mark with a heavy stroke (Ionicons' one is too thin on a chip). */
function BoldCheck({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4.5 12.5 L10 18 L19.5 6.5" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/**
 * Under an interview question: a hint on how to build the answer to THIS
 * question (AI advice, not a ready answer); the generic tip is the fallback
 * while it loads or if the server is unavailable. Collapsed to its title so
 * the question stays the hero; tap to read the full advice.
 */
/**
 * `locked`: the answer is being recorded — a closed hint can no longer be
 * opened (one already open stays, it was read before the take).
 */
export function InterviewHint({ tip, lang, question, locked = false }: { tip: SpeechTip; lang: Lang; question?: string; locked?: boolean }) {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  // the hint is only for before the take: once recording starts it folds away
  useEffect(() => { if (locked) setOpen(false); }, [locked]);
  const [ai, setAi] = useState<AnswerHint | null>(null);
  useEffect(() => {
    if (!question) return;
    let alive = true;
    setAi(null);
    fetchAnswerHint(question, lang).then((h) => {
      if (alive && h) setAi(h);
    });
    return () => {
      alive = false;
    };
  }, [question, lang]);
  const title = ai ? ai.title : gx(pickLang(lang, tip.title));
  const body = ai ? ai.body : gx(pickLang(lang, tip.body));
  return (
    <Animated.View layout={HINT_LAYOUT} entering={FadeIn.delay(900).duration(500)} style={st.hintWrap}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        disabled={locked && !open}
        hitSlop={8}
        style={[st.hintHead, locked && !open && { opacity: 0.45 }]}
        accessibilityRole="button"
        accessibilityState={{ expanded: open, disabled: locked && !open }}
      >
        <Text style={[st.hintTitle, { color: theme.accentInk }]} numberOfLines={1}>
          {pickLang(lang, { ru: "Подсказка", en: "Hint", kk: "Кеңес" })}
        </Text>
        <Ionicons name={locked && !open ? "lock-closed" : open ? "chevron-up" : "chevron-down"} size={rs(14)} color={theme.textMuted} />
      </Pressable>
      {open ? (
        <Animated.View entering={FadeIn.delay(180).duration(420)} exiting={FadeOut.duration(320)}>
          <Animated.View key={ai ? "ai" : "tip"} entering={FadeIn.duration(320)}>
            <Text style={[st.hintSub, { color: theme.text }]}>{title}</Text>
            <Text style={[st.hintBody, { color: theme.textSecondary }]}>{body}</Text>
          </Animated.View>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

/** «Особое задание»: the words the answer must tie together. */
export function ChallengeWords({ words, lang }: { words: string[]; lang: Lang }) {
  const { theme } = useTheme();
  return (
    <Animated.View entering={FadeIn.delay(700).duration(500)} style={st.chWrap}>
      <Text style={[st.chLabel, { color: theme.textMuted }]}>
        {pickLang(lang, {
          ru: "Особое задание: свяжи в ответе все слова",
          en: "Special task: use every word in your answer",
          kk: "Ерекше тапсырма: жауапта барлық сөзді байланыстырыңыз",
        })}
      </Text>
      <View style={st.chRow}>
        {words.map((w) => (
          <View key={w} style={[st.chip, { backgroundColor: theme.accent }]}>
            <Text style={[st.chipText, { color: theme.accentText }]}>{w}</Text>
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

/** Breakdown line: which challenge words made it into the answer. */
export function ChallengeResultRow({ words, used, lang }: { words: string[]; used: boolean[]; lang: Lang }) {
  const { theme } = useTheme();
  const n = used.filter(Boolean).length;
  return (
    <View style={{ gap: rs(8) }}>
      <Text style={[st.chLabel, { color: theme.textMuted, textAlign: "left" }]}>
        {pickLang(lang, {
          ru: `ОСОБОЕ ЗАДАНИЕ · ${n}/${words.length}`,
          en: `SPECIAL TASK · ${n}/${words.length}`,
          kk: `ЕРЕКШЕ ТАПСЫРМА · ${n}/${words.length}`,
        })}
      </Text>
      <View style={[st.chRow, { justifyContent: "flex-start" }]}>
        {words.map((w, k) => (
          <View
            key={w}
            style={[
              st.chip,
              used[k] ? { backgroundColor: theme.accent } : { backgroundColor: "transparent", borderWidth: 1, borderColor: theme.cardBorder },
            ]}
          >
            {used[k] ? <BoldCheck size={rs(13)} color={theme.accentText} /> : null}
            <Text style={[st.chipText, { color: used[k] ? theme.accentText : theme.textMuted }]}>{w}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  hintWrap: { marginTop: 14, alignSelf: "stretch", paddingHorizontal: 4 },
  hintHead: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "center", maxWidth: "100%" },
  hintTitle: { fontFamily: "Geologica_600SemiBold", fontSize: 14, flexShrink: 1 },
  hintSub: { fontFamily: "Geologica_700Bold", fontSize: 15, marginTop: 12, textAlign: "center" },
  hintBody: { fontFamily: "Geologica_400Regular", fontSize: 14.5, lineHeight: 21, marginTop: 10, textAlign: "center" },
  chWrap: { marginTop: 16, alignSelf: "stretch", alignItems: "center", gap: 10 },
  chLabel: { fontFamily: "Geologica_600SemiBold", fontSize: 12.5, letterSpacing: 0.2, textAlign: "center" },
  chRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  chipText: { fontFamily: "Geologica_700Bold", fontSize: 14 },
});
