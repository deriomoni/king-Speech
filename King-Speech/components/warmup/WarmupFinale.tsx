import React, { useEffect } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "@/lib/haptics";
import OscarMascot from "@/components/OscarMascot";
import NextChevron from "@/components/NextChevron";
import { useTheme } from "@/context/ThemeContext";
import { pickLang, type Lang } from "@/context/LangContext";
import { warmupFonts } from "@/components/warmup/warmupTheme";
import { rs } from "@/lib/responsive";

type L = { ru: string; en: string; kk: string };

const DONE: L[] = [
  { ru: "Дыхание", en: "Breathing", kk: "Тыныс" },
  { ru: "Артикуляция", en: "Articulation", kk: "Артикуляция" },
  { ru: "Голос", en: "Voice", kk: "Дауыс" },
  { ru: "Дикция под бит", en: "Diction on the beat", kk: "Ырғақпен дикция" },
];

/**
 * The warm-up's last screen: Oscar, «Разогрев завершён», the four tasks
 * ticked off and one button on. Shown whether the last task was finished or
 * skipped, so the level never just drops back onto the path.
 */
export default function WarmupFinale({ lang, topPad, durationSec, onContinue }: {
  lang: Lang;
  topPad: number;
  durationSec: number;
  onContinue: () => void;
}) {
  const { theme } = useTheme();
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);
  const min = Math.floor(durationSec / 60);
  const sec = String(durationSec % 60).padStart(2, "0");

  return (
    <View style={[st.root, { backgroundColor: theme.bg, paddingTop: topPad + rs(24) }]}>
      <View style={st.center}>
        <Animated.View entering={ZoomIn.duration(420)}>
          <OscarMascot emotion="thumbup" size={rs(170)} tight />
        </Animated.View>
        <Animated.Text entering={FadeInDown.delay(150).duration(420)} style={[st.kicker, { color: theme.accentInk }]}>
          {pickLang(lang, { ru: "РАЗОГРЕВ", en: "WARM-UP", kk: "ЖАТТЫҒУ" })} · {min}:{sec}
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(220).duration(420)} style={[st.title, { color: theme.text }]}>
          {pickLang(lang, { ru: "Голос разогрет", en: "Voice warmed up", kk: "Дауыс қызды" })}
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(290).duration(420)} style={[st.sub, { color: theme.textSecondary }]}>
          {pickLang(lang, {
            ru: "Дыхание ровное, рот раскрыт, дикция включена. Теперь можно выходить к залу.",
            en: "Breath steady, mouth open, diction switched on. You're ready for the hall.",
            kk: "Тыныс біркелкі, ауыз ашық, дикция қосулы. Енді залға шығуға болады.",
          })}
        </Animated.Text>

        <View style={st.list}>
          {DONE.map((d, i) => (
            <Animated.View key={i} entering={FadeIn.delay(420 + i * 140).duration(360)} style={st.row}>
              <Animated.View entering={ZoomIn.delay(460 + i * 140).duration(300)}>
                <Ionicons name="checkmark-circle" size={rs(20)} color={theme.accent} />
              </Animated.View>
              <Text style={[st.rowText, { color: theme.text }]}>{pickLang(lang, d)}</Text>
            </Animated.View>
          ))}
        </View>
      </View>

      <Animated.View entering={FadeInDown.delay(1000).duration(420)} style={st.footer}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
            onContinue();
          }}
          style={({ pressed }) => [st.cta, { backgroundColor: theme.accent, borderColor: theme.ctaStroke, transform: [{ translateY: pressed ? 2 : 0 }] }]}
        >
          <Text style={[st.ctaText, { color: theme.accentText }]}>{pickLang(lang, { ru: "Продолжить", en: "Continue", kk: "Жалғастыру" })}</Text>
          <NextChevron color={theme.accentText} size={rs(14)} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 28 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  kicker: { fontFamily: warmupFonts.title, fontSize: 12.5, letterSpacing: 1, marginTop: 14 },
  title: { fontFamily: "Geologica_800ExtraBold", fontSize: 34, lineHeight: 40, marginTop: 6, textAlign: "center" },
  sub: { fontFamily: warmupFonts.body, fontSize: 15, lineHeight: 21, marginTop: 10, textAlign: "center", maxWidth: 320 },
  list: { marginTop: 28, gap: 12, alignSelf: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  rowText: { fontFamily: "Geologica_600SemiBold", fontSize: 16 },
  footer: { paddingBottom: 28, alignItems: "center" },
  cta: { flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 40, height: 56, borderRadius: 32, borderWidth: 2 },
  ctaText: { fontSize: 17, fontFamily: warmupFonts.title },
});
