// What Royal opens — told as four tiny animated scenes in one stage card,
// one after another (~3.4 s each), with a caption and progress dots.
// Tap the card to skip ahead. Every scene remounts on show, so its motion
// starts from zero; all motion runs on the UI thread (Reanimated).
//   a · Oscar v6.7 review — a voice line draws in, markers pop, «э-э» is struck, the score counts up
//   b · theme catalog — locks pop off the tiles one by one
//   c · no ads — the ad banner is crossed out and collapses away
//   d · the whole path — level nodes light up along a winding road, 67 modules
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { rs } from "@/lib/responsive";
import { pickLang, type Lang } from "@/context/LangContext";

// Neutral palette: black / greys / white + ONE violet accent family.
// Red is reserved for the single «wobble» (error) marker.
const VIOLET = "#7B3FF2";
const VIOLET_MID = "#9468FB";
const VIOLET_SOFT = "#C9B2FF";
const RED = "#FF5A6E";
const INK = "#FFFFFF";
const GREY = "rgba(255,255,255,0.56)";
const GLASS = "rgba(255,255,255,0.07)";
const NIGHT = "#0A090E";

export const SCENE_MS = 3400;

type L10n = { ru: string; en: string; kk: string };
const CAPTIONS: { title: L10n; sub: L10n }[] = [
  {
    title: { ru: "Разбор Oscar v6.7", en: "Oscar v6.7 review", kk: "Oscar v6.7 талдауы" },
    sub: {
      ru: "Каждая пауза, дрожь в голосе и «э-э» — на ладони",
      en: "Every pause, wobble and filler word at a glance",
      kk: "Әр үзіліс, дауыс дірілі мен «ә-ә» — алақандағыдай",
    },
  },
  {
    title: { ru: "Каталог тем открыт", en: "The theme catalog is open", kk: "Тақырыптар каталогы ашық" },
    sub: { ru: "Выбирай любую тему для речи", en: "Pick any topic for your speech", kk: "Сөзге кез келген тақырыпты таңда" },
  },
  {
    title: { ru: "Больше никакой рекламы", en: "No more ads", kk: "Енді жарнама жоқ" },
    sub: { ru: "Только ты и сцена — ничего лишнего", en: "Just you and the stage — nothing else", kk: "Тек сен және сахна — артық ештеңе жоқ" },
  },
  {
    title: { ru: "Весь путь открыт", en: "The whole path is open", kk: "Бүкіл жол ашық" },
    sub: {
      ru: "Все 67 модулей — учиться легче и полезнее",
      en: "All 67 modules — learning gets easier and more useful",
      kk: "Барлық 67 модуль — оқу жеңіл әрі пайдалы",
    },
  },
];

// ───────────────────────── helpers ─────────────────────────

/** 0 → 1 after `delay` (timing or spring). */
function useEnter(delay: number, spring = false, duration = 420) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(delay, spring ? withSpring(1, { damping: 11, stiffness: 170 }) : withTiming(1, { duration, easing: Easing.out(Easing.cubic) }));
    return () => cancelAnimation(v);
  }, []);
  return v;
}

/** A number that counts from 0 to `to` after `delay` (JS side, ~30 fps). */
function useCount(to: number, delay: number, duration: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let iv: ReturnType<typeof setInterval> | undefined;
    const t = setTimeout(() => {
      const t0 = Date.now();
      iv = setInterval(() => {
        const k = Math.min(1, (Date.now() - t0) / duration);
        setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
        if (k >= 1 && iv) clearInterval(iv);
      }, 33);
    }, delay);
    return () => {
      clearTimeout(t);
      if (iv) clearInterval(iv);
    };
  }, []);
  return n;
}

/** A chip that springs in (scale from 0, slight rise). */
function Pop({ delay, style, children }: { delay: number; style?: any; children: React.ReactNode }) {
  const v = useEnter(delay, true);
  const st = useAnimatedStyle(() => ({ opacity: Math.min(1, v.value * 1.6), transform: [{ translateY: (1 - v.value) * 6 }, { scale: 0.3 + v.value * 0.7 }] }));
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
}

// ───────────────────────── a · Oscar review ─────────────────────────

const BARS = 30;
// a hand-tuned speech envelope: loud start, a «quiet» dip, a pause gap, a shaky spot
const AMPS = [
  0.35, 0.6, 0.85, 0.7, 0.95, 0.55, 0.28, 0.22, 0.26, 0.2, 0.62, 0.8, 0.06, 0.05, 0.06,
  0.7, 0.9, 0.65, 0.8, 0.5, 0.92, 0.38, 0.88, 0.3, 0.75, 0.6, 0.85, 0.45, 0.7, 0.4,
];
const QUIET = [6, 9];
const PAUSE = [12, 14];
const SHAKY = [21, 23];

function WaveBar({ i, h, w, color }: { i: number; h: number; w: number; color: string }) {
  const v = useEnter(120 + i * 36, false, 260);
  const st = useAnimatedStyle(() => ({ opacity: 0.25 + v.value * 0.75, transform: [{ scaleY: 0.08 + v.value * 0.92 }] }));
  return <Animated.View style={[{ width: w, height: h, borderRadius: w, backgroundColor: color }, st]} />;
}

function SceneReview({ W, H, lang }: { W: number; H: number; lang: Lang }) {
  const t = (v: L10n) => pickLang(lang, v);
  const score = useCount(87, 2000, 1000);
  const waveW = W;
  const gap = rs(3);
  const barW = (waveW - gap * (BARS - 1)) / BARS;
  const waveH = H * 0.38;
  const waveTop = H * 0.3;
  const xOf = (i: number) => i * (barW + gap) + barW / 2;

  const head = useEnter(1250, false, 1);
  const PLAY = waveW;
  const playhead = useSharedValue(0);
  useEffect(() => {
    playhead.value = withDelay(120, withTiming(1, { duration: BARS * 36 + 260, easing: Easing.linear }));
  }, []);
  const headSt = useAnimatedStyle(() => ({ opacity: 1 - head.value, transform: [{ translateX: playhead.value * PLAY }] }));

  // «э-э» gets struck through, then fades back
  const strike = useEnter(2050, false, 320);
  const fade = useEnter(2500, false, 400);
  const STRIKE_W = rs(54);
  const strikeSt = useAnimatedStyle(() => ({ width: strike.value * STRIKE_W }));
  const chipSt = useAnimatedStyle(() => ({ opacity: 1 - fade.value * 0.3, transform: [{ scale: 1 - fade.value * 0.08 }] }));

  const colorOf = (i: number) =>
    i >= SHAKY[0] && i <= SHAKY[1] ? RED : i >= QUIET[0] && i <= QUIET[1] ? "rgba(255,255,255,0.3)" : "#E9E6F2";

  return (
    <View style={{ width: W, height: H }}>
      {/* header: Oscar badge + score */}
      <View style={sa.head}>
        <View style={sa.badge}>
          <View style={sa.badgeDot} />
          <Text style={sa.badgeText}>OSCAR v6.7</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "baseline" }}>
          <Text style={sa.score}>{score}</Text>
          <Text style={sa.scoreOf}>/100</Text>
        </View>
      </View>

      {/* voice line */}
      <View style={{ position: "absolute", left: 0, top: waveTop, width: waveW, height: waveH, flexDirection: "row", alignItems: "center", gap }}>
        {AMPS.map((a, i) => (
          <WaveBar key={i} i={i} h={Math.max(barW, a * waveH)} w={barW} color={colorOf(i)} />
        ))}
      </View>
      <Animated.View style={[sa.playhead, { top: waveTop - rs(6), height: waveH + rs(12) }, headSt]} />

      {/* markers */}
      <Pop delay={900} style={[sa.markerWrap, { left: xOf((QUIET[0] + QUIET[1]) / 2) - rs(30), top: waveTop - rs(30) }]}>
        <View style={[sa.marker, { backgroundColor: "#2A2733" }]}>
          <Text style={[sa.markerText, { color: INK }]}>{t({ ru: "тише", en: "quiet", kk: "ақырын" })}</Text>
        </View>
      </Pop>
      <Pop delay={1150} style={[sa.markerWrap, { left: xOf(13) - rs(30), top: waveTop + waveH - rs(4) }]}>
        <View style={[sa.marker, { backgroundColor: "#2A2733" }]}>
          <Text style={[sa.markerText, { color: INK }]}>{t({ ru: "пауза", en: "pause", kk: "үзіліс" })}</Text>
        </View>
      </Pop>
      <Pop delay={1450} style={[sa.markerWrap, { left: xOf(22) - rs(30), top: waveTop - rs(30) }]}>
        <View style={[sa.marker, { backgroundColor: RED }]}>
          <View style={sa.redDot} />
          <Text style={[sa.markerText, { color: "#FFFFFF" }]}>{t({ ru: "дрогнул", en: "wobble", kk: "дірілдеді" })}</Text>
        </View>
      </Pop>

      {/* filler word, struck */}
      <Pop delay={1750} style={[sa.fillerRow]}>
        <Animated.View style={[sa.filler, chipSt]}>
          <Text style={sa.fillerText}>{t({ ru: "э-э", en: "uh", kk: "ә-ә" })}</Text>
          <Animated.View style={[sa.strike, strikeSt]} />
        </Animated.View>
        <Text style={sa.fillerNote}>{t({ ru: "слово-паразит", en: "filler word", kk: "паразит сөз" })}</Text>
      </Pop>
    </View>
  );
}

const sa = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  badge: { flexDirection: "row", alignItems: "center", gap: rs(6), backgroundColor: GLASS, paddingHorizontal: rs(10), paddingVertical: rs(5), borderRadius: rs(20) },
  badgeDot: { width: rs(7), height: rs(7), borderRadius: rs(4), backgroundColor: VIOLET_MID },
  badgeText: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(11), letterSpacing: 1.2, color: INK },
  score: { fontFamily: "Geologica_900Black", fontSize: rs(28), color: INK, letterSpacing: -0.5 },
  scoreOf: { fontFamily: "Geologica_600SemiBold", fontSize: rs(12), color: GREY, marginLeft: rs(2) },
  playhead: { position: "absolute", left: -rs(1.5), width: rs(3), borderRadius: rs(2), backgroundColor: VIOLET_SOFT },
  markerWrap: { position: "absolute", width: rs(60), alignItems: "center" },
  marker: { flexDirection: "row", alignItems: "center", gap: rs(4), paddingHorizontal: rs(9), paddingVertical: rs(4), borderRadius: rs(12) },
  markerText: { fontFamily: "Geologica_700Bold", fontSize: rs(11) },
  redDot: { width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: "#FFFFFF" },
  fillerRow: { position: "absolute", left: 0, bottom: 0, flexDirection: "row", alignItems: "center", gap: rs(10) },
  filler: { width: rs(62), height: rs(30), borderRadius: rs(15), backgroundColor: GLASS, alignItems: "center", justifyContent: "center" },
  fillerText: { fontFamily: "Geologica_700Bold", fontSize: rs(14), color: INK },
  strike: { position: "absolute", left: rs(4), top: rs(14), height: rs(3), borderRadius: rs(2), backgroundColor: VIOLET_SOFT },
  fillerNote: { fontFamily: "Geologica_500Medium", fontSize: rs(12), color: GREY },
});

// ───────────────────────── b · theme catalog ─────────────────────────

// one family: the disc on each theme card is violet, lilac or white in turn
const TILE_COLORS = [VIOLET_MID, "#FFFFFF", VIOLET_SOFT, VIOLET_MID, VIOLET_SOFT, "#FFFFFF", VIOLET_MID, VIOLET_SOFT, "#FFFFFF", VIOLET_SOFT, VIOLET_MID, "#FFFFFF"];

function Lock({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 10 V7.5 a5 5 0 0 1 10 0 V10 h-2.6 V7.5 a2.4 2.4 0 0 0 -4.8 0 V10 Z" fill="#FFFFFF" />
      <Rect x="4.5" y="10" width="15" height="11" rx="3.2" fill="#FFFFFF" />
      <Circle cx="12" cy="15.5" r="1.8" fill={NIGHT} />
    </Svg>
  );
}

function Tile({ i, size, color }: { i: number; size: number; color: string }) {
  const at = 250 + i * 190;
  const open = useEnter(at, false, 360);
  const bump = useSharedValue(1);
  useEffect(() => {
    bump.value = withDelay(at, withSequence(withTiming(1.1, { duration: 160 }), withSpring(1, { damping: 8, stiffness: 220 })));
  }, []);
  const LIFT = size * 0.45;
  const tileSt = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));
  const shadeSt = useAnimatedStyle(() => ({ opacity: 1 - open.value }));
  const lockSt = useAnimatedStyle(() => ({
    opacity: 1 - open.value,
    transform: [{ translateY: -open.value * LIFT }, { scale: 1 + open.value * 0.5 }, { rotate: `${(open.value * -18).toFixed(3)}deg` }],
  }));
  const r = size * 0.26;
  return (
    <Animated.View style={[{ width: size, height: size, borderRadius: r }, tileSt]}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: r, backgroundColor: "#211E2A", overflow: "hidden" }]}>
        <LinearGradient colors={["rgba(255,255,255,0.12)", "rgba(255,255,255,0)"]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: size * 0.55 }} />
        {/* a flat «theme card» glyph: a disc and two text bars */}
        <View style={{ position: "absolute", left: size * 0.16, top: size * 0.16, width: size * 0.3, height: size * 0.3, borderRadius: size, backgroundColor: color }} />
        <View style={{ position: "absolute", left: size * 0.16, top: size * 0.58, width: size * 0.62, height: size * 0.09, borderRadius: size, backgroundColor: "rgba(255,255,255,0.7)" }} />
        <View style={{ position: "absolute", left: size * 0.16, top: size * 0.73, width: size * 0.4, height: size * 0.09, borderRadius: size, backgroundColor: "rgba(255,255,255,0.3)" }} />
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: r, backgroundColor: "#121017" }, shadeSt]} />
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }, lockSt]}>
        <Lock size={size * 0.42} />
      </Animated.View>
    </Animated.View>
  );
}

function SceneThemes({ W, H }: { W: number; H: number }) {
  const cols = 4, rows = 3;
  const gap = rs(10);
  const size = Math.min((W - gap * (cols - 1)) / cols, (H - gap * (rows - 1)) / rows);
  return (
    <View style={{ width: W, height: H, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: size * cols + gap * (cols - 1), flexDirection: "row", flexWrap: "wrap", gap }}>
        {TILE_COLORS.map((c, i) => (
          <Tile key={i} i={i} size={size} color={c} />
        ))}
      </View>
    </View>
  );
}

// ───────────────────────── c · no ads ─────────────────────────

function Line({ w, o = 0.18 }: { w: number | `${number}%`; o?: number }) {
  return <View style={{ width: w, height: rs(8), borderRadius: rs(4), backgroundColor: `rgba(255,255,255,${o})`, marginTop: rs(8) }} />;
}

function SceneNoAds({ W, H, lang }: { W: number; H: number; lang: Lang }) {
  const t = (v: L10n) => pickLang(lang, v);
  const phoneW = Math.min(W * 0.62, rs(200));
  const bannerH = rs(64);
  const bannerGap = rs(12); // rs() is plain JS — never call it inside a worklet (native crash)
  const crossA = useEnter(500, false, 260);
  const crossB = useEnter(720, false, 260);
  const gone = useEnter(1350, false, 520);
  const BAR = phoneW * 0.95;
  const aSt = useAnimatedStyle(() => ({ width: crossA.value * BAR }));
  const bSt = useAnimatedStyle(() => ({ width: crossB.value * BAR }));
  const bannerSt = useAnimatedStyle(() => ({
    height: (1 - gone.value) * bannerH,
    marginTop: (1 - gone.value) * bannerGap,
    opacity: 1 - gone.value,
    transform: [{ scale: 1 - gone.value * 0.35 }],
  }));
  return (
    <View style={{ width: W, height: H, alignItems: "center", justifyContent: "center" }}>
      <View style={[sc.phone, { width: phoneW, height: H * 0.96 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: rs(8) }}>
          <View style={{ width: rs(22), height: rs(22), borderRadius: rs(11), backgroundColor: "rgba(255,255,255,0.22)" }} />
          <View style={{ flex: 1 }}>
            <View style={{ width: "70%", height: rs(8), borderRadius: rs(4), backgroundColor: "rgba(255,255,255,0.5)" }} />
          </View>
        </View>
        <Line w="92%" />
        <Line w="78%" />
        <Animated.View style={[sc.banner, bannerSt]}>
          <View style={sc.adBadge}>
            <Text style={sc.adBadgeText}>AD</Text>
          </View>
          <Text style={sc.adText} numberOfLines={1}>
            {t({ ru: "Реклама", en: "Advert", kk: "Жарнама" })}
          </Text>
          <View style={sc.crossBox} pointerEvents="none">
            <Animated.View style={[sc.cross, { transform: [{ rotate: "17deg" }] }, aSt]} />
            <Animated.View style={[sc.cross, { transform: [{ rotate: "-17deg" }] }, bSt]} />
          </View>
        </Animated.View>
        <Line w="88%" />
        <Line w="64%" />
        <View style={sc.lesson}>
          <View style={{ width: rs(26), height: rs(26), borderRadius: rs(9), backgroundColor: VIOLET_MID }} />
          <View style={{ flex: 1 }}>
            <View style={{ width: "80%", height: rs(7), borderRadius: rs(4), backgroundColor: "rgba(255,255,255,0.55)" }} />
            <View style={{ width: "50%", height: rs(7), borderRadius: rs(4), backgroundColor: "rgba(255,255,255,0.25)", marginTop: rs(6) }} />
          </View>
        </View>
        <Line w="82%" o={0.12} />
        <Line w="55%" o={0.12} />
      </View>
      <Pop delay={1950} style={sc.okWrap}>
        <View style={sc.ok}>
          <Svg width={rs(16)} height={rs(16)} viewBox="0 0 24 24">
            <Circle cx="12" cy="12" r="12" fill="#FFFFFF" />
            <Path d="M7 12.5 L10.5 16 L17 8.8" stroke={VIOLET} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
          <Text style={sc.okText}>{t({ ru: "Без рекламы", en: "Ad-free", kk: "Жарнамасыз" })}</Text>
        </View>
      </Pop>
    </View>
  );
}

const sc = StyleSheet.create({
  phone: { borderRadius: rs(22), backgroundColor: "#100E15", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", padding: rs(14), overflow: "hidden" },
  banner: { borderRadius: rs(14), backgroundColor: "#2A2733", flexDirection: "row", alignItems: "center", paddingHorizontal: rs(12), gap: rs(8), overflow: "hidden" },
  adBadge: { paddingHorizontal: rs(6), paddingVertical: rs(2), borderRadius: rs(6), backgroundColor: "rgba(255,255,255,0.8)" },
  adBadgeText: { fontFamily: "Geologica_900Black", fontSize: rs(10), color: "#2A2733" },
  adText: { fontFamily: "Geologica_700Bold", fontSize: rs(14), color: "rgba(255,255,255,0.7)" },
  crossBox: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  cross: { position: "absolute", height: rs(4), borderRadius: rs(2), backgroundColor: "#FFFFFF" },
  lesson: { flexDirection: "row", alignItems: "center", gap: rs(10), marginTop: rs(14), padding: rs(10), borderRadius: rs(14), backgroundColor: "rgba(123,63,242,0.2)" },
  okWrap: { position: "absolute", bottom: rs(10) },
  ok: { flexDirection: "row", alignItems: "center", gap: rs(6), backgroundColor: VIOLET, paddingHorizontal: rs(12), paddingVertical: rs(7), borderRadius: rs(16) },
  okText: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(13), color: "#FFFFFF" },
});

// ───────────────────────── d · the path ─────────────────────────

const NODES = 8; // two rows of four: a road that winds right, turns, and comes back

function PathNode({ i, x, y, d, last }: { i: number; x: number; y: number; d: number; last: boolean }) {
  const at = 300 + i * 260;
  const lit = useEnter(at, false, 260);
  const bump = useSharedValue(1);
  useEffect(() => {
    bump.value = withDelay(at, withSequence(withTiming(1.22, { duration: 150 }), withSpring(1, { damping: 7, stiffness: 200 })));
  }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));
  const litSt = useAnimatedStyle(() => ({ opacity: lit.value }));
  return (
    <Animated.View style={[{ position: "absolute", left: x - d / 2, top: y - d / 2, width: d, height: d }, st]}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: d, backgroundColor: "#24212D", alignItems: "center", justifyContent: "center" }]}>
        <Lock size={d * 0.46} />
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: d, backgroundColor: last ? "#FFFFFF" : VIOLET_MID, alignItems: "center", justifyContent: "center" }, litSt]}>
        {last ? (
          <Svg width={d * 0.52} height={d * 0.52} viewBox="0 0 24 24">
            <Path d="M12 1.5 L14.9 8.4 L22.4 9 L16.7 13.9 L18.4 21.2 L12 17.3 L5.6 21.2 L7.3 13.9 L1.6 9 L9.1 8.4 Z" fill={VIOLET} />
          </Svg>
        ) : (
          <View style={{ width: d * 0.3, height: d * 0.3, borderRadius: d, backgroundColor: "#FFFFFF" }} />
        )}
      </Animated.View>
    </Animated.View>
  );
}

function PathSegment({ i, a, b, W, H }: { i: number; a: { x: number; y: number }; b: { x: number; y: number }; W: number; H: number }) {
  const lit = useEnter(300 + i * 260 + 130, false, 240);
  const st = useAnimatedStyle(() => ({ opacity: lit.value }));
  // same row: a gentle arc; the turn between rows bulges outwards like a road bend
  const bend = rs(34);
  const d =
    Math.abs(a.y - b.y) < 1
      ? `M${a.x} ${a.y} Q${(a.x + b.x) / 2} ${a.y - rs(10)} ${b.x} ${b.y}`
      : `M${a.x} ${a.y} C${a.x + bend} ${a.y} ${b.x + bend} ${b.y} ${b.x} ${b.y}`;
  return (
    <>
      <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Path d={d} stroke="rgba(255,255,255,0.08)" strokeWidth={rs(7)} strokeLinecap="round" fill="none" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, st]} pointerEvents="none">
        <Svg width={W} height={H}>
          <Path d={d} stroke={VIOLET} strokeWidth={rs(7)} strokeLinecap="round" fill="none" />
        </Svg>
      </Animated.View>
    </>
  );
}

function ScenePath({ W, H, lang }: { W: number; H: number; lang: Lang }) {
  const t = (v: L10n) => pickLang(lang, v);
  const count = useCount(67, 300, NODES * 260);
  const d = rs(32);
  const top = rs(46);
  const pts = useMemo(
    () =>
      Array.from({ length: NODES }, (_, i) => ({
        // row 1 left → right, row 2 right → left
        x: d / 2 + rs(8) + ((i < 4 ? i : 7 - i) / 3) * (W - d - rs(8) - rs(44)),
        y: top + (H - top) * (i < 4 ? 0.28 : 0.74),
      })),
    [W, H],
  );
  return (
    <View style={{ width: W, height: H }}>
      <View style={sd.head}>
        <Text style={sd.count}>{count}</Text>
        <Text style={sd.of}>{t({ ru: "модулей открыто", en: "modules open", kk: "модуль ашық" })}</Text>
      </View>
      {pts.slice(1).map((p, i) => (
        <PathSegment key={`s${i}`} i={i} a={pts[i]} b={p} W={W} H={H} />
      ))}
      {pts.map((p, i) => (
        <PathNode key={i} i={i} x={p.x} y={p.y} d={i === NODES - 1 ? d * 1.2 : d} last={i === NODES - 1} />
      ))}
    </View>
  );
}

const sd = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "baseline", gap: rs(6) },
  count: { fontFamily: "Geologica_900Black", fontSize: rs(28), color: INK, letterSpacing: -0.5, minWidth: rs(38) },
  of: { fontFamily: "Geologica_600SemiBold", fontSize: rs(13), color: GREY },
});

// ───────────────────────── the stage ─────────────────────────

/** Fades + lifts its children in on mount (own shared value: layout
 *  entering/exiting animations leave ghosts on web when keys swap fast). */
function FadeWrap({ style, children }: { style?: any; children: React.ReactNode }) {
  const v = useEnter(0, false, 300);
  const LIFT = rs(8);
  const st = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * LIFT }] }));
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
}

function Dot({ active, done, progress }: { active: boolean; done: boolean; progress: SharedValue<number> }) {
  const DW = rs(26);
  const fill = useAnimatedStyle(() => ({ width: active ? progress.value * DW : done ? DW : 0 }));
  return (
    <View style={[sx.dot, active && { width: DW }]}>
      {active ? <Animated.View style={[sx.dotFill, fill]} /> : done ? <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(255,255,255,0.45)" }]} /> : null}
    </View>
  );
}

export default function FeatureShowcase({
  lang,
  width,
  height,
  onStep,
  startAt = 0,
  paused = false,
}: {
  lang: Lang;
  width: number;
  /** Height of the stage card. */
  height: number;
  /** Called with the scene index each time a scene starts. */
  onStep?: (i: number) => void;
  /** Previews / screenshots: open on this scene … */
  startAt?: number;
  /** … and don't auto-advance. */
  paused?: boolean;
}) {
  const [idx, setIdx] = useState(startAt);
  const [lap, setLap] = useState(0); // bumps on every advance, so a scene always remounts
  const progress = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    onStep?.(idx);
    progress.value = 0;
    progress.value = withTiming(1, { duration: SCENE_MS, easing: Easing.linear });
    if (paused) return;
    timer.current = setTimeout(() => {
      setIdx((i) => (i + 1) % CAPTIONS.length);
      setLap((l) => l + 1);
    }, SCENE_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [lap]);

  const skip = () => {
    Haptics.selectionAsync().catch(() => {});
    setIdx((i) => (i + 1) % CAPTIONS.length);
    setLap((l) => l + 1);
  };

  const pad = rs(18);
  const W = width - pad * 2;
  const H = height - pad * 2;
  const cap = CAPTIONS[idx];
  const t = (v: L10n) => pickLang(lang, v);

  return (
    <View style={{ width, alignItems: "center" }}>
      <Pressable onPress={skip} accessibilityRole="button" accessibilityHint={t({ ru: "Дальше", en: "Next", kk: "Келесі" })}>
        <View style={[sx.card, { width, height, padding: pad }]}>
          {/* dark glass: a soft top highlight */}
          <LinearGradient
            colors={["rgba(255,255,255,0.09)", "rgba(255,255,255,0.015)", "rgba(255,255,255,0)"]}
            locations={[0, 0.45, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <FadeWrap key={lap} style={{ width: W, height: H }}>
            {idx === 0 ? (
              <SceneReview W={W} H={H} lang={lang} />
            ) : idx === 1 ? (
              <SceneThemes W={W} H={H} />
            ) : idx === 2 ? (
              <SceneNoAds W={W} H={H} lang={lang} />
            ) : (
              <ScenePath W={W} H={H} lang={lang} />
            )}
          </FadeWrap>
        </View>
      </Pressable>

      <FadeWrap key={`c${lap}`} style={sx.caption}>
        <Text style={sx.capTitle}>{t(cap.title)}</Text>
        <Text style={sx.capSub}>{t(cap.sub)}</Text>
      </FadeWrap>

      <View style={sx.dots}>
        {CAPTIONS.map((_, i) => (
          <Dot key={i} active={i === idx} done={i < idx} progress={progress} />
        ))}
      </View>
    </View>
  );
}

const sx = StyleSheet.create({
  card: {
    borderRadius: rs(30),
    backgroundColor: "rgba(17,15,23,0.92)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    overflow: "hidden",
  },
  caption: { alignItems: "center", marginTop: rs(22), paddingHorizontal: rs(12), minHeight: rs(62) },
  capTitle: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(21), lineHeight: rs(26), color: INK, textAlign: "center", letterSpacing: -0.4 },
  capSub: { fontFamily: "Geologica_500Medium", fontSize: rs(14), lineHeight: rs(20), color: GREY, textAlign: "center", marginTop: rs(6), maxWidth: rs(300) },
  dots: { flexDirection: "row", gap: rs(6), marginTop: rs(12) },
  dot: { width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: "rgba(255,255,255,0.18)", overflow: "hidden" },
  dotFill: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: "#FFFFFF", borderRadius: rs(3) },
});
