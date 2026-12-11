// What Royal opens — told as four short scenes in one stage card, one after
// another, with a caption and progress dots. Tap the card to skip ahead.
// Every scene remounts on show, so its motion starts from zero. All motion is
// calm: plain timings with an ease-out curve — no springs, no overshoot.
//   a · Oscar v6.7 — the advanced, personal review: voice line, markers, score, drills
//   b · theme catalog — a miniature of the real Show Time «Каталог тем» (same
//       themes, same covers) slowly scrolls while its locks fade away
//   c · no ads — just the words, big
//   d · the whole path — a miniature of the real Path (same bricks, icons,
//       thread and module numbers) lights up brick by brick, 67 modules
//
// Worklet rule (an iOS crash came from this): nothing but plain numbers and
// shared values inside useAnimatedStyle — rs(), pickLang() etc. run outside.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { rs } from "@/lib/responsive";
import { pickLang, type Lang } from "@/context/LangContext";
import { useTheme } from "@/context/ThemeContext";
import { useGame } from "@/context/GameContext";
import { getSpeechThemes } from "@/app/showtime-stage";
import { showtimeCover } from "@/constants/showtimeCovers";
import { THEME_CATEGORIES } from "@/components/showtime/themeCategories";
import { OpenCatalogIcon } from "@/components/showtime/ShowTimeIcons";
import { getModuleName } from "@/constants/showtimeLoader";
import { getPathBrickColor } from "@/constants/pathPalette";
import { getRankTheme, type StepShape } from "@/components/path/rankTheme";
import LevelIcon, { levelIconKind } from "@/components/path/LevelIcon";
import BrickStroke, { EDGE_DARKEN, mixHex } from "@/components/path/BrickStroke";

// Neutral palette for the showcase chrome: black / greys / white + ONE violet
// accent family. Red is reserved for the single «wobble» (error) marker.
// The real previews (catalog, path) keep their own real colours.
const VIOLET = "#7B3FF2";
const VIOLET_MID = "#9468FB";
const VIOLET_SOFT = "#C9B2FF";
const RED = "#FF5A6E";
const INK = "#FFFFFF";
const GREY = "rgba(255,255,255,0.56)";
const GLASS = "rgba(255,255,255,0.07)";
const NIGHT = "#0A090E";

const EASE = Easing.out(Easing.cubic);
const EASE_IN_OUT = Easing.inOut(Easing.cubic);

/** How long each scene stays (ms): review, catalog, no ads, path. */
export const SCENE_DURATIONS = [3800, 4400, 2600, 4600];
export const SCENE_MS = 3400; // kept for old imports

type L10n = { ru: string; en: string; kk: string };
const CAPTIONS: { title: L10n; sub: L10n; titleInCard?: boolean }[] = [
  {
    title: { ru: "Oscar v6.7 — продвинутая версия", en: "Oscar v6.7 — the advanced version", kk: "Oscar v6.7 — жетілдірілген нұсқа" },
    sub: {
      ru: "Разбор под тебя: твои срывы, паразиты и персональные упражнения",
      en: "A review made for you: your slips, filler words and personal drills",
      kk: "Саған арналған талдау: қателерің, паразит сөздерің және жеке жаттығуларың",
    },
  },
  {
    title: { ru: "Каталог тем открыт", en: "The topic catalog is open", kk: "Тақырыптар каталогы ашық" },
    sub: { ru: "Выбирай любую тему для речи", en: "Pick any topic for your speech", kk: "Сөзге кез келген тақырыпты таңда" },
  },
  {
    title: { ru: "Больше никакой рекламы", en: "No more ads", kk: "Енді жарнама жоқ" },
    sub: { ru: "Только ты и сцена — ничего лишнего", en: "Just you and the stage — nothing else", kk: "Тек сен және сахна — артық ештеңе жоқ" },
    titleInCard: true,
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

/** 0 → 1 after `delay`, plain timing with an ease-out curve. */
function useEnter(delay: number, duration = 420, easing = EASE) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(delay, withTiming(1, { duration, easing }));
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

/** Fades in with a small rise — no scale, no overshoot. */
function Rise({ delay, style, children, lift = 6 }: { delay: number; style?: any; children: React.ReactNode; lift?: number }) {
  const v = useEnter(delay, 380);
  const LIFT = lift;
  const st = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * LIFT }] }));
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
}

function Lock({ size, hole = NIGHT, color = "#FFFFFF" }: { size: number; hole?: string; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 10 V7.5 a5 5 0 0 1 10 0 V10 h-2.6 V7.5 a2.4 2.4 0 0 0 -4.8 0 V10 Z" fill={color} />
      <Rect x="4.5" y="10" width="15" height="11" rx="3.2" fill={color} />
      <Circle cx="12" cy="15.5" r="1.8" fill={hole} />
    </Svg>
  );
}

/**
 * Renders `children` laid out at real size (w × h) and shrinks it by `k`,
 * taking up w·k × h·k in the layout (scale is around the centre, so the
 * box is shifted back by half the lost size).
 */
function Scaled({ w, h, k, children }: { w: number; h: number; k: number; children: React.ReactNode }) {
  return (
    <View style={{ width: w * k, height: h * k }}>
      <View
        style={{
          position: "absolute",
          left: -(w * (1 - k)) / 2,
          top: -(h * (1 - k)) / 2,
          width: w,
          height: h,
          transform: [{ scale: k }],
        }}
      >
        {children}
      </View>
    </View>
  );
}

// ───────────────────────── a · Oscar review ─────────────────────────

const BARS = 30;
// a hand-tuned speech envelope: loud start, a «quiet» dip, a pause gap, a shaky spot
const AMPS = [
  0.35, 0.6, 0.85, 0.7, 0.95, 0.55, 0.28, 0.22, 0.26, 0.2, 0.62, 0.8, 0.06, 0.05, 0.06,
  0.7, 0.9, 0.65, 0.8, 0.5, 0.92, 0.38, 0.88, 0.3, 0.75, 0.6, 0.85, 0.45, 0.7, 0.4,
];
const QUIET = [6, 9];
const SHAKY = [21, 23];

function WaveBar({ i, h, w, color }: { i: number; h: number; w: number; color: string }) {
  const v = useEnter(120 + i * 36, 320);
  const st = useAnimatedStyle(() => ({ opacity: 0.25 + v.value * 0.75, transform: [{ scaleY: 0.08 + v.value * 0.92 }] }));
  return <Animated.View style={[{ width: w, height: h, borderRadius: w, backgroundColor: color }, st]} />;
}

function SceneReview({ W, H, lang }: { W: number; H: number; lang: Lang }) {
  const t = (v: L10n) => pickLang(lang, v);
  const score = useCount(87, 2000, 1000);
  const waveW = W;
  const gap = rs(3);
  const barW = (waveW - gap * (BARS - 1)) / BARS;
  const waveH = H * 0.36;
  const waveTop = H * 0.3;
  const xOf = (i: number) => i * (barW + gap) + barW / 2;

  const head = useEnter(1250, 300);
  const PLAY = waveW;
  const playhead = useSharedValue(0);
  useEffect(() => {
    playhead.value = withDelay(120, withTiming(1, { duration: BARS * 36 + 260, easing: Easing.linear }));
    return () => cancelAnimation(playhead);
  }, []);
  const headSt = useAnimatedStyle(() => ({ opacity: 1 - head.value, transform: [{ translateX: playhead.value * PLAY }] }));

  // «э-э» gets struck through
  const strike = useEnter(2050, 360);
  const STRIKE_W = rs(54);
  const strikeSt = useAnimatedStyle(() => ({ width: strike.value * STRIKE_W }));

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
      <Rise delay={900} style={[sa.markerWrap, { left: xOf((QUIET[0] + QUIET[1]) / 2) - rs(30), top: waveTop - rs(30) }]}>
        <View style={[sa.marker, { backgroundColor: "#2A2733" }]}>
          <Text style={[sa.markerText, { color: INK }]}>{t({ ru: "тише", en: "quiet", kk: "ақырын" })}</Text>
        </View>
      </Rise>
      <Rise delay={1150} style={[sa.markerWrap, { left: xOf(13) - rs(30), top: waveTop + waveH - rs(2) }]}>
        <View style={[sa.marker, { backgroundColor: "#2A2733" }]}>
          <Text style={[sa.markerText, { color: INK }]}>{t({ ru: "пауза", en: "pause", kk: "үзіліс" })}</Text>
        </View>
      </Rise>
      <Rise delay={1450} style={[sa.markerWrap, { left: xOf(22) - rs(30), top: waveTop - rs(30) }]}>
        <View style={[sa.marker, { backgroundColor: RED }]}>
          <View style={sa.redDot} />
          <Text style={[sa.markerText, { color: "#FFFFFF" }]}>{t({ ru: "дрогнул", en: "wobble", kk: "дірілдеді" })}</Text>
        </View>
      </Rise>

      {/* bottom: the filler word struck out + the personal drills Oscar made */}
      <View style={sa.bottomRow}>
        <Rise delay={1750} style={sa.fillerRow}>
          <View style={sa.filler}>
            <Text style={sa.fillerText}>{t({ ru: "э-э", en: "uh", kk: "ә-ә" })}</Text>
            <Animated.View style={[sa.strike, strikeSt]} />
          </View>
          <Text style={sa.fillerNote}>{t({ ru: "паразит", en: "filler", kk: "паразит" })}</Text>
        </Rise>
        <Rise delay={2500} style={sa.drill}>
          <View style={sa.drillDot} />
          <Text style={sa.drillText}>{t({ ru: "3 упражнения тебе", en: "3 drills for you", kk: "саған 3 жаттығу" })}</Text>
        </Rise>
      </View>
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
  bottomRow: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  fillerRow: { flexDirection: "row", alignItems: "center", gap: rs(8) },
  filler: { width: rs(62), height: rs(30), borderRadius: rs(15), backgroundColor: GLASS, alignItems: "center", justifyContent: "center" },
  fillerText: { fontFamily: "Geologica_700Bold", fontSize: rs(14), color: GREY },
  strike: { position: "absolute", left: rs(4), top: rs(14), height: rs(2), borderRadius: rs(1), backgroundColor: VIOLET_SOFT },
  fillerNote: { fontFamily: "Geologica_500Medium", fontSize: rs(12), color: GREY },
  drill: { flexDirection: "row", alignItems: "center", gap: rs(6), height: rs(30), paddingHorizontal: rs(11), borderRadius: rs(15), backgroundColor: VIOLET },
  drillDot: { width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: "#FFFFFF" },
  drillText: { fontFamily: "Geologica_700Bold", fontSize: rs(12), color: "#FFFFFF" },
});

// ───────────────────────── b · theme catalog (real) ─────────────────────────
// Same block as the Show Time tab's «Каталог тем» (app/(tabs)/showtime.tsx):
// a card with the title + ↗, category tabs, and a 3-column grid of the real
// theme covers with their titles. Built at real size, then scaled down.

const CAT_W = 335; // the catalog card on a 375-wide phone
const CAT_PAD = 17;
const CAT_TILE = Math.floor((CAT_W - (4 + 34 + 16)) / 3);
const CAT_GAP = 8;
const CAT_ROWS = 4;
const CAT_ROUND = 0.3; // cover corner radius as a share of the side (COVER_ROUND)
const CAT_HEAD = 15 + 22 + 14 + 27 + 18; // padding + title + gap + tabs + gap
const CAT_GRID_H = CAT_ROWS * CAT_TILE + (CAT_ROWS - 1) * CAT_GAP + 24;

function CatalogTile({ k, title, order, row }: { k: string; title: string; order: number; row: number }) {
  // the locks open row by row: the two rows in view first, the rest as the
  // grid scrolls them in
  const open = useEnter((row < 2 ? 550 + row * 450 : 1500 + (row - 1) * 650) + (order % 3) * 140, 520);
  const LIFT = 10;
  const lockSt = useAnimatedStyle(() => ({ opacity: 1 - open.value }));
  const iconSt = useAnimatedStyle(() => ({ transform: [{ translateY: -open.value * LIFT }] }));
  const r = CAT_TILE * CAT_ROUND;
  return (
    <View style={{ width: CAT_TILE, height: CAT_TILE, borderRadius: r, overflow: "hidden", justifyContent: "flex-end", paddingLeft: 11, paddingBottom: 12 }}>
      <Image source={showtimeCover(k)} style={{ position: "absolute", left: 0, top: 0, width: CAT_TILE, height: CAT_TILE }} resizeMode="cover" />
      <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.62)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "60%" }} />
      <Text style={scat.tileText} numberOfLines={3}>
        {title}
      </Text>
      <Animated.View style={[StyleSheet.absoluteFill, scat.lockVeil, lockSt]}>
        <Animated.View style={iconSt}>
          <Lock size={30} hole="#2B2930" />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

function SceneThemes({ W, H, lang }: { W: number; H: number; lang: Lang }) {
  const { theme: c, themeMode } = useTheme();
  const isLight = themeMode === "light";
  const stroke = isLight ? "rgba(38,38,40,0.08)" : "rgba(240,238,233,0.06)";
  const tiles = useMemo(() => {
    const all = getSpeechThemes(lang);
    return Object.keys(all)
      .slice(0, CAT_ROWS * 3)
      .map((k) => ({ k, title: all[k].title }));
  }, [lang]);

  // the miniature: as wide as fits, never bigger than ~80% of real size
  const k = Math.min(0.8, W / CAT_W);
  const viewH = H / k; // how much of the real card fits in the stage
  const gridViewH = viewH - CAT_HEAD;
  const PAN = Math.max(0, CAT_GRID_H - gridViewH); // real units: the grid scrolls under the tabs
  const pan = useEnter(1100, 3000, EASE_IN_OUT);
  const panSt = useAnimatedStyle(() => ({ transform: [{ translateY: -pan.value * PAN }] }));

  return (
    <View style={{ width: W, height: H, alignItems: "center" }}>
      <View style={{ width: CAT_W * k, height: H, borderRadius: 22 * k, overflow: "hidden" }}>
        <Scaled w={CAT_W} h={viewH} k={k}>
          <View style={[scat.card, { height: viewH, backgroundColor: c.card, borderColor: stroke }]}>
            <View style={scat.head}>
              <Text style={[scat.title, { color: c.text }]}>{pickLang(lang, { ru: "Каталог тем", en: "Topic catalog", kk: "Тақырыптар каталогы" })}</Text>
              <OpenCatalogIcon color={c.text} />
            </View>
            <View style={scat.tabs}>
              {THEME_CATEGORIES.slice(0, 4).map((cat, i) => (
                <View key={cat.id}>
                  <Text
                    style={[
                      scat.tabText,
                      i === 0 ? { color: c.text, fontFamily: "Geologica_800ExtraBold" } : { color: c.textMuted, fontFamily: "Geologica_700Bold" },
                    ]}
                    numberOfLines={1}
                  >
                    {pickLang(lang, cat)}
                  </Text>
                  <View style={[scat.tabUnderline, { backgroundColor: i === 0 ? c.accent : "transparent" }]} />
                </View>
              ))}
            </View>
            <View style={{ marginTop: 18, height: gridViewH - 18, overflow: "hidden" }}>
              <Animated.View style={[scat.grid, panSt]}>
                {tiles.map((tile, i) => (
                  <CatalogTile key={tile.k} k={tile.k} title={tile.title} order={i} row={Math.floor(i / 3)} />
                ))}
              </Animated.View>
            </View>
          </View>
        </Scaled>
      </View>
    </View>
  );
}

const scat = StyleSheet.create({
  card: { width: CAT_W, borderRadius: 22, borderWidth: 2, paddingTop: 15, paddingHorizontal: CAT_PAD, overflow: "hidden" },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 22 },
  title: { fontSize: 18, letterSpacing: -0.09, fontFamily: "Geologica_800ExtraBold" },
  tabs: { flexDirection: "row", gap: 20, marginTop: 14, height: 27, overflow: "hidden" },
  tabText: { fontSize: 14, lineHeight: 18 },
  tabUnderline: { height: 3, borderRadius: 1.5, marginTop: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: CAT_GAP },
  tileText: { fontSize: 12, lineHeight: 13, fontFamily: "Geologica_800ExtraBold", color: "#FFFFFF", paddingRight: 8 },
  lockVeil: { backgroundColor: "rgba(16,15,20,0.62)", alignItems: "center", justifyContent: "center" },
});

// ───────────────────────── c · no ads ─────────────────────────

function SceneNoAds({ W, H, lang }: { W: number; H: number; lang: Lang }) {
  const v = useEnter(120, 600);
  const st = useAnimatedStyle(() => ({ opacity: v.value }));
  return (
    <View style={{ width: W, height: H, alignItems: "center", justifyContent: "center" }}>
      <Animated.Text style={[sc.big, st]}>{pickLang(lang, CAPTIONS[2].title)}</Animated.Text>
    </View>
  );
}

const sc = StyleSheet.create({
  big: {
    fontFamily: "Geologica_900Black",
    fontSize: rs(40),
    lineHeight: rs(44),
    letterSpacing: -1.2,
    color: INK,
    textAlign: "center",
    paddingHorizontal: rs(6),
  },
});

// ───────────────────────── d · the path (real bricks) ─────────────────────────
// Same pieces as the Path screen (app/(tabs)/index.tsx · StepBlock): the
// volumetric brick (side wall + face + BrickStroke), LevelIcon, the snake
// thread between bricks, the module number. Laid out at real size, scaled down.

const P_W = 335; // the Path column on a 375-wide phone (screen − 2×20)
const STEP_W = 212;
const STEP_H = 64;
const DEPTH = 14;
const STROKE_OUT = 2;
const ROW_H = STEP_H + DEPTH;
const THREAD_H = 30;
const DIV_H = 64;
const P_PAD = 14;
const P_SIDE = 20; // the Path's own side padding (scroll paddingHorizontal)
const LOCKED_FACE = "#E8E8EE";

const SHAPE_R: Record<StepShape, number> = { circle: 36, hexagon: 14, "rect-glass": 4, octagon: 10, crystal: 22 };

// the brick wall's soft neighbour hue (copy of wallTint in app/(tabs)/index.tsx)
function wallTint(hex: string): string {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  const r = ((n >> 16) & 0xff) / 255, g = ((n >> 8) & 0xff) / 255, b = (n & 0xff) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  const target = h < 20 || h >= 345 ? 28 : h < 45 ? 46 : h < 75 ? 30 : h < 110 ? 58 : h < 160 ? 172 : h < 200 ? 206 : h < 250 ? 238 : h < 295 ? 262 : 340;
  const s = 0.78, l = 0.84;
  const cc = (1 - Math.abs(2 * l - 1)) * s;
  const x = cc * (1 - Math.abs(((target / 60) % 2) - 1));
  const m = l - cc / 2;
  const [R, G, B] = target < 60 ? [cc, x, 0] : target < 120 ? [x, cc, 0] : target < 180 ? [0, cc, x] : target < 240 ? [0, x, cc] : target < 300 ? [x, 0, cc] : [cc, 0, x];
  const to = (v: number) => Math.round((v + m) * 255);
  return `#${((1 << 24) | (to(R) << 16) | (to(G) << 8) | to(B)).toString(16).slice(1)}`;
}

type MiniLevel = { id: string; title: string; subtitle: string; module: number };

function BrickFace({ lv, lit, brick, shapeR, active, fonts }: { lv: MiniLevel; lit: boolean; brick: string; shapeR: number; active: boolean; fonts: { title: string; body: string } }) {
  const face = lit ? brick : LOCKED_FACE;
  const sideTop = lit ? brick : "#C4C4CF";
  const sideBottom = lit ? wallTint(brick) : "#D9E1F0";
  const loc = [0, (STEP_H - DEPTH) / STEP_H, 1] as const;
  return (
    <View style={{ width: STEP_W, height: ROW_H }}>
      <LinearGradient
        colors={[mixHex(sideTop, "#000000", EDGE_DARKEN), mixHex(sideTop, "#000000", EDGE_DARKEN), mixHex(sideBottom, "#000000", EDGE_DARKEN)]}
        locations={loc}
        style={{ position: "absolute", left: -STROKE_OUT, top: DEPTH, width: STEP_W + STROKE_OUT * 2, height: STEP_H, borderRadius: shapeR + STROKE_OUT }}
      />
      <LinearGradient
        colors={[sideTop, sideTop, sideBottom]}
        locations={loc}
        style={{ position: "absolute", left: STROKE_OUT, top: DEPTH, width: STEP_W - STROKE_OUT * 2, height: STEP_H, borderRadius: Math.max(0, shapeR - STROKE_OUT) }}
      />
      <View style={{ position: "absolute", left: 0, top: 0, width: STEP_W, height: STEP_H }}>
        <View style={[sp.face, { borderRadius: shapeR, backgroundColor: face }]}>
          <View style={sp.icon}>{levelIconKind(lv.id) ? <LevelIcon levelId={lv.id} color={lit ? "#FFFFFF" : "#B0B0C0"} hole={face} /> : null}</View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[sp.title, { color: lit ? "#FFFFFF" : "#A0A0B0", fontFamily: fonts.title }]} numberOfLines={1}>
              {lv.title}
            </Text>
            <Text style={[sp.sub, { color: lit ? "rgba(255,255,255,0.78)" : "#B8B8C8", fontFamily: fonts.body }]} numberOfLines={1}>
              {lv.subtitle}
            </Text>
          </View>
        </View>
        <BrickStroke width={STEP_W} height={STEP_H} radius={shapeR} brick={brick} variant={!lit ? "locked" : active ? "active" : "completed"} />
      </View>
    </View>
  );
}

/** One brick: the locked look, with the lit look fading in over it at `at`. */
function MiniBrick({ lv, x, y, at, brick, shapeR, last, fonts }: { lv: MiniLevel; x: number; y: number; at: number; brick: string; shapeR: number; last: boolean; fonts: { title: string; body: string } }) {
  const lit = useEnter(at, 480);
  const st = useAnimatedStyle(() => ({ opacity: lit.value }));
  return (
    <View style={{ position: "absolute", left: x, top: y, width: STEP_W, height: ROW_H }}>
      <BrickFace lv={lv} lit={false} brick={brick} shapeR={shapeR} active={false} fonts={fonts} />
      <Animated.View style={[StyleSheet.absoluteFill, st]}>
        <BrickFace lv={lv} lit brick={brick} shapeR={shapeR} active={last} fonts={fonts} />
      </Animated.View>
    </View>
  );
}

/** The snake thread from an upper brick down to the one below it. */
function MiniThread({ d, at, color, idle, h }: { d: string; at: number; color: string; idle: string; h: number }) {
  const lit = useEnter(at, 420);
  const st = useAnimatedStyle(() => ({ opacity: lit.value }));
  return (
    <>
      <Svg width={P_W} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Path d={d} stroke={idle} strokeWidth={3} strokeLinecap="round" fill="none" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, st]} pointerEvents="none">
        <Svg width={P_W} height={h}>
          <Path d={d} stroke={color} strokeWidth={3} strokeLinecap="round" fill="none" />
        </Svg>
      </Animated.View>
    </>
  );
}

const LIGHT_AT = 380; // first brick lights up
const LIGHT_STEP = 340; // then one every …

function ScenePath({ W, H, lang }: { W: number; H: number; lang: Lang }) {
  const t = (v: L10n) => pickLang(lang, v);
  const { theme: c, themeMode } = useTheme();
  const isDark = themeMode !== "light";
  const { levels } = useGame();
  const rank = getRankTheme(1);
  const shapeR = SHAPE_R[rank.stepShape];
  const fonts = { title: rank.fontFamilyTitle, body: rank.fontFamily };
  const idleThread = isDark ? "rgba(240,238,233,0.07)" : "rgba(38,38,40,0.08)";

  // modules 1 and 2 from the real level list: six bricks + the first two of the next
  const layout = useMemo(() => {
    const lv: MiniLevel[] = [...levels]
      .filter((l) => l.module <= 2)
      .sort((a, b) => a.levelNumber - b.levelNumber)
      .slice(0, 8)
      .map((l) => ({ id: l.id, title: l.title, subtitle: l.subtitle, module: l.module }));
    // top → bottom, like the Path: «2», its bricks, «1», its bricks
    type Row = { kind: "div"; module: number; y: number } | { kind: "brick"; i: number; y: number };
    const rows: Row[] = [];
    let y = P_PAD;
    let mod = -1;
    for (let i = lv.length - 1; i >= 0; i--) {
      if (lv[i].module !== mod) {
        mod = lv[i].module;
        rows.push({ kind: "div", module: mod, y });
        y += DIV_H;
      } else {
        y += THREAD_H;
      }
      rows.push({ kind: "brick", i, y });
      y += ROW_H;
    }
    return { lv, rows, height: y + P_PAD };
  }, [levels]);

  const sideX = (i: number) => (i % 2 === 0 ? P_W - STEP_W : 0); // R-L-R-L from the bottom, like the Path
  const threadX = (i: number) => (i % 2 === 0 ? P_W - STEP_W / 2 : STEP_W / 2);
  const brickY: Record<number, number> = {};
  layout.rows.forEach((r) => {
    if (r.kind === "brick") brickY[r.i] = r.y;
  });

  const n = layout.lv.length;
  const count = useCount(67, LIGHT_AT, Math.max(1, n - 1) * LIGHT_STEP + 400);

  // the miniature, and a slow pan from the bottom of the snippet up to its top
  const panelW = Math.min(W * 0.58, rs(190));
  const k = panelW / (P_W + P_SIDE * 2);
  const contentH = layout.height * k;
  const PAN = Math.max(0, contentH - H);
  const pan = useEnter(LIGHT_AT + 200, Math.max(1, n - 1) * LIGHT_STEP + 600, EASE_IN_OUT);
  const panSt = useAnimatedStyle(() => ({ transform: [{ translateY: -PAN + pan.value * PAN }] }));

  return (
    <View style={{ width: W, height: H, flexDirection: "row", alignItems: "center" }}>
      <View style={{ flex: 1, paddingRight: rs(12) }}>
        <Text style={sp.count}>{count}</Text>
        <Text style={sp.countOf}>{t({ ru: "модулей\nоткрыто", en: "modules\nopen", kk: "модуль\nашық" })}</Text>
      </View>
      <View style={[sp.panel, { width: panelW, height: H, backgroundColor: c.bg }]}>
        <Animated.View style={panSt}>
          <Scaled w={P_W + P_SIDE * 2} h={layout.height} k={k}>
           <View style={{ position: "absolute", left: P_SIDE, top: 0, width: P_W, height: layout.height }}>
            {/* threads first: they run under the bricks */}
            {layout.lv.map((lv, i) => {
              if (i === n - 1 || layout.lv[i + 1].module !== lv.module) return null;
              const upper = i + 1;
              const sx = threadX(upper);
              const ex = threadX(i);
              const y1 = brickY[upper] + STEP_H / 2;
              const g0 = brickY[upper] + ROW_H;
              const g1 = brickY[i];
              const y2 = brickY[i] + STEP_H / 2;
              const d = `M ${sx} ${y1} L ${sx} ${g0} C ${sx} ${g0 + THREAD_H * 0.55}, ${ex} ${g0 + THREAD_H * 0.45}, ${ex} ${g1} L ${ex} ${y2}`;
              const brick = getPathBrickColor(lv.module, isDark);
              return <MiniThread key={`t${i}`} d={d} at={LIGHT_AT + upper * LIGHT_STEP} color={brick} idle={idleThread} h={layout.height} />;
            })}
            {layout.rows.map((r) =>
              r.kind === "div" ? (
                <View key={`d${r.module}`} style={[sp.div, { top: r.y, width: P_W }]}>
                  <Text style={[sp.divNum, { color: c.accentInk }]}>{r.module}</Text>
                  {getModuleName(r.module, lang) ? (
                    <Text style={[sp.divName, { color: c.text }]} numberOfLines={1}>
                      {getModuleName(r.module, lang)}
                    </Text>
                  ) : null}
                </View>
              ) : (
                <MiniBrick
                  key={layout.lv[r.i].id}
                  lv={layout.lv[r.i]}
                  x={sideX(r.i)}
                  y={r.y}
                  at={LIGHT_AT + r.i * LIGHT_STEP}
                  brick={getPathBrickColor(layout.lv[r.i].module, isDark)}
                  shapeR={shapeR}
                  last={r.i === n - 1}
                  fonts={fonts}
                />
              ),
            )}
           </View>
          </Scaled>
        </Animated.View>
        {/* soft edges, like a scrolling screen */}
        <LinearGradient colors={[c.bg, "rgba(0,0,0,0)"]} style={[sp.fade, { top: 0 }]} pointerEvents="none" />
        <LinearGradient colors={["rgba(0,0,0,0)", c.bg]} style={[sp.fade, { bottom: 0 }]} pointerEvents="none" />
      </View>
    </View>
  );
}

const sp = StyleSheet.create({
  count: { fontFamily: "Geologica_900Black", fontSize: rs(56), lineHeight: rs(60), color: INK, letterSpacing: -2 },
  countOf: { fontFamily: "Geologica_600SemiBold", fontSize: rs(14), lineHeight: rs(18), color: GREY, marginTop: rs(2) },
  panel: { borderRadius: rs(20), overflow: "hidden" },
  fade: { position: "absolute", left: 0, right: 0, height: rs(18) },
  face: { width: STEP_W, height: STEP_H, flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10, overflow: "hidden" },
  icon: { width: 26, height: 26, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 14 },
  sub: { fontSize: 11 },
  div: { position: "absolute", left: 0, height: DIV_H, alignItems: "center", justifyContent: "center", gap: 4 },
  divNum: { fontSize: 14, fontFamily: "Geologica_700Bold" },
  divName: { fontSize: 16, fontFamily: "Geologica_700Bold", textAlign: "center", paddingHorizontal: 20 },
});

// ───────────────────────── the stage ─────────────────────────

/** Fades + lifts its children in on mount (own shared value: layout
 *  entering/exiting animations leave ghosts on web when keys swap fast). */
function FadeWrap({ style, children }: { style?: any; children: React.ReactNode }) {
  const v = useEnter(0, 380);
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
    const ms = SCENE_DURATIONS[idx] ?? SCENE_MS;
    progress.value = 0;
    progress.value = withTiming(1, { duration: ms, easing: Easing.linear });
    if (paused) return;
    timer.current = setTimeout(() => {
      setIdx((i) => (i + 1) % CAPTIONS.length);
      setLap((l) => l + 1);
    }, ms);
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
              <SceneThemes W={W} H={H} lang={lang} />
            ) : idx === 2 ? (
              <SceneNoAds W={W} H={H} lang={lang} />
            ) : (
              <ScenePath W={W} H={H} lang={lang} />
            )}
          </FadeWrap>
        </View>
      </Pressable>

      <FadeWrap key={`c${lap}`} style={[sx.caption, cap.titleInCard && { justifyContent: "center" }]}>
        {/* «no ads» already says its title in the card — only the line under it here */}
        {cap.titleInCard ? null : <Text style={sx.capTitle}>{t(cap.title)}</Text>}
        <Text style={[sx.capSub, cap.titleInCard && { marginTop: 0, fontSize: rs(16), lineHeight: rs(22) }]}>{t(cap.sub)}</Text>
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
  // tall enough for a two-line title + two-line line under it, so the stage
  // never shifts when the caption changes
  caption: { alignItems: "center", marginTop: rs(22), paddingHorizontal: rs(12), minHeight: rs(100) },
  capTitle: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(21), lineHeight: rs(26), color: INK, textAlign: "center", letterSpacing: -0.4 },
  capSub: { fontFamily: "Geologica_500Medium", fontSize: rs(14), lineHeight: rs(20), color: GREY, textAlign: "center", marginTop: rs(6), maxWidth: rs(310) },
  dots: { flexDirection: "row", gap: rs(6), marginTop: rs(12) },
  dot: { width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: "rgba(255,255,255,0.18)", overflow: "hidden" },
  dotFill: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: "#FFFFFF", borderRadius: rs(3) },
});
