import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Dimensions,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  interpolate,
  interpolateColor,
  Extrapolation,
  runOnJS,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import * as Haptics from "@/lib/haptics";
import { Ionicons } from "@expo/vector-icons";
import { fonts } from "@/constants/colors";
import { tx, type CheatRoute } from "@/constants/cheatsheetData";
import { pickLang, type Lang } from "@/context/LangContext";
import { rs } from "@/lib/responsive";

const { width: SW, height: SH } = Dimensions.get("window");
// Wheel geometry in real points (rs() = tablet scale, identity on phones).
// ITEM_H_BASE is the raw design value for the (auto-scaled) stylesheet;
// everything used in scroll / worklet / SVG math uses the scaled values.
const ITEM_H_BASE = 108;
const ITEM_H = rs(ITEM_H_BASE);
const WHEEL_H = Math.min(Math.round(SH * 0.46), rs(360));
const PAD_V = (WHEEL_H - ITEM_H) / 2; // lets the first/last item reach the centre
const MARKER_X = rs(34); // arc dot x — the fixed selection marker
const ARC_R = rs(560);
const MARKER_R = rs(7);
/** box around the marker (it animates as its own view) and its centre */
const MARKER_BOX = MARKER_R * 5;
const MC = MARKER_BOX / 2;
const SWING_K = rs(26);
const SWING_MAX = rs(130);

// Short bold name shown to the right (like "Flexible" in the reference).
const NAME: Record<string, { ru: string; en: string; kk: string }> = {
  warmup: { ru: "Разминка", en: "Warm-up", kk: "Жаттығу" },
  quick: { ru: "Экспресс", en: "Express", kk: "Экспресс" },
  balanced: { ru: "Баланс", en: "Balanced", kk: "Баланс" },
  full: { ru: "Полная", en: "Full", kk: "Толық" },
};

type AppColors = import("@/constants/colors").AppColors;

const fmt = (m: number) => (m < 10 ? `0${m}` : `${m}`);

function tick() {
  if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
}

function WheelRow({
  route,
  index,
  scrollY,
  lang,
  colors,
}: {
  route: CheatRoute;
  index: number;
  scrollY: SharedValue<number>;
  lang: Lang;
  colors: AppColors;
}) {
  // Curve the item along the arc: it hugs the marker at the centre and swings
  // left + tilts as it moves away — matches the reference carousel motion.
  const rowStyle = useAnimatedStyle(() => {
    const off = index - scrollY.value / ITEM_H;
    const abs = Math.abs(off);
    const translateX = -Math.min(abs * abs * SWING_K, SWING_MAX);
    const scale = Math.max(1 - abs * 0.3, 0.48);
    const opacity = Math.max(1 - abs * 0.55, 0.14);
    return {
      opacity,
      transform: [
        { translateX },
        { rotateZ: `${off * 7}deg` },
        { scale },
      ],
    };
  });
  const numStyle = useAnimatedStyle(() => {
    const abs = Math.abs(index - scrollY.value / ITEM_H);
    return {
      color: interpolateColor(abs, [0, 0.7], [colors.text, colors.textMuted]),
    };
  });
  // Title/description only appear for the centred item.
  const textStyle = useAnimatedStyle(() => {
    const abs = Math.abs(index - scrollY.value / ITEM_H);
    return { opacity: interpolate(abs, [0, 0.5], [1, 0], Extrapolation.CLAMP) };
  });

  return (
    <Animated.View style={[styles.row, rowStyle]}>
      <View style={styles.numWrap}>
        <Animated.Text style={[styles.num, numStyle]}>{fmt(route.minutes)}</Animated.Text>
        <Text style={[styles.unit, { color: colors.textMuted }]}>{lang === "en" ? "min" : "мин"}</Text>
      </View>
      <Animated.View style={[styles.textWrap, textStyle]}>
        <Text style={[styles.title, { color: colors.text }]}>{NAME[route.id]?.[lang] ?? tx(route.title, lang)}</Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>{tx(route.subtitle, lang)}</Text>
      </Animated.View>
    </Animated.View>
  );
}

export default function CheatSheetWheel({
  routes,
  lang,
  colors,
  isDark,
  onStart,
  arcColor,
  markerColor,
  startStyle,
}: {
  routes: CheatRoute[];
  lang: Lang;
  colors: AppColors;
  isDark: boolean;
  onStart: (route: CheatRoute) => void;
  /** Figma getready/wheel-arc. Defaults to the legacy per-theme stroke. */
  arcColor?: string;
  /** Fixed selection dot. Defaults to the selected route's accent. */
  markerColor?: string;
  /** Start pill look (Figma: gold fill + ctaStroke border). Defaults to route accent. */
  startStyle?: { bg: string; border: string; ink: string };
}) {
  const scrollY = useSharedValue(0);
  const lastIdx = useSharedValue(0);
  // «Дзынь»: each detent kicks the marker toward the scroll direction and it
  // rings back on a loose spring (a few decaying wobbles), with a small pop.
  const kick = useSharedValue(0);
  const pop = useSharedValue(1);
  const markerSt = useAnimatedStyle(() => ({
    transform: [{ rotate: `${kick.value}deg` }, { translateY: kick.value * 0.35 }, { scale: pop.value }],
  }));
  const [idx, setIdx] = useState(0);
  const selected = routes[Math.max(0, Math.min(routes.length - 1, idx))];

  const onIndex = (i: number) => {
    setIdx(i);
    tick(); // detent haptic each time a new number snaps to the centre
  };

  const handler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
      const i = Math.round(e.contentOffset.y / ITEM_H);
      if (i !== lastIdx.value) {
        const dir = i > lastIdx.value ? 1 : -1;
        kick.value = withSequence(
          withTiming(dir * 18, { duration: 55 }),
          withSpring(0, { damping: 3.5, stiffness: 340, mass: 0.6 }),
        );
        pop.value = withSequence(withTiming(1.18, { duration: 55 }), withSpring(1, { damping: 6, stiffness: 320 }));
        lastIdx.value = i;
        runOnJS(onIndex)(i);
      }
    },
  });

  return (
    <View style={styles.wrap}>
      <View style={[styles.wheel, { height: WHEEL_H }]}>
        {/* Arc + fixed selection dot on the left */}
        <Svg
          width={SW}
          height={WHEEL_H}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Circle
            cx={MARKER_X - ARC_R}
            cy={WHEEL_H / 2}
            r={ARC_R}
            stroke={arcColor ?? (isDark ? "rgba(255,255,255,0.16)" : "rgba(14,14,16,0.14)")}
            strokeWidth={2.5}
            fill="none"
          />
        </Svg>

        {/* selection marker: a soft-cornered triangle pointing at the item;
            it «rings» on every detent */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              left: MARKER_X - MARKER_BOX / 2,
              top: WHEEL_H / 2 - MARKER_BOX / 2,
              width: MARKER_BOX,
              height: MARKER_BOX,
            },
            markerSt,
          ]}
        >
          <Svg width={MARKER_BOX} height={MARKER_BOX}>
            <Path
              d={`M ${MC - MARKER_R * 0.7} ${MC - MARKER_R * 1.15} L ${MC + MARKER_R * 1.1} ${MC} L ${MC - MARKER_R * 0.7} ${MC + MARKER_R * 1.15} Z`}
              fill={markerColor ?? selected.accent}
              stroke={markerColor ?? selected.accent}
              strokeWidth={MARKER_R * 0.7}
              strokeLinejoin="round"
            />
          </Svg>
        </Animated.View>

        <Animated.ScrollView
          onScroll={handler}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_H}
          decelerationRate="fast"
          contentContainerStyle={{ paddingVertical: PAD_V }}
        >
          {routes.map((r, i) => (
            <WheelRow key={r.id} route={r} index={i} scrollY={scrollY} lang={lang} colors={colors} />
          ))}
        </Animated.ScrollView>
      </View>

      {/* Start the selected warm-up */}
      <Pressable
        onPress={() => {
          if (Platform.OS !== "web")
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          onStart(selected);
        }}
        style={({ pressed }) => [
          styles.startBtn,
          startStyle
            ? {
                backgroundColor: startStyle.bg,
                borderRadius: rs(32),
                paddingHorizontal: rs(26),
              }
            : { backgroundColor: selected.accent },
          { opacity: pressed ? 0.88 : 1 },
        ]}
      >
        <Ionicons name="play" size={rs(15)} color={startStyle?.ink ?? "#20160A"} />
        <Text
          style={[
            styles.startTxt,
            startStyle && { color: startStyle.ink, fontFamily: "Geologica_800ExtraBold" },
          ]}
        >
          {pickLang(lang, { ru: "Начать", en: "Start", kk: "Бастау" })}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "center", gap: 18 },
  wheel: { overflow: "hidden" }, // height: WHEEL_H (inline, already in points)

  row: {
    height: ITEM_H_BASE,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 58,
    gap: 18,
  },
  numWrap: { flexDirection: "row", alignItems: "flex-end" },
  num: { fontSize: 76, lineHeight: 82, fontFamily: fonts.display, color: "#fff" },
  unit: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 14,
    fontFamily: fonts.bodySemibold,
    marginBottom: 16,
    marginLeft: 6,
  },
  textWrap: { flex: 1 },
  title: { color: "#fff", fontSize: 19, fontFamily: fonts.bodyBold },
  desc: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 14,
    lineHeight: 19,
    fontFamily: fonts.body,
    marginTop: 3,
  },

  startBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    gap: 7,
    height: 44,
    paddingHorizontal: 32,
    borderRadius: 22,
  },
  startTxt: { color: "#20160A", fontSize: 15, fontFamily: fonts.bodyBold },
});
