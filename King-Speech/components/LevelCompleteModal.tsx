import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  cancelAnimation,
  interpolate,
  Easing,
  Keyframe,
  ZoomIn,
  FadeIn,
  FadeInDown,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Rect, SvgXml } from "react-native-svg";
import * as Haptics from "@/lib/haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import RiveAnim from "@/components/RiveAnim";
import Trophy3D from "@/components/Trophy3D";
import CoinIcon from "@/components/CoinIcon";
import NextChevron from "@/components/NextChevron";
import { useGame } from "@/context/GameContext";
import { coinsLabel } from "@/lib/subscription";
import { rs } from "@/lib/responsive";
import { useScreenMusic } from "@/lib/music";
import { pickLang, type Lang } from "@/context/LangContext";
import {
  RAYS_SVG,
  TROPHY_GLOW_SVG,
  PODIUM_SVG,
  TROPHY_SVG,
} from "@/assets/figma/victory/victorySvgs";

// ─────────────────────────────────────────────────────────────────────────────
// Level complete — Figma 510:3020 «Victory / Уровень пройден · v2».
// A violet arena: slowly turning sunburst, a gold trophy on a podium, three
// floating stars, falling confetti, a tilted white result card with a stamped
// «ПРОЙДЕНО!» sticker and a chunky gold 3D «Далее» button.
// Everything is laid out in artboard units (402×874) multiplied by `k` — real
// layout sizes, never a scale transform, so text and vectors render sharp.
// In-tree full-screen overlay (not a RN <Modal>) — see app/level/[id].tsx.
// ─────────────────────────────────────────────────────────────────────────────

const CONFETTI_RIVE = require("@/assets/rive/confetti.riv");

const ART_W = 402;
const ART_H = 874;
const INK = "#2A0A5E";
const GOLD = "#FFD857";
const GOLD_EDGE = "#C98A00";

// Confetti from the artboard: bits (12×6 slips), dots, streamers, sparkles.
const BITS: [number, number, number, string][] = [
  [40, 62, -30, "#FFD857"], [150, 96, 20, "#3DE0FF"], [330, 70, -40, "#7CFFB2"], [24, 196, -60, "#3DE0FF"],
  [352, 232, 35, "#FF4FA3"], [60, 300, -15, "#7CFFB2"], [350, 330, -70, "#FFD857"], [250, 58, -10, "#FF7A3D"],
  [190, 30, 50, "#7CFFB2"],
];
const DOTS: [number, number, string][] = [
  [100.5, 44.5, "#FF4FA3"], [376.5, 144.5, "#FF7A3D"], [304.5, 44.5, "#FFD857"], [26.5, 424.5, "#FFFFFF"], [384.5, 434.5, "#3DE0FF"],
];
// streamer: box (x, y, w, h) and its path in local coordinates
const STREAMERS: [number, number, number, number, string, string][] = [
  [66, 56, 30, 108, "M4 4C24 24 -6 44 14 64C29 79 14 94 26 104", "#FFD857"],
  [296, 136, 26, 94, "M22 4C4 22 34 36 16 54C4 66 20 80 10 90", "#3DE0FF"],
  [226, 48, 40, 48, "M4 4C24 16 14 36 36 44", "#FF4FA3"],
  [16, 286, 36, 50, "M4 4C20 16 14 36 32 46", "#7CFFB2"],
];
// sparkle: centre and size
const SPARKLES: [number, number, number][] = [[313, 263, 26], [85, 245, 18], [337, 387, 14], [66, 406, 12]];
const sparkleSvg = `<svg viewBox="0 0 26 26" xmlns="http://www.w3.org/2000/svg"><path d="M13 0C14.3 9.1 16.9 11.7 26 13C16.9 14.3 14.3 16.9 13 26C11.7 16.9 9.1 14.3 0 13C9.1 11.7 11.7 9.1 13 0Z" fill="#FFE98A"/></svg>`;
const streamerSvg = (w: number, h: number, d: string, c: string) =>
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><path d="${d}" stroke="${c}" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`;

/** loop 0→1 forever, starting part-way through so pieces don't move in step */
function useLoop(duration: number, phase: number, ease = Easing.linear) {
  const p = useSharedValue(phase);
  useEffect(() => {
    p.value = withSequence(
      withTiming(1, { duration: duration * (1 - phase), easing: ease }),
      withRepeat(withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration, easing: ease })), -1, false),
    );
    return () => cancelAnimation(p);
  }, []);
  return p;
}

/** a confetti slip or dot drifting down from above its spot, tumbling, fading at both ends */
function FallingBit({ x, y, w, h, r, color, rot, i, u }: { x: number; y: number; w: number; h: number; r: number; color: string; rot: number; i: number; u: (n: number) => number }) {
  const k = u(1);
  const dur = 3600 + ((i * 937) % 2600);
  const p = useLoop(dur, ((i * 0.37) % 1));
  const spinDir = i % 2 ? 1 : -1;
  const st = useAnimatedStyle(() => {
    const v = p.value;
    return {
      opacity: interpolate(v, [0, 0.15, 0.8, 1], [0, 1, 1, 0]),
      transform: [
        { translateY: (-70 + v * 150) * k },
        { translateX: Math.sin(v * Math.PI * 2 + i) * 10 * k },
        { rotate: `${rot + spinDir * v * 540}deg` },
        { scaleY: Math.cos(v * Math.PI * 4 + i) }, // the slip flips over as it falls
      ],
    };
  });
  return (
    <Animated.View
      style={[{ position: "absolute", left: u(x), top: u(y), width: u(w), height: u(h), borderRadius: u(r), backgroundColor: color }, st]}
    />
  );
}

/** a streamer drifting down, swinging and turning as it falls */
function Streamer({ s, i, u }: { s: (typeof STREAMERS)[number]; i: number; u: (n: number) => number }) {
  const [x, y, w, h, d, c] = s;
  const k = u(1);
  const p = useLoop(5200 + i * 800, (i * 0.29 + 0.1) % 1);
  const st = useAnimatedStyle(() => {
    const v = p.value;
    return {
      opacity: interpolate(v, [0, 0.15, 0.8, 1], [0, 1, 1, 0]),
      transform: [
        { translateY: (-90 + v * 180) * k },
        { translateX: Math.sin(v * Math.PI * 2 + i) * 12 * k },
        { rotate: `${Math.sin(v * Math.PI * 3 + i) * 24}deg` },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: "absolute", left: u(x), top: u(y), width: u(w), height: u(h) }, st]}>
      <SvgXml xml={streamerSvg(w, h, d, c)} width={u(w)} height={u(h)} />
    </Animated.View>
  );
}

/** a sparkle that twinkles and turns */
function Sparkle({ s, i, u }: { s: (typeof SPARKLES)[number]; i: number; u: (n: number) => number }) {
  const [cx, cy, size] = s;
  const p = useLoop(1800 + i * 350, (i * 0.31) % 1);
  const st = useAnimatedStyle(() => ({
    opacity: 0.35 + 0.65 * Math.abs(Math.sin(p.value * Math.PI)),
    transform: [{ rotate: `${p.value * 90}deg` }],
  }));
  return (
    <Animated.View style={[{ position: "absolute", left: u(cx - size / 2), top: u(cy - size / 2), width: u(size), height: u(size) }, st]}>
      <SvgXml xml={sparkleSvg} width={u(size)} height={u(size)} />
    </Animated.View>
  );
}

/** Flat five-point star with rounded tips (the same shape the 3D stars had). */
function roundedStarPath(): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.5 : 1;
    pts.push([50 + Math.cos(a) * r * 50, 52 + Math.sin(a) * r * 50]);
  }
  const k = 0.22;
  const lerp = (a: [number, number], b: [number, number], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  let d = "";
  pts.forEach((pt, i) => {
    const a = lerp(pt, pts[(i + 9) % 10], k), b = lerp(pt, pts[(i + 1) % 10], k);
    d += `${i ? "L" : "M"}${a[0].toFixed(2)} ${a[1].toFixed(2)}Q${pt[0].toFixed(2)} ${pt[1].toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)}`;
  });
  return d + "Z";
}
const STAR_PATH = roundedStarPath();
const flatStarSvg = (fill: string) => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="${STAR_PATH}" fill="${fill}"/></svg>`;
const FLAT_STAR_ON = flatStarSvg("#FFCF34");
const FLAT_STAR_OFF = flatStarSvg("#5A2BC4");

/**
 * The trophy's shadow: the light is behind the trophy (the sunburst), so the
 * shadow falls from the base TOWARDS the viewer — narrow at the base, widening
 * hard with perspective down to the bottom edge, and fading as it comes near.
 * Soft edges: seven stacked faint fans, each a little wider.
 */
function TrophyShadow({ u }: { u: (n: number) => number }) {
  const cx = 201, top = 420, bottom = ART_H;
  const fan = (topHalf: number, botHalf: number) =>
    `M${cx - topHalf} ${top}L${cx + topHalf} ${top}L${cx + botHalf} ${bottom}L${cx - botHalf} ${bottom}Z`;
  const xml = `<svg viewBox="0 0 ${ART_W} ${ART_H}" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="sh" x1="0" y1="${top}" x2="0" y2="${bottom}" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#07010F" stop-opacity="0.75"/>
<stop offset="0.45" stop-color="#07010F" stop-opacity="0.35"/>
<stop offset="1" stop-color="#07010F" stop-opacity="0"/>
</linearGradient>
<radialGradient id="contact" cx="${cx}" cy="${top + 4}" r="58" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 ${top + 4}) scale(1 0.28) translate(0 -${top + 4})">
<stop offset="0" stop-color="#07010F" stop-opacity="0.8"/>
<stop offset="1" stop-color="#07010F" stop-opacity="0"/>
</radialGradient>
</defs>
${Array.from({ length: 7 }, (_, i) => `<path d="${fan(40 + i * 4, 190 + i * 22)}" fill="url(#sh)" opacity="0.3"/>`).join("")}
<ellipse cx="${cx}" cy="${top + 4}" rx="58" ry="16" fill="url(#contact)"/>
</svg>`;
  return (
    <Animated.View entering={FadeIn.delay(2900).duration(700)} style={StyleSheet.absoluteFill} pointerEvents="none">
      <SvgXml xml={xml} width={u(ART_W)} height={u(ART_H)} />
    </Animated.View>
  );
}

/** one of the three stars: pops in, then floats and rocks. Flat 2D, no glow. */
function Star({ on, big, rot, delay, i, u }: { on: boolean; big?: boolean; rot: number; delay: number; i: number; u: (n: number) => number }) {
  const w = big ? 72 : 54;
  const h = big ? 70 : 52;
  const k = u(1);
  const p = useLoop(2400 + i * 300, (i * 0.33) % 1, Easing.inOut(Easing.sin));
  const float = useAnimatedStyle(() => ({
    transform: [
      { translateY: Math.sin(p.value * Math.PI * 2) * 4 * k },
      { rotate: `${rot + Math.sin(p.value * Math.PI * 2 + 0.8) * (on ? 7 : 4)}deg` },
    ],
  }));
  return (
    <Animated.View entering={ZoomIn.delay(delay).springify().damping(8)}>
      <Animated.View style={[{ width: u(w), height: u(w), marginTop: -u((w - h) / 2) }, float]}>
        <SvgXml xml={on ? FLAT_STAR_ON : FLAT_STAR_OFF} width={u(w)} height={u(w)} />
      </Animated.View>
    </Animated.View>
  );
}

/** the sticker slams down like a stamp: big and skewed → overshoot → settles */
const STAMP_IN = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 2.3 }, { rotate: "-16deg" }] },
  55: { opacity: 1, transform: [{ scale: 0.88 }, { rotate: "2deg" }], easing: Easing.in(Easing.quad) },
  78: { opacity: 1, transform: [{ scale: 1.06 }, { rotate: "-1deg" }] },
  100: { opacity: 1, transform: [{ scale: 1 }, { rotate: "0deg" }], easing: Easing.out(Easing.quad) },
})
  .duration(620)
  .delay(1000);

export interface LevelCompleteModalProps {
  visible: boolean;
  levelTitle: string;
  xpEarned: number;
  avgScore: number;
  bestScore: number;
  durationSec: number;
  hasNext: boolean;
  onNext: () => void;
  onMap: () => void;
  onClose: () => void;
  colors?: unknown;
  isDark?: boolean;
  t: (key: any) => string;
  lang: Lang;
}

export default function LevelCompleteModal(props: LevelCompleteModalProps) {
  if (!props.visible) return null;
  return <VictoryScreen {...props} />;
}

// coins earned fly from the trophy into the balance pill (top right)
const COIN_N = 8;
const PILL = { x: 286, y: 58, w: 96, h: 34 };
const PILL_COIN: [number, number] = [PILL.x + 19, PILL.y + PILL.h / 2];

function VictoryScreen({ bestScore, durationSec, xpEarned, onNext, onMap, t, lang }: LevelCompleteModalProps) {
  const { coins: balance } = useGame();
  useScreenMusic("victory");
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();

  // artboard → screen: uniform fit, centred; u() turns artboard units into points
  const k = Math.min(W / ART_W, H / ART_H);
  const u = (n: number) => n * k;
  const offX = (W - ART_W * k) / 2;
  const offY = (H - ART_H * k) / 2;

  // the sunburst turns very slowly; the sticker gives a little wiggle now and then
  const spin = useSharedValue(0);
  const wiggle = useSharedValue(0);
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    spin.value = withRepeat(withTiming(360, { duration: 90000, easing: Easing.linear }), -1, false);
    wiggle.value = withDelay(
      2200,
      withRepeat(
        withSequence(
          withTiming(5, { duration: 110 }),
          withTiming(-5, { duration: 140 }),
          withTiming(3, { duration: 120 }),
          withTiming(0, { duration: 120 }),
          withTiming(0, { duration: 2800 }),
        ),
        -1,
        false,
      ),
    );
    return () => { cancelAnimation(spin); cancelAnimation(wiggle); };
  }, []);
  // balance counter: starts at what the player had before this level and
  // ticks up as each coin lands (the reward is already in the wallet)
  const earned = Math.max(0, Math.round(xpEarned || 0));
  const [landed, setLanded] = useState(0);
  const shownBalance = Math.max(0, balance - earned) + Math.round((earned * landed) / COIN_N);
  const bump = useSharedValue(0);
  const onCoin = () => {
    setLanded((n) => Math.min(COIN_N, n + 1));
    bump.value = withSequence(withTiming(1, { duration: 70 }), withTiming(0, { duration: 220 }));
    Haptics.selectionAsync().catch(() => {});
  };
  // the pill is only there while coins are being credited: it slides in just
  // before the first coin leaves and slides away a moment after the last lands
  const pillVis = useSharedValue(0);
  useEffect(() => {
    if (earned <= 0) return;
    const id = setTimeout(() => { pillVis.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) }); }, 1450);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (landed < COIN_N) return;
    const id = setTimeout(() => { pillVis.value = withTiming(0, { duration: 380, easing: Easing.in(Easing.cubic) }); }, 1300);
    return () => clearTimeout(id);
  }, [landed]);
  const pillShow = useAnimatedStyle(() => ({ opacity: pillVis.value, transform: [{ translateY: (1 - pillVis.value) * -14 * k }] }));
  const pillBump = useAnimatedStyle(() => ({ transform: [{ translateY: -bump.value * 3 * k }] }));
  const pillGlow = useAnimatedStyle(() => ({ opacity: bump.value }));
  const raysSpin = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const [badgeSize, setBadgeSize] = useState<{ w: number; h: number } | null>(null);
  const badgeWiggle = useAnimatedStyle(() => ({ transform: [{ rotate: `${-3 + wiggle.value}deg` }] }));

  const score = Math.max(0, Math.min(10, bestScore || 0));
  const scoreStr = Number.isInteger(score) ? String(score) : score.toFixed(1);
  const secs = Math.max(1, Math.round(durationSec || 0));
  const timeStr = durationSec > 0 ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : "—";
  const stars = score >= 9 ? 3 : score >= 7 ? 2 : 1;
  const verdict =
    score >= 9.5
      ? pickLang(lang, { ru: "ИДЕАЛЬНО!", en: "PERFECT!", kk: "МІНСІЗ!" })
      : score >= 8
        ? pickLang(lang, { ru: "ОТЛИЧНО!", en: "GREAT!", kk: "КЕРЕМЕТ!" })
        : score >= 6
          ? pickLang(lang, { ru: "ХОРОШО!", en: "GOOD!", kk: "ЖАҚСЫ!" })
          : pickLang(lang, { ru: "ПРОЙДЕНО!", en: "PASSED!", kk: "ӨТІЛДІ!" });

  const at = (x: number, y: number) => ({ position: "absolute" as const, left: u(x), top: u(y) });
  // the result card and its sticker sit a little smaller than in the artboard
  const uc = (n: number) => u(n * 0.86);
  const atc = (x: number, y: number) => ({ position: "absolute" as const, left: uc(x), top: uc(y) });
  const ub = (n: number) => u(n * 0.85);
  const title = t("levelComplete");
  // two explicit lines, each drawn twice (solid purple drop + white face with
  // glow) from the same single-line layout, so the two copies can't wrap
  // differently; padding leaves room for the glow (iOS clips it to the box)
  const sp = title.indexOf(" ");
  const titleLines = sp > 0 ? [title.slice(0, sp), title.slice(sp + 1)] : [title];
  const GX = 24, GY = 22;
  const titleText = {
    paddingHorizontal: u(GX),
    paddingVertical: u(GY),
    fontFamily: "Geologica_900Black",
    fontSize: u(46),
    lineHeight: u(46),
    letterSpacing: u(-0.7),
    textAlign: "center" as const,
  };

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: "#0F0420" }]}>
      <LinearGradient colors={["#2B0C4C", "#1B0736", "#0F0420"]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />

      <View style={{ position: "absolute", left: offX, top: offY, width: u(ART_W), height: u(ART_H) }}>
        {/* Background · sunburst, glow, swoosh */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Animated.View style={[{ ...at(-899, -770), width: u(2200), height: u(2200) }, raysSpin]}>
            <SvgXml xml={RAYS_SVG} width={u(2200)} height={u(2200)} />
          </Animated.View>
          <View style={at(31, 190)}>
            <SvgXml xml={TROPHY_GLOW_SVG} width={u(340)} height={u(340)} />
          </View>
          {/* No dark swoosh: the rays run over the whole screen (Dec 2026). */}
          <TrophyShadow u={u} />
        </View>

        {/* Confetti · falling, tumbling, swinging, twinkling */}
        <Animated.View entering={FadeIn.duration(600)} style={StyleSheet.absoluteFill} pointerEvents="none">
          {BITS.map(([x, y, rot, c], i) => (
            <FallingBit key={`b${i}`} x={x} y={y} w={12} h={6} r={1.5} color={c} rot={rot} i={i} u={u} />
          ))}
          {DOTS.map(([cx, cy, c], i) => (
            <FallingBit key={`d${i}`} x={cx - 4.5} y={cy - 4.5} w={9} h={9} r={4.5} color={c} rot={0} i={i + 20} u={u} />
          ))}
          {STREAMERS.map((s, i) => <Streamer key={`s${i}`} s={s} i={i} u={u} />)}
          {SPARKLES.map((s, i) => <Sparkle key={`k${i}`} s={s} i={i} u={u} />)}
        </Animated.View>
      </View>

      {/* Confetti burst (Rive) — under the title */}
      <View
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: Math.max(rs(210), insets.top + rs(180)), overflow: "hidden" }}
        pointerEvents="none"
      >
        <RiveAnim
          source={CONFETTI_RIVE}
          autoplay
          fit="cover"
          style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: rs(360), backgroundColor: "transparent", transform: [{ scale: 1.19 }] }}
        />
      </View>

      <View style={{ position: "absolute", left: offX, top: offY, width: u(ART_W), height: u(ART_H) }}>
        {/* Title · «Уровень пройден!», tilted, glow + solid purple drop */}
        <Animated.View
          entering={ZoomIn.springify().damping(11)}
          style={{ ...at(0, 74.37), width: u(402), height: u(133.2), alignItems: "center", justifyContent: "center" }}
        >
          <View style={{ transform: [{ rotate: "-5deg" }], alignItems: "center" }}>
            {titleLines.map((line, i) => (
              <View key={i} style={{ marginTop: i ? -u(GY * 2) : 0 }}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[titleText, { position: "absolute", left: 0, top: u(5), color: "#4A12B8" }]}>{line}</Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={[
                    titleText,
                    { color: "#FFFFFF", textShadowColor: "rgba(255,217,255,0.7)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: u(22) },
                  ]}
                >
                  {line}
                </Text>
              </View>
            ))}
          </View>
        </Animated.View>

        {/* Stars — flat 2D, rounded tips, no glow (design edits, Dec 2026) */}
        <View style={at(96, 535)}>
          <Star on={stars >= 1} rot={-10} delay={500} i={0} u={u} />
        </View>
        <View style={at(165, 508)}>
          <Star on={stars >= 2} big rot={0} delay={640} i={1} u={u} />
        </View>
        <View style={at(252, 535)}>
          <Star on={stars >= 3} rot={10} delay={780} i={2} u={u} />
        </View>

        {/* Trophy · 3D model spinning on its base, then rising into the centre,
            and the three 3D stars under it (the flat trophy + podium stay as the fallback) */}
        <Animated.View entering={FadeIn.delay(150).duration(400)} style={{ position: "absolute", left: 0, top: 0, width: u(ART_W), height: u(ART_H) }} pointerEvents="box-none">
          <Trophy3D
            style={{ width: u(ART_W), height: u(ART_H) }}
            k={k}
            art={[ART_W, ART_H]}
            trophyRect={[31, 200, 340, 340]}
            delayMs={150}
            onFail={() => setLanded(COIN_N)}
            coins={earned > 0 ? { from: [201, 330], to: PILL_COIN, count: COIN_N, at: 1.7, r: 13, onArrive: onCoin } : undefined}
            fallback={
              <>
                <View style={{ position: "absolute", left: u(70), top: u(234) }}>
                  <SvgXml xml={PODIUM_SVG} width={u(200)} height={u(92)} />
                </View>
                <View style={{ position: "absolute", left: u(75), top: u(36) }}>
                  <SvgXml xml={TROPHY_SVG} width={u(190)} height={u(210)} />
                </View>
              </>
            }
          />
        </Animated.View>

        {/* Result card · tilted white ticket with a solid purple underside */}
        <Animated.View
          entering={FadeInDown.delay(750).duration(450)}
          style={{ ...at(29.3, 602.31), width: u(343.4), height: u(129.5), alignItems: "center", justifyContent: "center" }}
        >
          <View style={{ width: uc(338), height: uc(120), transform: [{ rotate: "-3deg" }] }}>
            {/* Drawn as vector shapes: a rotated native view with rounded
                corners showed jagged (aliased) ends on iOS. */}
            <Svg width={uc(338)} height={uc(120)} style={StyleSheet.absoluteFill}>
              <Rect x={0} y={uc(8)} width={uc(338)} height={uc(112)} rx={uc(30)} fill="#1A0548" />
              <Rect x={0} y={0} width={uc(338)} height={uc(112)} rx={uc(30)} fill="#FFFFFF" />
            </Svg>
            <View style={{ position: "absolute", left: 0, top: 0, width: uc(338), height: uc(112) }}>
              <Text style={[s.label, { ...atc(28, 28), fontSize: uc(11), letterSpacing: uc(1.1) }]}>{pickLang(lang, { ru: "ОЦЕНКА", en: "SCORE", kk: "БАҒА" })}</Text>
              <View style={{ ...atc(26, 42), flexDirection: "row", alignItems: "baseline" }}>
                <Text style={[s.value, { fontSize: uc(46), letterSpacing: uc(-0.92) }]}>{scoreStr}</Text>
                <Text style={[s.outOf, { fontSize: uc(18), marginLeft: uc(4) }]}>/10</Text>
              </View>
              <View style={{ ...atc(168, 26), width: uc(2), height: uc(62), borderRadius: 1, backgroundColor: "rgba(42,10,94,0.1)" }} />
              <Text style={[s.label, { ...atc(194, 28), fontSize: uc(11), letterSpacing: uc(1.1) }]}>{pickLang(lang, { ru: "ВРЕМЯ", en: "TIME", kk: "УАҚЫТ" })}</Text>
              <Text style={[s.value, { ...atc(192, 42), fontSize: uc(46), letterSpacing: uc(-0.92) }]}>{timeStr}</Text>
            </View>
          </View>
        </Animated.View>

        {/* «ПРОЙДЕНО!» sticker — stamped onto the card's top edge, wiggles now and then */}
        <View
          style={{ ...at(101, 597), width: u(200), height: u(42.75), alignItems: "center", justifyContent: "center" }}
          pointerEvents="none"
        >
          <Animated.View entering={STAMP_IN}>
            <Animated.View style={badgeWiggle}>
              {/* vector pill (crisp edges while it wiggles), sized to the text */}
              {badgeSize ? (
                <Svg width={badgeSize.w} height={badgeSize.h + ub(3)} style={{ position: "absolute", left: 0, top: 0 }}>
                  <Rect x={0} y={ub(3)} width={badgeSize.w} height={badgeSize.h} rx={ub(16)} fill={GOLD_EDGE} />
                  <Rect x={ub(1.5)} y={ub(1.5)} width={badgeSize.w - ub(3)} height={badgeSize.h - ub(3)} rx={ub(14.5)} fill={GOLD} stroke="#FFFFFF" strokeWidth={ub(3)} />
                </Svg>
              ) : null}
              <View
                onLayout={(e) => {
                  const { width, height } = e.nativeEvent.layout;
                  if (!badgeSize || Math.abs(badgeSize.w - width) > 0.5 || Math.abs(badgeSize.h - height) > 0.5) setBadgeSize({ w: width, h: height });
                }}
                style={{ paddingHorizontal: ub(16), paddingVertical: ub(7), opacity: badgeSize ? 1 : 0 }}
              >
                <Text style={[s.badgeText, { fontSize: ub(13), letterSpacing: ub(0.78) }]}>{verdict}</Text>
              </View>
            </Animated.View>
          </Animated.View>
        </View>

        {/* CTA · gold 3D button: the face presses down onto its edge */}
        <Animated.View entering={FadeInDown.delay(1150).duration(450)} style={{ ...at(56, 758), width: u(290), height: u(58) }}>
          <Pressable onPress={onNext} style={{ flex: 1 }}>
            {({ pressed }) => (
              <>
                <View
                  style={{
                    position: "absolute", left: 0, right: 0, top: u(5), height: u(52), borderRadius: u(26), backgroundColor: GOLD_EDGE,
                    shadowColor: "#140040", shadowOffset: { width: 0, height: u(14) }, shadowOpacity: 0.5, shadowRadius: u(12), elevation: 10,
                  }}
                />
                <View
                  style={{
                    height: u(52), borderRadius: u(26), overflow: "hidden", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: u(8), paddingHorizontal: u(24), elevation: 11,
                    transform: [{ translateY: pressed ? u(4) : 0 }],
                  }}
                >
                  <LinearGradient colors={["#FFE27A", "#FFC92E"]} style={StyleSheet.absoluteFill} />
                  <View style={{ position: "absolute", left: u(14), right: u(14), top: 0, height: u(2), borderRadius: 1, backgroundColor: "rgba(255,255,255,0.6)" }} />
                  <Text numberOfLines={1} style={[s.ctaText, { fontSize: u(17) }]}>{pickLang(lang, { ru: "Далее", en: "Next", kk: "Келесі" })}</Text>
                  <NextChevron size={u(16)} color={INK} />
                </View>
              </>
            )}
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeIn.delay(1400)} style={{ position: "absolute", left: 0, right: 0, top: u(830), alignItems: "center" }}>
          <Pressable onPress={onMap} hitSlop={12} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
            <Text style={[s.exit, { fontSize: u(15) }]}>{pickLang(lang, { ru: "Выход", en: "Exit", kk: "Шығу" })}</Text>
          </Pressable>
        </Animated.View>

        {/* Balance pill — the coins fly in here and the number ticks up */}
        <Animated.View style={[{ ...at(PILL.x, PILL.y), width: u(PILL.w), height: u(PILL.h) }, pillShow]} pointerEvents="none">
          <Animated.View style={[{ flex: 1 }, pillBump]}>
            <Animated.View
              style={[{ position: "absolute", left: -u(6), right: -u(6), top: -u(6), bottom: -u(6), borderRadius: u(24), backgroundColor: "rgba(255,207,52,0.28)" }, pillGlow]}
            />
            <View
              style={{
                flex: 1, flexDirection: "row", alignItems: "center", borderRadius: u(17), paddingLeft: u(8), paddingRight: u(12),
                backgroundColor: "rgba(20,4,56,0.55)", borderWidth: 1.5, borderColor: "rgba(255,207,52,0.35)",
              }}
            >
              <CoinIcon size={u(22)} color="#FFCF34" />
              <Text style={[s.balance, { fontSize: u(16), marginLeft: u(7) }]} numberOfLines={1}>{coinsLabel(shownBalance)}</Text>
            </View>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontFamily: "Geologica_700Bold", color: "rgba(42,10,94,0.5)" },
  value: { fontFamily: "Geologica_900Black", color: INK },
  outOf: { fontFamily: "Geologica_700Bold", color: "rgba(42,10,94,0.4)" },
  badgeText: { fontFamily: "Geologica_900Black", color: INK },
  ctaText: { fontFamily: "Geologica_800ExtraBold", color: INK },
  balance: { fontFamily: "Geologica_900Black", color: "#FFFFFF", fontVariant: ["tabular-nums"] },
  exit: { fontFamily: "Geologica_700Bold", color: "rgba(255,255,255,0.6)" },
});
