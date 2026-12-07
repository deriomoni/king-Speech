// Profile · «Аудио-дневник» card (owner's reference, Dec 2026): a reminders-
// style card — the title sits in a coloured gradient frame, below it a cream
// sheet with a short reflection checklist for the day. Each diary recording
// made today ticks the next point (a filled circle with a check).
import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, Pressable, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import Svg, { Path } from "react-native-svg";
import Animated, { ZoomIn } from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { pickLang, type Lang } from "@/context/LangContext";
import { loadDiary } from "@/lib/diaryStorage";
import { rs } from "@/lib/responsive";
import { GlassRim, CARD_LIFT } from "@/components/profile/GlassRim";

const INK = "#1E1838";
const SHEET = "#FFFBF5";

const POINTS = [
  { ru: "Радость дня", en: "A joy", kk: "Күн қуанышы" },
  { ru: "Что было трудно", en: "A struggle", kk: "Не қиын болды" },
  { ru: "Урок дня", en: "A lesson", kk: "Күн сабағы" },
];

function sameDay(a: number, b: Date) {
  const d = new Date(a);
  return d.getFullYear() === b.getFullYear() && d.getMonth() === b.getMonth() && d.getDate() === b.getDate();
}

function Tick({ done }: { done: boolean }) {
  const s = rs(17);
  return done ? (
    <Animated.View entering={ZoomIn.springify().damping(12)} style={[st.tick, { width: s, height: s, borderRadius: s / 2, backgroundColor: INK }]}>
      <Svg width={s * 0.62} height={s * 0.62} viewBox="0 0 24 24">
        <Path d="M5 12.5l4.5 4.5L19 7.5" stroke="#FFFFFF" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </Animated.View>
  ) : (
    <View style={[st.tick, { width: s, height: s, borderRadius: s / 2, borderWidth: 1.5, borderColor: "rgba(30,24,56,0.28)" }]} />
  );
}

export default function DiaryTile({
  lang,
  height,
  radii,
  style,
  onPress,
}: {
  lang: Lang;
  height: number;
  radii: ViewStyle;
  style?: ViewStyle;
  onPress: () => void;
}) {
  const [today, setToday] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadDiary().then((list) => {
        const now = new Date();
        if (alive) setToday(list.filter((e) => sameDay(e.date, now)).length);
      });
      return () => {
        alive = false;
      };
    }, []),
  );

  const done = Math.min(today, POINTS.length);
  const t = (v: { ru: string; en: string; kk: string }) => pickLang(lang, v);

  return (
    <View style={[{ height: rs(height) }, radii, CARD_LIFT, style]}>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          onPress();
        }}
        style={({ pressed }) => [StyleSheet.absoluteFill, radii, st.clip, pressed && { transform: [{ scale: 0.98 }] }]}
      >
        <LinearGradient
          colors={["#8E8BFF", "#B49CFF", "#F0B8E4"]}
          locations={[0, 0.55, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.6 }}
          style={StyleSheet.absoluteFill}
        />

        {/* title in the coloured frame */}
        <View style={st.head}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={st.title}>
            {t({ ru: "Аудио-дневник", en: "Audio diary", kk: "Аудиокүнделік" })}
          </Text>
          <Text numberOfLines={1} style={st.sub}>
            {t({ ru: "Сегодня", en: "Today", kk: "Бүгін" })} · {done}/{POINTS.length}
          </Text>
        </View>

        {/* cream sheet with the day's reflection */}
        <View style={st.sheet}>
          <Text numberOfLines={1} style={st.sheetTitle}>
            {t({ ru: "Итоги дня", en: "My day", kk: "Күн қорытындысы" })}
          </Text>
          {POINTS.map((p, i) => {
            const ok = i < done;
            return (
              <View key={i} style={st.row}>
                <Tick done={ok} />
                <Text numberOfLines={1} style={[st.point, !ok && st.pointTodo]}>
                  {t(p)}
                </Text>
              </View>
            );
          })}
        </View>

        <GlassRim radii={radii} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  clip: { overflow: "hidden" },
  head: { position: "absolute", left: rs(20), right: rs(12), top: rs(13) },
  title: { fontFamily: "Geologica_700Bold", fontSize: rs(15), letterSpacing: -0.3, color: INK },
  sub: { fontFamily: "Geologica_600SemiBold", fontSize: rs(11), color: "rgba(30,24,56,0.6)", marginTop: rs(1) },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    top: rs(58),
    backgroundColor: SHEET,
    borderTopLeftRadius: rs(24),
    borderTopRightRadius: rs(24),
    paddingHorizontal: rs(12),
    paddingTop: rs(13),
    gap: rs(8),
  },
  sheetTitle: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(16), letterSpacing: -0.4, color: INK, marginBottom: rs(1) },
  row: { flexDirection: "row", alignItems: "center", gap: rs(7) },
  tick: { alignItems: "center", justifyContent: "center" },
  point: { flex: 1, fontFamily: "Geologica_500Medium", fontSize: rs(12), color: INK },
  pointTodo: { color: "rgba(30,24,56,0.5)" },
});
