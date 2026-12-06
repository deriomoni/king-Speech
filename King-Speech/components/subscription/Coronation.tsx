// «Коронация» — what the player sees right after buying Royal or Emperor.
//
// One short ceremony, then the list of what just opened:
//   0.0 s  the paywall darkens, a glow in the tier's colours blooms
//   0.35   the crown drops in on a spring; light rays start turning behind it
//   0.9    it lands: a ring of light, sparkles, success haptic + sound
//   1.1    kicker → title → lead
//   1.9    the benefits, one by one (a light tick each)
//   then   «Начать» with a slow shine
// The crown keeps floating; everything runs on the UI thread (Reanimated).
import React, { useEffect, useMemo, useRef } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Defs, RadialGradient, Stop, Rect, Path, G } from "react-native-svg";
import { SvgXml } from "react-native-svg";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { playSfx } from "@/lib/sfx";
import { rs } from "@/lib/responsive";
import { pickLang, type Lang } from "@/context/LangContext";
import { CROWN_SVG, EMPEROR_CROWN_SVG, SPARKLE0_SVG } from "@/assets/figma/new/svgs";

export type Tier = "royal" | "emperor";
type L10n = { ru: string; en: string; kk: string };
type Item = { title: string; detail: string };

const LOOK: Record<Tier, {
  glow: [string, string];
  rays: string;
  accent: string;
  cta: [string, string];
  ctaText: string;
  icons: (keyof typeof Ionicons.glyphMap)[];
}> = {
  royal: {
    glow: ["#B14BE8", "#E23EB0"],
    rays: "#F7B6F0",
    accent: "#F7B6F0",
    cta: ["#FFFFFF", "#FBE9FF"],
    ctaText: "#3B0E5C",
    icons: ["map", "pulse", "mic", "diamond"],
  },
  emperor: {
    glow: ["#FF8040", "#7828C8"],
    rays: "#FFDAB9",
    accent: "#FFDAB9",
    cta: ["#FFE9D6", "#FFDAB9"],
    ctaText: "#3A1206",
    icons: ["ribbon", "sparkles", "infinite", "document-text", "trophy"],
  },
};

const COPY: Record<Tier, { kicker: L10n; title: L10n; lead: L10n }> = {
  royal: {
    kicker: { ru: "КОРОЛЕВСКИЙ ПЛАН", en: "ROYAL PLAN", kk: "ПАТША ЖОСПАРЫ" },
    title: { ru: "Сцена\nтеперь твоя", en: "The stage\nis yours", kk: "Сахна\nенді сенікі" },
    lead: {
      ru: "Добро пожаловать в Королевский. Вот что для тебя открылось:",
      en: "Welcome to Royal. Here's what just opened for you:",
      kk: "Патша жоспарына қош келдіңіз. Сізге ашылғандар:",
    },
  },
  emperor: {
    kicker: { ru: "ИМПЕРАТОРСКИЙ ПЛАН", en: "EMPEROR PLAN", kk: "ИМПЕРАТОР ЖОСПАРЫ" },
    title: { ru: "Без\nграниц", en: "No\nlimits", kk: "Шексіз\nмүмкіндік" },
    lead: {
      ru: "Добро пожаловать в Императорский. Теперь тебе доступно всё:",
      en: "Welcome to Emperor. Everything is open to you now:",
      kk: "Император жоспарына қош келдіңіз. Енді бәрі қолжетімді:",
    },
  },
};

const START: L10n = { ru: "Начать", en: "Let's go", kk: "Бастау" };

// Emperor's crown is a flat brand icon; at hero size it gets the same gold
// shading as the Royal crown (and no blur filter, which web draws poorly).
const EMPEROR_HERO_SVG = EMPEROR_CROWN_SVG.replace(/ filter="url\(#[^)]+\)"/, "")
  .replace('fill="#FFD857"', 'fill="url(#empGold)"')
  .replace("<defs>", '<defs><linearGradient id="empGold" x1="27" y1="10" x2="27" y2="32" gradientUnits="userSpaceOnUse"><stop stop-color="#FFF2BF"/><stop offset="0.55" stop-color="#FFD857"/><stop offset="1" stop-color="#EDA81F"/></linearGradient>');

const RAYS = 18;
const raysPath = (() => {
  // thin wedges around the centre of a 200×200 box
  let d = "";
  for (let i = 0; i < RAYS; i++) {
    const a = (i / RAYS) * Math.PI * 2;
    const w = (Math.PI / RAYS) * 0.16;
    const p = (ang: number, r: number) => `${100 + Math.cos(ang) * r} ${100 + Math.sin(ang) * r}`;
    d += `M${p(a - w * 0.4, 22)} L${p(a - w * 2.2, 90)} L${p(a + w * 2.2, 90)} L${p(a + w * 0.4, 22)} Z `;
  }
  return d;
})();

const SPARKS = [
  { x: -0.36, y: -0.18, s: 1, d: 0 },
  { x: 0.38, y: -0.26, s: 0.8, d: 380 },
  { x: -0.42, y: 0.2, s: 0.7, d: 760 },
  { x: 0.44, y: 0.14, s: 1.1, d: 220 },
  { x: -0.12, y: -0.42, s: 0.6, d: 560 },
  { x: 0.16, y: 0.38, s: 0.75, d: 940 },
];

function Spark({ x, y, s, d, box }: { x: number; y: number; s: number; d: number; box: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(
      1000 + d,
      withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(0.15, { duration: 900 })), -1, true),
    );
  }, []);
  const st = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: 0.4 + v.value * 0.6 * s }, { rotate: `${v.value * 45}deg` }] }));
  const size = rs(30);
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: box / 2 + x * box - size / 2, top: box / 2 + y * box - size / 2, width: size, height: size }, st]}
    >
      <SvgXml xml={SPARKLE0_SVG} width={size} height={size} />
    </Animated.View>
  );
}

export default function Coronation({
  tier,
  lang,
  items,
  onDone,
}: {
  tier: Tier;
  lang: Lang;
  items: Item[];
  onDone: () => void;
}) {
  const look = LOOK[tier];
  const copy = COPY[tier];
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const scroll = useRef<any>(null);
  const listY = useRef(0);
  const topPad = Platform.OS === "web" ? 40 : insets.top;
  const bottomPad = Platform.OS === "web" ? 24 : insets.bottom;
  const box = Math.min(width, 440) * 0.78; // the crown stage
  // Emperor's list starts with «Всё, что есть в Королевском» — no detail line
  const list = useMemo(() => items.filter((it) => it.title), [items]);

  // ── motion ──
  const veil = useSharedValue(0);
  const glow = useSharedValue(0);
  const rays = useSharedValue(0);
  const spin = useSharedValue(0);
  const crownY = useSharedValue(-rs(170));
  const crownS = useSharedValue(0.55);
  const ring = useSharedValue(0);
  const bob = useSharedValue(0);
  const shine = useSharedValue(-1);

  useEffect(() => {
    veil.value = withTiming(1, { duration: 320 });
    glow.value = withDelay(150, withTiming(1, { duration: 1000, easing: Easing.out(Easing.cubic) }));
    rays.value = withDelay(320, withTiming(1, { duration: 900 }));
    spin.value = withRepeat(withTiming(1, { duration: 26000, easing: Easing.linear }), -1, false);
    crownY.value = withDelay(350, withSpring(0, { damping: 9, stiffness: 120, mass: 0.9 }));
    crownS.value = withDelay(350, withSpring(1, { damping: 10, stiffness: 140 }));
    ring.value = withDelay(880, withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }));
    bob.value = withDelay(1500, withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }), -1, true));
    const ctaAt = 1900 + list.length * 260 + 400;
    shine.value = withDelay(ctaAt + 600, withRepeat(withSequence(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), withTiming(1, { duration: 1600 })), -1, false));

    const timers = [
      setTimeout(() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        playSfx("success").catch(() => {});
      }, 900),
      ...list.map((_, i) => setTimeout(() => Haptics.selectionAsync().catch(() => {}), 1900 + i * 260)),
      // the camera follows the benefits as they come in
      setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, listY.current - height * 0.42), animated: true }), 1750),
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 1900 + list.length * 260 + 200),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  // worklets run on the UI thread: plain JS helpers (rs) must be resolved here
  const BOB = rs(8), SHINE_RUN = rs(360);
  const veilSt = useAnimatedStyle(() => ({ opacity: veil.value }));
  const glowSt = useAnimatedStyle(() => ({ opacity: glow.value, transform: [{ scale: 0.4 + glow.value * 0.6 }] }));
  const raysSt = useAnimatedStyle(() => ({ opacity: rays.value * 0.55, transform: [{ rotate: `${spin.value * 360}deg` }] }));
  const crownSt = useAnimatedStyle(() => ({
    transform: [{ translateY: crownY.value + bob.value * -BOB }, { scale: crownS.value }],
  }));
  const ringSt = useAnimatedStyle(() => ({ opacity: (1 - ring.value) * 0.9, transform: [{ scale: 0.3 + ring.value * 1.5 }] }));
  const shineSt = useAnimatedStyle(() => ({ transform: [{ translateX: shine.value * SHINE_RUN }, { rotate: "18deg" }] }));

  const crownW = tier === "royal" ? box * 0.62 : box * 0.74;
  const crownH = tier === "royal" ? crownW * (163.666 / 184) : crownW * (41.9964 / 54);
  const t = (v: L10n) => pickLang(lang, v);
  const ctaAt = 1900 + list.length * 260 + 300;

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* the paywall fades back into deep night */}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#07051A" }, veilSt]} />

      <ScrollView
        ref={scroll}
        contentContainerStyle={{ paddingTop: topPad + rs(8), paddingBottom: bottomPad + rs(120), alignItems: "center" }}
        showsVerticalScrollIndicator={false}
      >
        {/* crown stage */}
        <View style={{ width: box, height: box * 0.86, alignItems: "center", justifyContent: "center" }}>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, glowSt]}>
            <Svg width="100%" height="100%" viewBox="0 0 200 172">
              <Defs>
                <RadialGradient id="coronationGlow" cx="50%" cy="52%" r="50%">
                  <Stop offset="0" stopColor={look.glow[0]} stopOpacity="0.85" />
                  <Stop offset="0.45" stopColor={look.glow[1]} stopOpacity="0.35" />
                  <Stop offset="1" stopColor={look.glow[1]} stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="200" height="172" fill="url(#coronationGlow)" />
            </Svg>
          </Animated.View>
          <Animated.View pointerEvents="none" style={[{ position: "absolute", width: box * 1.15, height: box * 1.15 }, raysSt]}>
            <Svg width="100%" height="100%" viewBox="0 0 200 200">
              <G>
                <Path d={raysPath} fill={look.rays} fillOpacity={0.3} />
              </G>
            </Svg>
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[{ position: "absolute", width: box * 0.7, height: box * 0.7, borderRadius: box, borderWidth: 2, borderColor: look.accent }, ringSt]}
          />
          {SPARKS.map((p, i) => (
            <Spark key={i} {...p} box={box} />
          ))}
          <Animated.View style={crownSt}>
            <SvgXml xml={tier === "royal" ? CROWN_SVG : EMPEROR_HERO_SVG} width={crownW} height={crownH} />
          </Animated.View>
        </View>

        {/* words */}
        <Animated.Text entering={FadeInDown.delay(1100).duration(500)} style={[st.kicker, { color: look.accent }]}>
          {t(copy.kicker)}
        </Animated.Text>
        <Animated.Text entering={ZoomIn.delay(1300).springify().damping(12)} style={st.title}>
          {t(copy.title)}
        </Animated.Text>
        <Animated.Text entering={FadeIn.delay(1650).duration(500)} style={st.lead}>
          {t(copy.lead)}
        </Animated.Text>

        {/* what just opened */}
        <View style={st.list} onLayout={(e) => { listY.current = e.nativeEvent.layout.y; }}>
          {list.map((it, i) => (
            <Animated.View
              key={it.title}
              entering={FadeInDown.delay(1900 + i * 260).duration(480).springify().damping(16)}
              style={st.item}
            >
              <LinearGradient
                colors={[look.glow[0] + "55", look.glow[1] + "22"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={st.icon}
              >
                <Ionicons name={look.icons[i] ?? "checkmark"} size={rs(19)} color={look.accent} />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={st.itemTitle}>{it.title}</Text>
                {it.detail ? <Text style={st.itemDetail}>{it.detail}</Text> : null}
              </View>
            </Animated.View>
          ))}
        </View>
      </ScrollView>

      {/* «Начать» */}
      <Animated.View entering={FadeInUp.delay(ctaAt).duration(500)} style={[st.footer, { paddingBottom: bottomPad + rs(16) }]}>
        <LinearGradient colors={["#07051A00", "#07051A"]} locations={[0, 0.5]} style={StyleSheet.absoluteFill} pointerEvents="none" />
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onDone();
          }}
          style={({ pressed }) => [st.ctaWrap, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}
        >
          <LinearGradient colors={look.cta} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.cta}>
            <Animated.View pointerEvents="none" style={[st.shine, shineSt]}>
              <LinearGradient
                colors={["#FFFFFF00", "#FFFFFFCC", "#FFFFFF00"]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
            <Text style={[st.ctaText, { color: look.ctaText }]}>{t(START)}</Text>
          </LinearGradient>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  kicker: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(12), letterSpacing: 2.2, marginTop: rs(4) },
  title: {
    fontFamily: "Geologica_900Black",
    fontSize: rs(42),
    lineHeight: rs(46),
    letterSpacing: -1,
    color: "#F0EEE9",
    textAlign: "center",
    marginTop: rs(10),
  },
  lead: {
    fontFamily: "Geologica_500Medium",
    fontSize: rs(15),
    lineHeight: rs(21),
    color: "rgba(240,238,233,0.7)",
    textAlign: "center",
    marginTop: rs(14),
    maxWidth: rs(300),
  },
  list: { alignSelf: "stretch", paddingHorizontal: rs(24), marginTop: rs(26), gap: rs(10) },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: rs(14),
    paddingVertical: rs(12),
    paddingHorizontal: rs(14),
    borderRadius: rs(20),
    backgroundColor: "rgba(240,238,233,0.05)",
  },
  icon: { width: rs(42), height: rs(42), borderRadius: rs(14), alignItems: "center", justifyContent: "center" },
  itemTitle: { fontFamily: "Geologica_700Bold", fontSize: rs(15), lineHeight: rs(19), color: "#F0EEE9" },
  itemDetail: { fontFamily: "Geologica_400Regular", fontSize: rs(13), lineHeight: rs(18), color: "rgba(240,238,233,0.6)", marginTop: rs(3) },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: rs(44), paddingHorizontal: rs(24) },
  ctaWrap: { borderRadius: rs(28), overflow: "hidden" },
  cta: { height: rs(56), borderRadius: rs(28), alignItems: "center", justifyContent: "center", overflow: "hidden" },
  shine: { position: "absolute", top: -rs(20), bottom: -rs(20), left: -rs(140), width: rs(70) },
  ctaText: { fontFamily: "Geologica_900Black", fontSize: rs(17), letterSpacing: -0.2 },
});
