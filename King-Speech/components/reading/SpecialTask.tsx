import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from "react-native";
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

/**
 * The first screen of a reading level with a special task: «Уровень с особым
 * заданием», the task's name and its conditions, then «Понятно» — after which
 * the level shows the text preview with «Начать».
 */
export function SpecialTaskIntro({
  lang, name, how, bgColor, topPad, bottomPad, onDone,
}: { lang: Lang; name: string; how: string; tint: string; bgColor: string; topPad: number; bottomPad: number; onDone: () => void }) {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const { width } = useWindowDimensions();
  // the name on one line, centred: long names get a smaller size
  const nameSize = Math.min(rs(40), Math.floor((width - rs(56)) / (Math.max(1, name.length) * 0.62)));
  const card = isDark ? "rgba(240,238,233,0.07)" : "rgba(38,38,40,0.05)";
  const cardBorder = isDark ? "rgba(240,238,233,0.16)" : "rgba(38,38,40,0.12)";
  const rules = (how.match(/[^.!?]+[.!?]*/g) ?? [how]).map((x) => x.trim()).filter(Boolean);
  return (
    <Animated.View
      exiting={FadeOut.duration(260)}
      style={[StyleSheet.absoluteFill, st.intro, { backgroundColor: bgColor, paddingTop: topPad + rs(64), paddingBottom: bottomPad + rs(28) }]}
    >
      <Animated.View entering={FadeInDown.duration(420)} style={{ gap: rs(14) }}>
        <Text style={[st.introKicker, { color: theme.textMuted, textAlign: "center" }]}>
          {pickLang(lang, { ru: "Уровень с особым заданием", en: "A level with a special task", kk: "Ерекше тапсырмасы бар деңгей" })}
        </Text>
        <Text style={[st.introName, { color: theme.text, fontSize: nameSize, lineHeight: nameSize * 1.12, textAlign: "center" }]} numberOfLines={1}>
          {name}
        </Text>
      </Animated.View>

      <View style={{ flex: 1 }} />

      <Animated.View entering={FadeInDown.delay(180).duration(420)} style={[st.rulesCard, { backgroundColor: card, borderColor: cardBorder }]}>
        <Text style={[st.rulesLabel, { color: theme.text }]}>{pickLang(lang, { ru: "УСЛОВИЯ", en: "THE RULES", kk: "ШАРТТАРЫ" })}</Text>
        {rules.map((r, i) => (
          <View key={i} style={st.ruleRow}>
            <View style={[st.ruleDot, { backgroundColor: theme.text }]} />
            <Text style={[st.ruleText, { color: theme.text }]}>{r}</Text>
          </View>
        ))}
      </Animated.View>

      <Animated.View entering={FadeIn.delay(350)}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            onDone();
          }}
          style={({ pressed }) => [st.introBtn, { backgroundColor: theme.accent, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          accessibilityRole="button"
        >
          <Text style={[st.introBtnText, { color: theme.accentText }]}>{pickLang(lang, { ru: "Понятно", en: "Got it", kk: "Түсінікті" })}</Text>
        </Pressable>
      </Animated.View>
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
  intro: { paddingHorizontal: rs(24), zIndex: 20 },
  introKicker: { fontFamily: "Geologica_600SemiBold", fontSize: rs(15) },
  introName: { fontFamily: "Geologica_900Black", fontSize: rs(40), lineHeight: rs(44), letterSpacing: -rs(1) },
  rulesCard: { borderWidth: 1.5, borderRadius: rs(24), padding: rs(20), gap: rs(12), marginBottom: rs(20) },
  rulesLabel: { fontFamily: "Geologica_700Bold", fontSize: rs(12), letterSpacing: rs(1) },
  ruleRow: { flexDirection: "row", gap: rs(12), alignItems: "flex-start" },
  ruleDot: { width: rs(7), height: rs(7), borderRadius: rs(4), marginTop: rs(8) },
  ruleText: { flex: 1, fontFamily: "Geologica_500Medium", fontSize: rs(16), lineHeight: rs(23) },
  introBtn: { height: rs(56), borderRadius: rs(28), alignItems: "center", justifyContent: "center" },
  introBtnText: { fontFamily: "Geologica_700Bold", fontSize: rs(17) },
  card: { borderRadius: rs(22), borderWidth: 1.5, padding: rs(18), gap: rs(10), alignItems: "flex-start" },
  pill: { paddingHorizontal: rs(12), paddingVertical: rs(6), borderRadius: rs(20) },
  pillText: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(12), letterSpacing: rs(1) },
  name: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(28), lineHeight: rs(33), letterSpacing: -rs(0.5) },
  how: { fontFamily: "Geologica_400Regular", fontSize: rs(15), lineHeight: rs(22), opacity: 0.8 },
  flash: { alignItems: "center", justifyContent: "center", paddingHorizontal: rs(36), gap: rs(18), zIndex: 20 },
  rule: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(26), lineHeight: rs(33), textAlign: "center", maxWidth: rs(340) },
  count: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(120), lineHeight: rs(132) },
});
