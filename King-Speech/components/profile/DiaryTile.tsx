// Profile · «Аудио-дневник» card (owner's reference, Dec 2026): a royal-blue
// card with a pastel glass cassette — lavender → pink face, a deep violet
// extruded edge for thickness, a label with ruled lines, a dark window with
// two reels and a pink tape strip, a diagonal glint — tilted a little.
// Under it «Аудио-дневник · Сегодня n/3»; a ring in the corner fills with each
// recording made today and turns into a check at 3/3.
import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, Pressable, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import Svg, { Circle, ClipPath, Defs, G, LinearGradient as SvgGradient, Path, Rect, Stop } from "react-native-svg";
import Animated, { ZoomIn } from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { pickLang, type Lang } from "@/context/LangContext";
import { loadDiary } from "@/lib/diaryStorage";
import { rs } from "@/lib/responsive";
import { GlassRim, CARD_LIFT } from "@/components/profile/GlassRim";
import { ArrowButton } from "@/components/profile/SoftTile";

const GOAL = 3;
const BLUE = "#2B2FB8";
const WINDOW = "#15122A";

function sameDay(a: number, b: Date) {
  const d = new Date(a);
  return d.getFullYear() === b.getFullYear() && d.getMonth() === b.getMonth() && d.getDate() === b.getDate();
}

/** Long hard shadow: the cassette's silhouette swept 45° down-right. */
const SHADOW_STEPS = Array.from({ length: 30 }, (_, i) => i + 1);
const SHADOW = "#0B0C45";

/** The pastel glass cassette (150×104) plus its long shadow, 180×134 art space. */
function GlassCassette({ width }: { width: number }) {
  return (
    <Svg width={width} height={(width * 134) / 180} viewBox="0 0 180 134">
      <Defs>
        <SvgGradient id="dtFace" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F1EFFF" />
          <Stop offset="0.5" stopColor="#D6D0FF" />
          <Stop offset="1" stopColor="#F9BFD5" />
        </SvgGradient>
        <SvgGradient id="dtEdge" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#4B3FCF" />
          <Stop offset="1" stopColor="#B4579A" />
        </SvgGradient>
        <ClipPath id="dtClip">
          <Rect x={6} y={6} width={134} height={80} rx={9} />
        </ClipPath>
      </Defs>
      {SHADOW_STEPS.map((i) => (
        <G key={i} transform={`translate(${i} ${i}) rotate(7 75 50)`}>
          <Rect x={6} y={6} width={134} height={88} rx={9} fill={SHADOW} />
        </G>
      ))}
      <G transform="rotate(7 75 50)">
        {/* thickness: the face extruded straight down, sides flush with it */}
        <Rect x={6} y={14} width={134} height={80} rx={9} fill="url(#dtEdge)" />
        {/* face */}
        <Rect x={6} y={6} width={134} height={80} rx={9} fill="url(#dtFace)" />
        <G clipPath="url(#dtClip)">
          {/* label */}
          <Rect x={15} y={13} width={116} height={48} rx={5} fill="#A9A2F0" opacity={0.35} />
          <Rect x={22} y={19} width={100} height={1} fill="#FFFFFF" opacity={0.85} />
          <Rect x={22} y={24} width={64} height={1} fill="#FFFFFF" opacity={0.85} />
          {/* window */}
          <Rect x={31} y={31} width={84} height={22} rx={11} fill={WINDOW} />
          <Rect x={57} y={36} width={32} height={12} rx={2} fill="#F49DB8" />
          <Path d="M66 36 L76 36 L68 48 L58 48 Z" fill="#FFFFFF" opacity={0.35} />
          {[43, 103].map((cx) => (
            <G key={cx}>
              <Circle cx={cx} cy={42} r={7.6} fill="#DCDDF8" />
              <Circle cx={cx} cy={42} r={4.6} fill={WINDOW} />
            </G>
          ))}
          {/* foot with holes */}
          <Path d="M35 86 L43 70 L103 70 L111 86 Z" fill="#B7AEF6" opacity={0.55} />
          <Circle cx={53} cy={79} r={2.2} fill="#5446CF" />
          <Circle cx={93} cy={79} r={2.2} fill="#5446CF" />
          <Rect x={66} y={77} width={4} height={4} rx={1} fill="#5446CF" />
          <Rect x={76} y={77} width={4} height={4} rx={1} fill="#5446CF" />
          {/* glint */}
          <Path d="M96 6 L118 6 L74 86 L52 86 Z" fill="#FFFFFF" opacity={0.22} />
        </G>
        {/* screws + rim */}
        {[
          [13, 13],
          [133, 13],
          [13, 79],
          [133, 79],
        ].map(([x, y]) => (
          <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.7} fill="#8F86E6" />
        ))}
        <Rect x={6.5} y={6.5} width={133} height={79} rx={8.5} fill="none" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={1} />
      </G>
    </Svg>
  );
}

/** Inline ring before «Сегодня»: fills a third per recording, a check at 3/3. */
function ProgressRing({ done }: { done: number }) {
  const s = rs(14);
  if (done >= GOAL) {
    return (
      <Animated.View entering={ZoomIn.springify().damping(11)} style={[st.ring, { width: s, height: s, borderRadius: s / 2, backgroundColor: "#FFFFFF" }]}>
        <Svg width={s * 0.7} height={s * 0.7} viewBox="0 0 24 24">
          <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={BLUE} strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </Animated.View>
    );
  }
  const r = 12;
  const c = 2 * Math.PI * r;
  return (
    <View style={[st.ring, { width: s, height: s }]}>
      <Svg width={s} height={s} viewBox="0 0 30 30">
        <Circle cx={15} cy={15} r={r} stroke="rgba(255,255,255,0.3)" strokeWidth={4} fill="none" />
        {done > 0 ? (
          <Circle
            cx={15}
            cy={15}
            r={r}
            stroke="#FFFFFF"
            strokeWidth={4}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${(c * done) / GOAL} ${c}`}
            transform="rotate(-90 15 15)"
          />
        ) : null}
      </Svg>
    </View>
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
  const done = Math.min(today, GOAL);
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
          colors={["#3B4CE6", BLUE, "#4A2DB0"]}
          locations={[0, 0.55, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View pointerEvents="none" style={st.art}>
          <GlassCassette width={rs(150)} />
        </View>
        <View pointerEvents="none" style={st.head}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={st.title}>
            {t({ ru: "Аудио-дневник", en: "Audio diary", kk: "Аудиокүнделік" })}
          </Text>
          <View style={st.subRow}>
            <ProgressRing done={done} />
            <Text numberOfLines={1} style={st.sub}>
              {t({ ru: "Сегодня", en: "Today", kk: "Бүгін" })} · {done}/{GOAL}
            </Text>
          </View>
        </View>
        <ArrowButton />
        <GlassRim radii={radii} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  clip: { overflow: "hidden" },
  art: { position: "absolute", left: rs(10), top: rs(66) },
  ring: { alignItems: "center", justifyContent: "center" },
  head: { position: "absolute", left: rs(14), right: rs(14), top: rs(14) },
  subRow: { flexDirection: "row", alignItems: "center", gap: rs(5), marginTop: rs(3) },
  title: { fontFamily: "Geologica_700Bold", fontSize: rs(16), letterSpacing: -0.3, color: "#FFFFFF" },
  sub: { fontFamily: "Geologica_500Medium", fontSize: rs(11.5), color: "rgba(255,255,255,0.68)" },
});
