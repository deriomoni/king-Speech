import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut, ZoomIn } from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { useTheme } from "@/context/ThemeContext";
import { pickLang, type Lang } from "@/context/LangContext";
import { rs } from "@/lib/responsive";

/**
 * Reading «особое задание» (slow reading, speech breathing): a card above the
 * text with the task name and how it works; after «Начать» a short reminder of
 * the rule, then a 3-2-1 countdown before the task begins.
 */
export function SpecialTaskCard({ lang, name, how, tint }: { lang: Lang; name: string; how: string; tint: string }) {
  const { theme } = useTheme();
  return (
    <Animated.View
      entering={FadeInDown.duration(420)}
      style={[st.card, { backgroundColor: tint + "1A", borderColor: tint + "55" }]}
    >
      <View style={[st.pill, { backgroundColor: theme.accent }]}>
        <Text style={[st.pillText, { color: theme.accentText }]}>
          {pickLang(lang, { ru: "ОСОБОЕ ЗАДАНИЕ", en: "SPECIAL TASK", kk: "ЕРЕКШЕ ТАПСЫРМА" })}
        </Text>
      </View>
      <Text style={[st.name, { color: theme.text }]}>{name}</Text>
      <Text style={[st.how, { color: theme.text }]}>{how}</Text>
    </Animated.View>
  );
}

const RULE_MS = 2600;
const COUNT_FROM = 3;

/** Full-screen reminder of the rule (~2.6 s), then 3-2-1, then `onDone`. */
export function RuleFlash({ lang, rule, bgColor, onDone }: { lang: Lang; rule: string; bgColor: string; onDone: () => void }) {
  const { theme } = useTheme();
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    Haptics.selectionAsync().catch(() => {});
    const id = setTimeout(() => setCount(COUNT_FROM), RULE_MS);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (count === null) return;
    if (count === 0) {
      onDone();
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const id = setTimeout(() => setCount(count - 1), 800);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  return (
    <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(220)} style={[StyleSheet.absoluteFill, st.flash, { backgroundColor: bgColor }]}>
      {count === null ? (
        <>
          <Animated.View entering={ZoomIn.duration(320)} style={[st.pill, { backgroundColor: theme.accent }]}>
            <Text style={[st.pillText, { color: theme.accentText }]}>
              {pickLang(lang, { ru: "ПОМНИ ПРАВИЛО", en: "REMEMBER THE RULE", kk: "ЕРЕЖЕНІ ЕСТЕ САҚТАҢЫЗ" })}
            </Text>
          </Animated.View>
          <Animated.Text entering={FadeInDown.delay(120).duration(380)} style={[st.rule, { color: theme.text }]}>
            {rule}
          </Animated.Text>
        </>
      ) : count > 0 ? (
        <Animated.Text key={`c-${count}`} entering={ZoomIn.duration(260)} style={[st.count, { color: theme.accentInk }]}>
          {count}
        </Animated.Text>
      ) : null}
    </Animated.View>
  );
}

const st = StyleSheet.create({
  card: { borderRadius: rs(22), borderWidth: 1.5, padding: rs(18), gap: rs(10), alignItems: "flex-start" },
  pill: { paddingHorizontal: rs(12), paddingVertical: rs(6), borderRadius: rs(20) },
  pillText: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(12), letterSpacing: rs(1) },
  name: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(28), lineHeight: rs(33), letterSpacing: -rs(0.5) },
  how: { fontFamily: "Geologica_400Regular", fontSize: rs(15), lineHeight: rs(22), opacity: 0.8 },
  flash: { alignItems: "center", justifyContent: "center", paddingHorizontal: rs(36), gap: rs(18), zIndex: 20 },
  rule: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(26), lineHeight: rs(33), textAlign: "center", maxWidth: rs(340) },
  count: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(120), lineHeight: rs(132) },
});
