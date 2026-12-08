import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut, ZoomIn } from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { useTheme } from "@/context/ThemeContext";
import { pickLang, type Lang } from "@/context/LangContext";
import { rs } from "@/lib/responsive";

/**
 * Reading «особое задание» (slow reading, speech breathing): an accent badge
 * with the task name on the intro, and after «Начать» a short flash of the
 * rule before the task begins.
 */
export function SpecialTaskBadge({ lang, name }: { lang: Lang; name: string }) {
  const { theme } = useTheme();
  return (
    <Animated.View entering={FadeInDown.duration(420)} style={st.badgeWrap}>
      <View style={[st.pill, { backgroundColor: theme.accent }]}>
        <Text style={[st.pillText, { color: theme.accentText }]}>
          {pickLang(lang, { ru: "ОСОБОЕ ЗАДАНИЕ", en: "SPECIAL TASK", kk: "ЕРЕКШЕ ТАПСЫРМА" })}
        </Text>
      </View>
      <Text style={[st.name, { color: theme.text }]}>{name}</Text>
    </Animated.View>
  );
}

const RULE_MS = 2600;

/** Full-screen flash of the task's rule in one line; calls `onDone` after ~2.6 s. */
export function RuleFlash({ lang, rule, bgColor, onDone }: { lang: Lang; rule: string; bgColor: string; onDone: () => void }) {
  const { theme } = useTheme();
  useEffect(() => {
    Haptics.selectionAsync().catch(() => {});
    const id = setTimeout(onDone, RULE_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(220)} style={[StyleSheet.absoluteFill, st.flash, { backgroundColor: bgColor }]}>
      <Animated.View entering={ZoomIn.duration(320)} style={[st.pill, { backgroundColor: theme.accent }]}>
        <Text style={[st.pillText, { color: theme.accentText }]}>
          {pickLang(lang, { ru: "ПРАВИЛО", en: "THE RULE", kk: "ЕРЕЖЕ" })}
        </Text>
      </Animated.View>
      <Animated.Text entering={FadeInDown.delay(120).duration(380)} style={[st.rule, { color: theme.text }]}>
        {rule}
      </Animated.Text>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  badgeWrap: { alignItems: "flex-start", gap: rs(10), marginBottom: rs(6) },
  pill: { paddingHorizontal: rs(12), paddingVertical: rs(6), borderRadius: rs(20) },
  pillText: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(12), letterSpacing: rs(1) },
  name: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(32), lineHeight: rs(37), letterSpacing: -rs(0.6) },
  flash: { alignItems: "center", justifyContent: "center", paddingHorizontal: rs(36), gap: rs(18), zIndex: 20 },
  rule: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(26), lineHeight: rs(33), textAlign: "center", maxWidth: rs(340) },
});
