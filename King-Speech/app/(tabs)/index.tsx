import React, { useEffect, useRef, useCallback, useState } from "react";
import { rs } from "@/lib/responsive";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
  type LayoutChangeEvent,
} from "react-native";
import { useFocusEffect, useIsFocused } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  withTiming,
  withRepeat,
  withDelay,
  withSequence,
  withSpring,
  Easing,
  cancelAnimation,
  runOnJS,
  type SharedValue,
} from "react-native-reanimated";
import { LinearGradient as ExpoLinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "@/lib/haptics";
import { playUi } from "@/lib/uiSound";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import {
  useGame,
  LevelType,
  MODULE_COLORS,
  getModuleQuote,
  getRankForSection,
  RANKS_MODULAR,
} from "@/context/GameContext";
import { useLang, Lang } from "@/context/LangContext";
import { getModuleName } from "@/constants/showtimeLoader";
import { useAppColors } from "@/hooks/useAppColors";
import { useDevTools } from "@/context/DevToolsContext";
import { useRoyalAccess, FREE_PATH_MODULES } from "@/lib/subscription";
import { PathGradientBackground } from "@/components/path/PathGradientBackground";
import { PathPatternBackground } from "@/components/path/PathPatternBackground";
import { getPathBrickColor, darkenHex } from "@/constants/pathPalette";
import { useTheme } from "@/context/ThemeContext";
import FinalPortal from "@/components/path/FinalPortal";
import { getRankTheme } from "@/components/path/rankTheme";
import LevelIcon, { levelIconKind } from "@/components/path/LevelIcon";
import BrickStroke, { mixHex, EDGE_DARKEN } from "@/components/path/BrickStroke";
import DailyTipOverlay, { getDailyTip } from "@/components/DailyTipOverlay";
import RoyalWelcomeOverlay, { useRoyalWelcome } from "@/components/subscription/RoyalWelcome";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "@/context/AuthContext";

// The daily tip opens once per calendar day, the first time the Path is shown.
const DAILY_TIP_KEY = "@kingspeech_daily_tip_seen_v1";

function useDailyTip() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  // not during the first-run tour — the tip waits until it's over
  const touring = !!user && !user.onboardingCompleted;
  useEffect(() => {
    if (touring) return;
    const today = new Date().toDateString();
    AsyncStorage.getItem(DAILY_TIP_KEY)
      .then((seen) => {
        if (seen === today) return;
        setOpen(true);
        AsyncStorage.setItem(DAILY_TIP_KEY, today).catch(() => {});
      })
      .catch(() => {});
  }, [touring]);
  return { open, close: () => setOpen(false), tip: getDailyTip(new Date(), user?.createdAt) };
}

// Figma variable path/connector — the thread between levels not yet walked.
const PATH_CONNECTOR = {
  dark: "rgba(240,238,233,0.07)",
  light: "rgba(38,38,40,0.08)",
} as const;

// A slanted band of light that sweeps across the active brick from left
// to right, then rests before the next pass. Clipped by the brick face; runs
// only while the Path is on screen.
const SHEEN_W = 46;
const SHEEN_SKEW = 22; // degrees of slant
const SHEEN_OFF = SHEEN_W + 24; // start/end fully outside the brick despite the slant
function BrickSheen() {
  const x = useSharedValue(-rs(SHEEN_OFF));
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    x.value = -rs(SHEEN_OFF);
    x.value = withRepeat(
      withSequence(
        withTiming(rs(STEP_W + SHEEN_OFF), { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        withDelay(1900, withTiming(-rs(SHEEN_OFF), { duration: 0 })),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(x);
  }, [focused]);
  const s = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { skewX: `-${SHEEN_SKEW}deg` }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", top: 0, bottom: 0, left: 0, width: rs(SHEEN_W) }, s]}
    >
      <ExpoLinearGradient
        colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.38)", "rgba(255,255,255,0)"]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{ flex: 1 }}
      />
    </Animated.View>
  );
}

function GlowRing({ color, radius }: { color: string; radius: number }) {
  // Soft, breathing halo behind the active tile. Rendered as a filled tile-
  // sized view whose colored shadow bleeds out on all sides — no hard border,
  // just a gentle diffuse glow that pulses in and out.
  // Softer than the original (0.5 → 0.95): a gentle light behind the brick.
  const opacity = useSharedValue(0.28);
  // Pulse only while the Path is on screen — the tab stays mounted under
  // levels and other tabs, and an endless loop there keeps the UI thread busy.
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    opacity.value = withRepeat(withTiming(0.5, { duration: 1800 }), -1, true);
    return () => {
      cancelAnimation(opacity);
    };
  }, [focused]);
  const s = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.glow,
        s,
        {
          borderRadius: radius,
          backgroundColor: color,
          boxShadow: `0px 0px ${rs(22)}px ${rs(5)}px ${color}`,
        },
      ]}
    />
  );
}

// Scroll-driven perspective wrapper. Rows near the vertical center of the
// viewport render at full size; rows toward the top/bottom edges shrink, fade,
// and tilt slightly — so as the player swipes, tiles leaving the center recede
// in perspective and the focused tiles pop forward.
function AnimatedRow({
  scrollY,
  viewportH,
  onLayoutY,
  children,
}: {
  scrollY: SharedValue<number>;
  viewportH: number;
  onLayoutY: (y: number) => void;
  children: React.ReactNode;
}) {
  const y = useSharedValue(0);
  const h = useSharedValue(0);
  const aStyle = useAnimatedStyle(() => {
    if (viewportH <= 0 || h.value <= 0) return {};
    const center = y.value + h.value / 2;
    const viewportCenter = scrollY.value + viewportH / 2;
    const norm = (center - viewportCenter) / (viewportH / 2);
    const dist = Math.min(Math.abs(norm), 1);
    // The middle band (~4 rows around the focus) stays fully opaque and
    // full size; only tiles near the very top/bottom edges recede. This keeps
    // the level names bright and readable instead of looking ghostly.
    const DEAD = 0.55;
    const raw = dist <= DEAD ? 0 : (dist - DEAD) / (1 - DEAD);
    // Smoothstep easing → gentle, fluid falloff (no linear popping).
    // Opacity-only: geometric transforms (scale/rotate/perspective) were
    // removed so the snake thread between tiles never visually disconnects
    // at the screen edges, and the per-frame cost stays minimal.
    const t = raw * raw * (3 - 2 * raw);
    const opacity = 1 - t * 0.12;
    return { opacity };
  }, [viewportH]);
  return (
    <Animated.View
      style={aStyle}
      onLayout={(e) => {
        y.value = e.nativeEvent.layout.y;
        h.value = e.nativeEvent.layout.height;
        onLayoutY(e.nativeEvent.layout.y);
      }}
    >
      {children}
    </Animated.View>
  );
}

interface StepItem {
  id: LevelType;
  levelNumber: number;
  title: string;
  subtitle: string;
  icon: string;
  status: "locked" | "available" | "completed";
  tasksDone: number;
  color: string;
  colorDark: string;
  module: number;
}

// Length must equal the number of steps per module (currently 6 after the
// vocabulary level was added). Keeping it at 6 ensures every module starts
// from the same side (right) and the staircase zigzags R-L-R-L-R-L without
// the vertical R-R glitch we had when the pattern was length 5.
const SIDE_PATTERN: ("left" | "right")[] = [
  "right",
  "left",
  "right",
  "left",
  "right",
  "left",
];

function getSide(index: number): "left" | "right" {
  return SIDE_PATTERN[index % SIDE_PATTERN.length];
}

const ENTRY_ANIM_MAX = 10;

// New-rank intro on the Path. One UI-thread clock (ms) drives everything, so
// nothing re-renders while it plays: bricks rise into place one by one from
// the bottom, then the thread is drawn up through them, and each level's name
// is pressed onto its brick like a stamp the moment the thread reaches it.
// `ord` = a row's place counted from the bottom; only the lowest rows (the
// ones on screen) animate. Clock < 0 = no intro, everything at rest.
const INTRO = {
  rows: 12,
  brickStep: 105,
  brickDur: 520,
  threadStep: 150,
  stampLag: 70,
  stampDur: 420,
};
const INTRO_THREAD_AT = (INTRO.rows - 1) * INTRO.brickStep + INTRO.brickDur + 120;
const INTRO_TOTAL = INTRO_THREAD_AT + INTRO.rows * INTRO.threadStep + INTRO.stampLag + INTRO.stampDur;

function introClamp(x: number) {
  "worklet";
  return x < 0 ? 0 : x > 1 ? 1 : x;
}
function introEaseOut(x: number) {
  "worklet";
  return 1 - Math.pow(1 - x, 3);
}
/** Brick / divider rising into place. */
function useIntroRise(intro: SharedValue<number> | undefined, ord: number) {
  const native = Platform.OS !== "web";
  return useAnimatedStyle(() => {
    if (!intro || ord < 0 || intro.value < 0) return { opacity: 1, transform: [{ translateY: 0 }] };
    const p = introClamp((intro.value - ord * INTRO.brickStep) / INTRO.brickDur);
    const e = introEaseOut(p);
    // transforms only on native: on web they leave the brick rasterised/blurry
    return { opacity: p, transform: [{ translateY: native ? (1 - e) * 26 : 0 }] };
  }, [ord]);
}
/** How far a brick's face is still pressed in (1 = fully sunk) during the
 *  intro: it appears pressed, then springs out — with a small overshoot — to
 *  its usual shape, like a brick released after a tap. */
function introSinkAt(intro: number, ord: number) {
  "worklet";
  if (ord < 0 || intro < 0) return 0;
  const p = introClamp((intro - ord * INTRO.brickStep - 140) / INTRO.brickDur);
  // easeOutBack: 1 → 0 with a little bounce past the rest position
  const c1 = 1.9;
  const c3 = c1 + 1;
  const back = 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
  return 1 - back;
}
/** Brick fading in (fast) for the pressed-in pop. */
function useIntroFadeIn(intro: SharedValue<number> | undefined, ord: number) {
  return useAnimatedStyle(() => {
    if (!intro || ord < 0 || intro.value < 0) return { opacity: 1 };
    return { opacity: introClamp((intro.value - ord * INTRO.brickStep) / 160) };
  }, [ord]);
}
/** A level's name + icon stamped onto its brick. */
function useIntroStamp(intro: SharedValue<number> | undefined, ord: number) {
  const native = Platform.OS !== "web";
  return useAnimatedStyle(() => {
    if (!intro || ord < 0 || intro.value < 0) return { opacity: 1, transform: [{ scale: 1 }] };
    const q = introClamp((intro.value - INTRO_THREAD_AT - ord * INTRO.threadStep - INTRO.stampLag) / INTRO.stampDur);
    // pressed down from slightly larger, with a soft settle
    const e = introEaseOut(q);
    return { opacity: introClamp(q * 1.8), transform: [{ scale: native ? 1.35 - 0.35 * e : 1 }] };
  }, [ord]);
}
const AnimatedPath = Animated.createAnimatedComponent(Path);

function shapeRadius(
  shape: import("@/components/path/rankTheme").StepShape,
): number {
  switch (shape) {
    case "circle":
      return 36;
    case "hexagon":
      return 14;
    case "rect-glass":
      return 4;
    case "octagon":
      return 10;
    case "crystal":
      return 22;
  }
}

function SnakeConnectorBase({
  fromSide,
  toSide,
  color,
  intro,
  ord = -1,
}: {
  fromSide: "left" | "right" | "center";
  toSide: "left" | "right" | "center";
  color: string;
  intro?: SharedValue<number>;
  /** Place of the row above this thread, counted from the bottom (-1 = static). */
  ord?: number;
}) {
  const [w, setW] = useState(0);
  const H = rs(30);
  // The thread runs THREAD_OVER pt straight into the bricks above and below
  // and is drawn under them (bricks sit at zIndex 1). So when a brick is
  // pressed and its face sinks — or tilts in 3D — the thread is still seen
  // passing behind it instead of ending in a gap.
  const O = rs(THREAD_OVER);
  const pos = (s: "left" | "right" | "center") =>
    s === "right" ? w - rs(STEP_W) / 2 : s === "left" ? rs(STEP_W) / 2 : w / 2;
  const sx = pos(fromSide);
  const ex = pos(toSide);
  const d = `M ${sx} 0 L ${sx} ${O} C ${sx} ${O + H * 0.55}, ${ex} ${O + H * 0.45}, ${ex} ${O + H} L ${ex} ${H + 2 * O}`;
  // a generous length estimate: dash = gap = len, so the offset reveals it
  const len = H + 2 * O + Math.abs(ex - sx) + 8;
  // the path runs top → bottom; a negative offset reveals it from its END,
  // i.e. the thread grows upward from the lower brick to this one
  const drawProps = useAnimatedProps(() => {
    if (!intro || ord < 1 || intro.value < 0) return { strokeDashoffset: 0 };
    const p = introClamp((intro.value - INTRO_THREAD_AT - (ord - 1) * INTRO.threadStep) / INTRO.threadStep);
    return { strokeDashoffset: -len * (1 - p) };
  }, [ord, len]);
  return (
    <View
      style={{ width: "100%", height: H, zIndex: 0 }}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
    >
      {w > 0 && (
        <Svg width={w} height={H + 2 * O} style={{ position: "absolute", top: -O, left: 0 }}>
          <AnimatedPath
            d={d}
            stroke={color}
            strokeWidth={rs(3)}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={[len, len]}
            animatedProps={drawProps}
          />
        </Svg>
      )}
    </View>
  );
}

function StepBlockBase({
  item,
  index,
  totalDone,
  colors,
  isNaturallyAvailable,
  rankTheme,
  themeMode,
  intro,
  ord = -1,
}: {
  intro?: SharedValue<number>;
  ord?: number;
  item: StepItem;
  index: number;
  totalDone: number;
  colors: import("@/constants/colors").AppColors;
  isNaturallyAvailable: boolean;
  rankTheme: import("@/components/path/rankTheme").RankTheme;
  themeMode: import("@/context/ThemeContext").ThemeMode;
}) {
  const { isOpenTestingEnabled } = useDevTools();
  const shapeR = rs(shapeRadius(rankTheme.stepShape));
  const effectiveStatus =
    isOpenTestingEnabled && item.status === "locked"
      ? "available"
      : item.status;
  const isAvail = effectiveStatus === "available";
  const isDone = effectiveStatus === "completed";
  const isLocked = effectiveStatus === "locked";
  // Free plan: modules past FREE_PATH_MODULES open the subscription instead
  const { hasRoyal, loaded: planLoaded } = useRoyalAccess();
  const paywalled = planLoaded && !hasRoyal && !isOpenTestingEnabled && item.module > FREE_PATH_MODULES && !isDone;
  const isDark = themeMode === "dark";

  // Skip entry animation for: completed rows, rows beyond the first few,
  // and any row that is only "available" because of the Open Testing override
  // (otherwise the calm Path turns into a stagger storm of 335 animations).
  const isOverridden = isOpenTestingEnabled && item.status === "locked";
  const animateEntry = !isDone && !isOverridden && index < ENTRY_ANIM_MAX;

  // Entry animation is opacity-only: scale/translate transforms would detach
  // the tile from the snake thread during mount and can leave the tile
  // rasterized/blurry on web.
  const entryOpacity = useSharedValue(animateEntry ? 0 : 1);

  useEffect(() => {
    if (!animateEntry) return;
    const delay = index * 40;
    entryOpacity.value = withDelay(delay, withTiming(1, { duration: 260 }));
    return () => {
      cancelAnimation(entryOpacity);
    };
  }, []);

  const entryStyle = useAnimatedStyle(() => ({
    opacity: entryOpacity.value,
  }));
  const riseStyle = useIntroFadeIn(intro, ord);
  const stampStyle = useIntroStamp(intro, ord);

  // Glow only on the single naturally-available step (never on overridden ones).
  const showGlow = isNaturallyAvailable && item.status === "available";

  const levelColor = item.color;
  const levelColorDark = item.colorDark;

  const faceColor = isDone ? levelColor : isAvail ? levelColor : "#E8E8EE";
  const sideColor = isDone
    ? levelColorDark
    : isAvail
      ? levelColorDark
      : "#CACAD4";
  // Figma 232:2272: completed / active bricks are filled with the module
  // colour and always carry white ink (title 100%, subtitle 78%, icon white
  // with cut-outs in the brick colour).
  const onFace = "#FFFFFF";
  const textColor = isLocked ? "#A0A0B0" : onFace;
  const iconColor = isLocked ? "#B0B0C0" : onFace;

  const gradTop = isDone
    ? lightenColor(levelColor, 18)
    : isAvail
      ? lightenColor(levelColor, 22)
      : "#F2F2F6";
  const gradBot = faceColor;
  const sideTop = isLocked ? "#C4C4CF" : levelColor;
  const sideBottom = isLocked ? "#D9E1F0" : wallTint(levelColor);

  // Volumetric brick (reference: soft rounded 3D block). The face sits on a
  // DEPTH-tall side wall; pressing pushes the face down into the wall, and on
  // release the whole block tumbles in 3D and springs back before the level
  // opens. Locked bricks only wobble ("not yet").
  // The sink animates `top` (a layout prop) — never a transform — because
  // transforms rasterize the tile on web and leave it blurry. The 3D tumble
  // (rotateX / rotateY) is native-only for the same reason.
  const press = useSharedValue(0);
  const tiltX = useSharedValue(0);
  const tiltY = useSharedValue(0);
  const native = Platform.OS !== "web";

  const sinkDepth = rs(DEPTH) * 0.8;
  const faceSinkStyle = useAnimatedStyle(() => {
    // the press, or the new-rank intro pop (whichever is deeper)
    const introSink = intro ? introSinkAt(intro.value, ord) : 0;
    return { top: Math.max(press.value, introSink) * sinkDepth + Math.min(0, introSink) * sinkDepth };
  }, [ord]);
  const tumbleStyle = useAnimatedStyle(() =>
    native
      ? {
          transform: [
            { perspective: 700 },
            { rotateX: `${tiltX.value}deg` },
            { rotateY: `${tiltY.value}deg` },
          ],
        }
      : {},
  );

  const handlePressIn = () => {
    if (isLocked) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      playUi("locked");
      return;
    }
    playUi("tapPrimary");
    press.value = withTiming(1, { duration: 90, easing: Easing.out(Easing.quad) });
    if (native) tiltX.value = withTiming(10, { duration: 90 });
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    } else {
      Haptics.webVibrate(20);
    }
  };

  const handlePressOut = () => {
    if (isLocked) return;
    press.value = withSpring(0, { damping: 9, stiffness: 260 });
    if (native) {
      tiltX.value = withSpring(0, { damping: 7, stiffness: 180 });
      tiltY.value = withSequence(
        withTiming(item.module % 2 === 0 ? 16 : -16, { duration: 120 }),
        withSpring(0, { damping: 6, stiffness: 170 }),
      );
    }
  };

  const wobble = () => {
    if (!native) return;
    tiltY.value = withSequence(
      withTiming(-9, { duration: 60 }),
      withTiming(9, { duration: 90 }),
      withTiming(-5, { duration: 80 }),
      withSpring(0, { damping: 8, stiffness: 220 }),
    );
  };

  const handlePress = () => {
    if (paywalled && !isLocked) {
      router.push("/subscription");
      return;
    }
    if (isLocked) {
      wobble();
      return;
    }
    // Let the tumble play before the level screen covers the Path.
    setTimeout(openLevel, native ? 200 : 0);
  };

  const openLevel = () => {
    if (item.id.startsWith("showtime")) {
      router.push({
        pathname: "/showtime-stage",
        params: { levelId: item.id, mode: "game" },
      });
      return;
    }
    if (item.id.startsWith("vocabulary")) {
      router.push({
        pathname: "/vocabulary-level",
        params: { levelId: item.id, moduleId: String(item.module) },
      });
      return;
    }
    // All Path interview levels (modules 1 through 67) use the standard 3-task
    // level screen.
    router.push({ pathname: "/level/[id]", params: { id: item.id } });
  };

  return (
    <Animated.View style={[entryStyle, riseStyle, { position: "relative" }]}>
      {showGlow && <GlowRing color={levelColor} radius={shapeR} />}

      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}`}
        accessibilityState={{ disabled: isLocked }}
        style={styles.stepOuter}
      >
       <Animated.View style={tumbleStyle}>
        {/* Side wall: the brick's thickness, fading from the brick colour into a
            cool light tint like the reference block. */}
        {/* Wall edge: the same gradient darkened like the face outline, laid
            under the wall so 4pt of it shows on the left and right — opaque,
            so it never doubles up with the face outline into a seam. */}
        <ExpoLinearGradient
          pointerEvents="none"
          colors={[
            mixHex(sideTop, "#000000", EDGE_DARKEN),
            mixHex(sideTop, "#000000", EDGE_DARKEN),
            mixHex(sideBottom, "#000000", EDGE_DARKEN),
          ]}
          locations={[0, (STEP_H - DEPTH) / STEP_H, 1]}
          style={[styles.stepSideEdge, { borderRadius: shapeR + rs(STROKE_OUT) }]}
        />
        <ExpoLinearGradient
          pointerEvents="none"
          colors={[sideTop, sideTop, sideBottom]}
          // Only the bottom DEPTH pt peeks out under the face, so the fade has
          // to start exactly there.
          locations={[0, (STEP_H - DEPTH) / STEP_H, 1]}
          style={[styles.stepSide, { borderRadius: Math.max(0, shapeR - rs(STROKE_OUT)) }]}
        />
        <Animated.View style={[styles.stepFaceWrap, faceSinkStyle]}>
        <View style={[styles.stepFace, { borderRadius: shapeR }]}>
          {/* Solid color fill — flat, no glass, no gradient. */}
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: shapeR, backgroundColor: faceColor },
            ]}
          />
          {showGlow && <BrickSheen />}

          <Animated.View style={[styles.stepLeft, stampStyle]}>
            {levelIconKind(item.id) ? (
              // Level glyph in every not-yet-completed state (locked bricks
              // used to show a padlock). Cut-outs take the face colour.
              <LevelIcon levelId={item.id} color={iconColor} hole={faceColor} />
            ) : isDone ? (
              <Ionicons name="checkmark" size={rs(22)} color={iconColor} />
            ) : isLocked ? (
              <Ionicons name="lock-closed" size={rs(20)} color={iconColor} />
            ) : (
              <Ionicons name={item.icon as any} size={rs(22)} color={iconColor} />
            )}
          </Animated.View>

          <Animated.View style={[styles.stepCenter, stampStyle]}>
            <Text
              style={[
                styles.stepTitle,
                { color: textColor, fontFamily: rankTheme.fontFamilyTitle },
              ]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            <Text
              style={[
                styles.stepSub,
                {
                  color: isLocked
                    ? "#B8B8C8"
                    : "rgba(255,255,255,0.78)",
                  fontFamily: rankTheme.fontFamily,
                },
              ]}
              numberOfLines={item.id?.startsWith("reading") ? 2 : 1}
              adjustsFontSizeToFit={item.id?.startsWith("reading")}
              minimumFontScale={0.7}
            >
              {item.subtitle}
            </Text>
          </Animated.View>
        </View>
        <BrickStroke
          width={rs(STEP_W)}
          height={rs(STEP_H)}
          radius={shapeR}
          brick={levelColor}
          variant={isLocked ? "locked" : isAvail && showGlow ? "active" : "completed"}
        />
        </Animated.View>
       </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

// Bottom colour of a brick's wall: a soft neighbour hue in the SAME temperature
// family, so warm bricks fade warm and cool bricks fade cool.
//   red / coral   → apricot        orange        → butter
//   yellow / olive→ peach          yellow-green  → butter-lime
//   green         → aqua           teal / cyan   → sky
//   blue          → periwinkle     violet        → lavender
//   magenta / pink→ rose
function wallTint(hex: string): string {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  const r = ((n >> 16) & 0xff) / 255, g = ((n >> 8) & 0xff) / 255, b = (n & 0xff) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  const target =
    h < 20 || h >= 345 ? 28 // red / coral → apricot
    : h < 45 ? 46 // orange → butter
    : h < 75 ? 30 // yellow / olive → peach
    : h < 110 ? 58 // yellow-green → butter-lime
    : h < 160 ? 172 // green → aqua
    : h < 200 ? 206 // teal / cyan → sky
    : h < 250 ? 238 // blue → periwinkle
    : h < 295 ? 262 // violet → lavender
    : 340; // magenta / pink → rose
  return hslHex(target, 0.78, 0.84);
}

function hslHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (v: number) => Math.round((v + m) * 255);
  return `#${((1 << 24) | (to(r) << 16) | (to(g) << 8) | to(b)).toString(16).slice(1)}`;
}

function lightenColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(
    255,
    ((num >> 16) & 0xff) + Math.round((255 * percent) / 100),
  );
  const g = Math.min(
    255,
    ((num >> 8) & 0xff) + Math.round((255 * percent) / 100),
  );
  const b = Math.min(255, (num & 0xff) + Math.round((255 * percent) / 100));
  return `rgb(${r},${g},${b})`;
}

function ModuleDividerBase({
  moduleNum,
  colors,
  lang,
}: {
  moduleNum: number;
  colors: import("@/constants/colors").AppColors;
  lang: Lang;
}) {
  const { theme } = useTheme();
  const mc = MODULE_COLORS[moduleNum];
  const quote = getModuleQuote(moduleNum, lang);
  if (!mc || !quote) return null;

  return (
    <View style={styles.moduleDivider}>
      {/* No box, no colored number circle, no vertical dashes — just the module
          number and text on the Path background. */}
      {/* Figma 232:2272 binds the number to accent/ink (gold on dark, ink on light). */}
      <Text style={[styles.moduleNumText, { color: theme.accentInk, fontFamily: "Geologica_700Bold" }]}>
        {moduleNum}
      </Text>
      {/* Module names exist in RU and KK (Show Time content); EN skips the title. */}
      {getModuleName(moduleNum, lang) ? (
        <Text
          style={{
            color: colors.text,
            fontFamily: "Geologica_700Bold",
            fontSize: rs(16),
            textAlign: "center",
          }}
        >
          {getModuleName(moduleNum, lang)}
        </Text>
      ) : null}
      <Text
        style={[
          styles.moduleQuoteText,
          { color: colors.text, fontFamily: "Geologica_500Medium" },
        ]}
      >
        {quote}
      </Text>
    </View>
  );
}

// The Path re-renders every ~40pt of scroll (tint anchor / FAB direction) and
// on every progress change; without memo that re-rendered every brick, its
// SVG icon + stroke and every connector each time. Rows only need to render
// when their own data changes. (StepBlock still subscribes to DevTools itself,
// so Open Testing re-renders it.)
function IntroRise({ intro, ord, children }: { intro: SharedValue<number>; ord: number; children: React.ReactNode }) {
  const style = useIntroRise(intro, ord);
  return <Animated.View style={style}>{children}</Animated.View>;
}

const SnakeConnector = React.memo(SnakeConnectorBase);
const ModuleDivider = React.memo(ModuleDividerBase);
const StepBlock = React.memo(
  StepBlockBase,
  (a, b) =>
    a.index === b.index &&
    a.ord === b.ord &&
    a.totalDone === b.totalDone &&
    a.isNaturallyAvailable === b.isNaturallyAvailable &&
    a.colors === b.colors &&
    a.rankTheme === b.rankTheme &&
    a.themeMode === b.themeMode &&
    a.item.id === b.item.id &&
    a.item.status === b.item.status &&
    a.item.title === b.item.title &&
    a.item.subtitle === b.item.subtitle &&
    a.item.icon === b.item.icon &&
    a.item.color === b.item.color &&
    a.item.colorDark === b.item.colorDark &&
    a.item.module === b.item.module &&
    a.item.tasksDone === b.item.tasksDone,
);

export default function PathScreen() {
  const { colors, colorScheme, themeMode } = useAppColors();
  const dailyTip = useDailyTip();
  // Oscar's «welcome to Royal» goes first; the daily tip waits for it.
  const royalWelcome = useRoyalWelcome();
  const isDark = themeMode === "dark";
  const insets = useSafeAreaInsets();
  const {
    levels: allLevels,
    currentRank,
    setCurrentRank,
    portalCompleted,
  } = useGame();
  const { isOpenTestingEnabled } = useDevTools();
  const { t, lang } = useLang();
  const scrollRef = useRef<React.ComponentRef<typeof Animated.ScrollView>>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const scrollTopInset = topPad + rs(12);

  // Filter the path to the user's CURRENT rank — each rank is its own world.
  const rankBounds = RANKS_MODULAR[Math.max(0, Math.min(4, currentRank - 1))];
  const rankTheme = getRankTheme(currentRank);
  const levels = allLevels.filter(
    (l) =>
      l.module >= rankBounds.fromSection && l.module <= rankBounds.toSection,
  );
  const completedCount = levels.filter((l) => l.completed).length;
  const allDone = completedCount === levels.length;
  const portalDone = !!portalCompleted[currentRank];
  const portalStatus: "locked" | "available" | "completed" = portalDone
    ? "completed"
    : allDone
      ? "available"
      : "locked";

  const stepsBottomToTop: StepItem[] = [...levels]
    .sort((a, b) => a.levelNumber - b.levelNumber)
    .map((l) => {
      // Tile ("brick") colour comes from the curated Path palette, per module.
      const brick = getPathBrickColor(l.module, isDark);
      return {
        id: l.id,
        levelNumber: l.levelNumber,
        title: l.title,
        subtitle: l.subtitle,
        icon: l.icon,
        status: l.status,
        tasksDone: l.tasks.filter((t) => t.status === "completed").length,
        color: brick,
        colorDark: darkenHex(brick, 0.3),
        module: l.module,
      };
    });

  const stepsTopToBottom = [...stepsBottomToTop].reverse();

  const renderItems: Array<{
    type: string;
    moduleNum?: number;
    step?: StepItem;
    globalIndex?: number;
    side?: "left" | "right";
    toSide?: "left" | "right" | "center";
    isLast?: boolean;
    /** True when the next row is a module divider — suppress the dangling thread. */
    nextIsDivider?: boolean;
    /** True when the row right below is a completed level. */
    lowerDone?: boolean;
    key: string;
  }> = [];

  // The Final Portal is the rank-terminal "7th level" — it lives at the end
  // of the last module of the rank. Because the path renders top-to-bottom
  // (newest module first), the portal is the very first item in renderItems.
  // No door on the map: the rank's door only appears in the rank-up scene,
  // played when the last level of the rank is finished.
  const lastModule = rankBounds.toSection;
  if (MODULE_COLORS[lastModule]) {
    renderItems.push({
      type: "divider",
      moduleNum: lastModule,
      key: `div_${lastModule}`,
    });
  }

  let currentModule = lastModule;
  let gIdx = 0;
  for (const item of stepsTopToBottom) {
    if (item.module !== currentModule) {
      if (MODULE_COLORS[item.module]) {
        renderItems.push({
          type: "divider",
          moduleNum: item.module,
          key: `div_${item.module}`,
        });
      }
      currentModule = item.module;
    }
    const origIdx = stepsBottomToTop.length - 1 - gIdx;
    const side = getSide(origIdx);
    renderItems.push({
      type: "step",
      step: item,
      globalIndex: gIdx,
      side,
      isLast: gIdx === stepsTopToBottom.length - 1,
      key: item.id,
    });
    gIdx++;
  }

  // Point each connector's snake thread at the row that immediately follows it,
  // so it curves toward the next step's side (or the centered divider/portal
  // card when a module boundary comes next).
  const rowSide = (
    r: (typeof renderItems)[number],
  ): "left" | "right" | "center" => (r.type === "step" ? r.side ?? "right" : "center");
  for (let i = 0; i < renderItems.length; i++) {
    const r = renderItems[i];
    if (r.type !== "step" && r.type !== "portal") continue;
    const next = renderItems[i + 1];
    if (next) r.toSide = rowSide(next);
    // A module boundary (divider next, or end of list) has no brick to connect
    // to — mark it so the connector isn't drawn as a dangling stub.
    r.nextIsDivider = !next || next.type === "divider";
    // The thread below a row leads down to the previous level; it is "walked"
    // (module colour) once that lower level is completed — Figma 232:2272.
    r.lowerDone = next?.type === "step" && next.step?.status === "completed";
  }

  const activeStep = renderItems.find(
    (ri) => ri.type === "step" && ri.step?.status === "available",
  )?.step;
  const activeKey = activeStep?.id;

  // The module the active level belongs to — the default anchor for the
  // background gradient (see the bgModule computation further down, after the
  // in-view module is known).
  const activeModule = activeStep?.module ?? rankBounds.toSection;

  const itemYRef = useRef<Record<string, number>>({});
  const lastScrolledCount = useRef(-1);
  // While true, the map keeps itself pinned to the active step. Set on every
  // focus and held until the player grabs the scroll themselves — this is what
  // makes the map land on the current module instead of being bounced back to
  // the top by the tall content's late layout passes (fonts/images reflowing).
  const autoPinRef = useRef(true);


  const scrollToY = useCallback(
    (y: number) => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - scrollTopInset),
        animated: true,
      });
    },
    [scrollTopInset],
  );

  const scrollToActive = useCallback(
    (force: boolean, animated: boolean = true) => {
      if (isOpenTestingEnabled) return;
      if (!activeKey) return;
      if (!force && lastScrolledCount.current === completedCount) return;
      const tryScroll = (attempt: number) => {
        const y = itemYRef.current[activeKey];
        if (typeof y === "number") {
          lastScrolledCount.current = completedCount;
          scrollRef.current?.scrollTo({
            y: Math.max(0, y - scrollTopInset),
            animated,
          });
        } else if (attempt < 12) {
          setTimeout(() => tryScroll(attempt + 1), 80);
        }
      };
      tryScroll(0);
    },
    [activeKey, completedCount, scrollTopInset, isOpenTestingEnabled],
  );

  useFocusEffect(
    useCallback(() => {
      // Entering the map: re-enable pinning and jump straight to the current
      // module (instant, no long animation across the whole ladder).
      autoPinRef.current = true;
      lastScrolledCount.current = -1;
      scrollToActive(true, false);
    }, [scrollToActive]),
  );

  // After a rank change (e.g. «Перейти в следующий ранг») open the new rank at
  // its start — the bottom of the ladder, where its first level is. Covers
  // Open Testing (no auto-scroll) and a rank whose levels aren't unlocked yet.
  const prevRankRef = useRef(currentRank);
  const intro = useSharedValue(-1);
  useEffect(() => {
    const changed = prevRankRef.current !== currentRank;
    prevRankRef.current = currentRank;
    // on first mount only when there is no active level to pin to
    if (!changed && activeKey) return;
    // a new rank builds itself: hide its lowest rows right away, then play
    // the intro once the map has settled at the bottom
    if (changed) {
      cancelAnimation(intro);
      intro.value = 0;
    }
    // twice: the tall map is still reflowing right after the switch
    const a = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 120);
    const b = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 600);
    const c = changed
      ? setTimeout(() => {
          intro.value = withTiming(INTRO_TOTAL, { duration: INTRO_TOTAL, easing: Easing.linear }, (done) => {
            if (done) intro.value = -1;
          });
        }, 700)
      : undefined;
    return () => {
      clearTimeout(a);
      clearTimeout(b);
      if (c) clearTimeout(c);
    };
  }, [currentRank]); // eslint-disable-line react-hooks/exhaustive-deps

  const [scrollY, setScrollY] = useState(0);
  const [viewportH, setViewportH] = useState(0);
  const scrollYSV = useSharedValue(0);
  const lastReportedSV = useSharedValue(0);
  const [contentH, setContentH] = useState(0);
  // Bumped each time a new item Y is measured, so the visible-section
  // computation re-runs once the layout pass finishes for new rows.
  const [measureTick, setMeasureTick] = useState(0);
  const fabAnim = useSharedValue(0);

  const firstStepModule = stepsTopToBottom[0]?.module ?? 1;
  const probeY = scrollY + scrollTopInset + rs(24);
  let visibleSectionNum = firstStepModule;
  for (let i = 0; i < renderItems.length; i++) {
    const ri = renderItems[i];
    const y = itemYRef.current[ri.key];
    if (typeof y !== "number") continue;
    if (y <= probeY) {
      if (ri.type === "step" && ri.step) visibleSectionNum = ri.step.module;
      else if (ri.type === "divider" && ri.moduleNum)
        visibleSectionNum = ri.moduleNum;
    } else {
      break;
    }
  }
  // Tint anchor = lowest-numbered module that still has ANY step visible
  // in the scroll viewport. As long as the current module's last step
  // (vocabulary, top of the module group visually) is still on screen,
  // the tint stays locked. The color only starts transitioning once the
  // whole module has scrolled off the bottom of the viewport.
  const STEP_ROW_APPROX = rs(96);
  let tintAnchorModule: number | null = null;
  if (viewportH > 0) {
    const visibleTop = scrollY + scrollTopInset;
    const visibleBottom = scrollY + viewportH;
    for (const ri of renderItems) {
      if (ri.type !== "step" || !ri.step) continue;
      const y = itemYRef.current[ri.key];
      if (typeof y !== "number") continue;
      const bottom = y + STEP_ROW_APPROX;
      const isVisible = bottom > visibleTop && y < visibleBottom;
      if (!isVisible) continue;
      if (tintAnchorModule === null || ri.step.module < tintAnchorModule) {
        tintAnchorModule = ri.step.module;
      }
    }
  }
  if (tintAnchorModule === null) tintAnchorModule = visibleSectionNum;
  // Reference measureTick so the React Compiler doesn't strip the dependency.
  void measureTick;

  // --- Path background (one flat theme color) -------------------------------
  // The ladder sits on the app's own background: light in the light theme,
  // dark in the dark theme, the same on every module. The per-module palette
  // no longer paints the background at all — only the level bricks still carry
  // their module's color.
  //
  // `bgModule` is still tracked, because it anchors the symbol pattern layer
  // (currently switched off, see PATH_PATTERN_BG) and drives the lock-in haptic
  // just below.
  //   • Normal play: pinned to the ACTIVE level's module.
  //   • Open Testing: follows the module currently IN VIEW, so a tester can
  //     scroll the map and watch the anchor move.
  const bgModule = isOpenTestingEnabled ? tintAnchorModule : activeModule;
  const curBgColor = colors.background;

  // Tactile "lock-in" — when the tint anchor module flips (i.e. the
  // previous module has fully scrolled off the viewport), fire a chunky
  // double-tap haptic so the player physically feels they've "snapped"
  // onto the next module. Discourages aimlessly skimming between
  // modules; rewards committing to one. Native only (no web vibration).
  const lockHapticPrevRef = useRef<number | null>(null);
  useEffect(() => {
    if (rankTheme.index !== 1) return;
    const prev = lockHapticPrevRef.current;
    if (prev !== null && prev !== tintAnchorModule) {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
        setTimeout(() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
            () => {},
          );
        }, 70);
      }
    }
    lockHapticPrevRef.current = tintAnchorModule;
  }, [tintAnchorModule, rankTheme.index]);
  const recordItemY = useCallback((key: string, y: number) => {
    if (itemYRef.current[key] === y) return;
    itemYRef.current[key] = y;
    setMeasureTick((n) => (n + 1) % 1000000);
  }, []);

  const activeY = activeKey ? itemYRef.current[activeKey] : undefined;

  // Keep the view glued to the active step while auto-pin is on. The tall map
  // reflows several times after mount (fonts, step images, divider layout); each
  // reflow changes the active step's measured Y, and without this the content
  // would settle back near the top. Instant scroll = no visible bounce. Once the
  // player drags the map themselves we stop pinning (see onScrollBeginDrag).
  useEffect(() => {
    if (!autoPinRef.current || isOpenTestingEnabled) return;
    if (typeof activeY !== "number") return;
    scrollRef.current?.scrollTo({
      y: Math.max(0, activeY - scrollTopInset),
      animated: false,
    });
  }, [activeY, scrollTopInset, isOpenTestingEnabled]);

  const ROW_H = rs(80);
  let direction: "up" | "down" | null = null;
  if (
    !isOpenTestingEnabled &&
    activeKey &&
    typeof activeY === "number" &&
    viewportH > 0
  ) {
    const topVisible = scrollY + scrollTopInset;
    const bottomVisible = scrollY + viewportH - rs(120);
    if (activeY + ROW_H < topVisible) direction = "up";
    else if (activeY > bottomVisible) direction = "down";
  }
  const showFab = direction !== null;

  useEffect(() => {
    fabAnim.value = withTiming(showFab ? 1 : 0, { duration: 180 });
  }, [showFab, fabAnim]);

  const fabStyle = useAnimatedStyle(() => ({
    opacity: fabAnim.value,
    transform: [{ scale: 0.85 + fabAnim.value * 0.15 }],
  }));

  const onFabPress = useCallback(() => {
    if (typeof activeY !== "number") return;
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
    lastScrolledCount.current = -1;
    scrollToY(activeY);
  }, [activeY, scrollToY]);

  // Throttle scroll → React state updates. Native scroll itself stays
  // 60fps (driven by the platform); we only re-render the JS tree when
  // the scroll position has moved enough to potentially change the
  // tint anchor module. A 40px threshold is well under one step row
  // (~100px) so the anchor still flips on time, but cuts re-renders
  // by ~10× during a fling — which is the main cause of device heat.
  const lastReportedYRef = useRef(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollYSV.value = e.contentOffset.y;
      const yy = e.contentOffset.y;
      if (Math.abs(yy - lastReportedSV.value) >= 40) {
        lastReportedSV.value = yy;
        runOnJS(setScrollY)(yy);
      }
    },
  });
  const onScrollEndEvt = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      lastReportedYRef.current = y;
      setScrollY(y);
    },
    [],
  );
  const onSvLayout = useCallback((e: LayoutChangeEvent) => {
    setViewportH(e.nativeEvent.layout.height);
  }, []);

  const handlePortalPress = useCallback(() => {
    // Open Testing: the door always opens and replays the rank-up cut-scene
    // as a preview (no rank change).
    if (isOpenTestingEnabled && portalStatus !== "available") {
      router.push("/rank-up?preview=1");
      return;
    }
    if (portalStatus === "locked") return;
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
    }
    // Pressing an unlocked portal goes straight to the rank-up screen where
    // the player advances to the next rank.
    router.push("/rank-up");
  }, [portalStatus, isOpenTestingEnabled]);

  // Base color under the full-screen background layer — only visible for the
  // split second before it mounts, so it uses the very same token and there is
  // nothing to flash between the two.
  const containerBg = colors.background;

  return (
    <View style={[styles.container, { backgroundColor: containerBg }]}>
      <PathGradientBackground color={curBgColor} themeMode={themeMode} />
      <PathPatternBackground moduleNum={bgModule} bg={curBgColor} />
      {isOpenTestingEnabled && (
        <>
        <View
          style={[
            styles.devRankSwitcher,
            { top: topPad + rs(4), backgroundColor: rankTheme.accent + "E6" },
          ]}
          pointerEvents="box-none"
        >
          <Pressable
            onPress={() => {
              if (currentRank <= 1) return;
              if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
              setCurrentRank(currentRank - 1);
            }}
            disabled={currentRank <= 1}
            accessibilityRole="button"
            accessibilityLabel="Previous rank"
            testID="dev-rank-prev"
            hitSlop={rs(8)}
            style={[styles.devRankBtn, { opacity: currentRank <= 1 ? 0.35 : 1 }]}
          >
            <Ionicons name="chevron-back" size={rs(16)} color="#fff" />
          </Pressable>
          <View style={styles.devRankLabelCol}>
            <Text style={[styles.devRankKicker, { fontFamily: "Geologica_600SemiBold" }]}>
              DEV · RANK
            </Text>
            <Text style={[styles.devRankValue, { fontFamily: "Geologica_700Bold" }]}>
              {currentRank} / 5 ·{" "}
              {t(getRankForSection(rankBounds.fromSection).nameKey as any)}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              if (currentRank >= 5) return;
              if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
              setCurrentRank(currentRank + 1);
            }}
            disabled={currentRank >= 5}
            accessibilityRole="button"
            accessibilityLabel="Next rank"
            testID="dev-rank-next"
            hitSlop={rs(8)}
            style={[styles.devRankBtn, { opacity: currentRank >= 5 ? 0.35 : 1 }]}
          >
            <Ionicons name="chevron-forward" size={rs(16)} color="#fff" />
          </Pressable>
        </View>
        {/* Background preview readout — in Open Testing the background follows
            the module currently in view, so scrolling the map cycles through
            every module's color. */}
        <View
          style={[
            styles.devBgReadout,
            { top: topPad + rs(50) },
          ]}
          pointerEvents="none"
        >
          <Text
            style={[styles.devRankKicker, { fontFamily: "Geologica_600SemiBold" }]}
          >
            DEV · МОДУЛЬ · прокрути карту
          </Text>
          <View style={styles.devBgReadoutRow}>
            {/* The background is one flat theme color now, so the swatch shows
                the module's BRICK color — the only part of the palette the
                Path still uses. */}
            <View
              style={[
                styles.devBgSwatch,
                { backgroundColor: getPathBrickColor(bgModule, isDark) },
              ]}
            />
            <Text
              style={[styles.devRankValue, { fontFamily: "Geologica_700Bold" }]}
            >
              модуль {bgModule} · ступени{" "}
              {getPathBrickColor(bgModule, isDark)}
            </Text>
          </View>
        </View>
        </>
      )}

      <Animated.ScrollView
        ref={scrollRef}
        onContentSizeChange={(_w, h) => {
          setContentH(h);
          // While pinning, force an instant re-pin to the active step as the
          // tall content settles. Afterwards keep the original completion-driven
          // (animated, guarded) scroll behavior.
          if (autoPinRef.current) scrollToActive(true, false);
          else scrollToActive(false);
        }}
        onScroll={scrollHandler}
        onScrollBeginDrag={() => {
          // Player took control of the scroll — stop auto-pinning so we don't
          // fight their dragging. Pinning resumes next time the map is focused.
          autoPinRef.current = false;
        }}
        onScrollEndDrag={onScrollEndEvt}
        onMomentumScrollEnd={onScrollEndEvt}
        scrollEventThrottle={16}
        onLayout={onSvLayout}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: scrollTopInset, paddingBottom: bottomPad + rs(110) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {renderItems.map((ri, i) => {
          const fromBottom = renderItems.length - 1 - i;
          const ord = fromBottom < INTRO.rows ? fromBottom : -1;
          if (ri.type === "divider") {
            return (
              <AnimatedRow
                key={ri.key}
                scrollY={scrollYSV}
                viewportH={viewportH}
                onLayoutY={(y) => recordItemY(ri.key, y)}
              >
                <IntroRise intro={intro} ord={ord}>
                  <ModuleDivider
                    moduleNum={ri.moduleNum ?? 1}
                    colors={colors}
                    lang={lang}
                  />
                </IntroRise>
              </AnimatedRow>
            );
          }
          if (ri.type === "portal") {
            return (
              <AnimatedRow
                key={ri.key}
                scrollY={scrollYSV}
                viewportH={viewportH}
                onLayoutY={(y) => recordItemY(ri.key, y)}
              >
                <View style={styles.portalRow}>
                  <FinalPortal
                    theme={rankTheme}
                    status={portalStatus}
                    devPreview={isOpenTestingEnabled}
                    onPress={handlePortalPress}
                    testID="rank-final-portal"
                  />
                </View>
                {!ri.nextIsDivider && (
                <SnakeConnector
                  fromSide="center"
                  toSide={ri.toSide ?? "right"}
                  color={
                    portalStatus === "available"
                      ? rankTheme.accent
                      : portalStatus === "completed"
                        ? rankTheme.accent + "AA"
                        : PATH_CONNECTOR[themeMode]
                  }
                />
                )}
              </AnimatedRow>
            );
          }
          const item = ri.step;
          if (!item) return null;
          const side = ri.side ?? "right";
          const isLast = ri.isLast ?? false;
          const idx = ri.globalIndex ?? 0;
          return (
            <AnimatedRow
              key={ri.key}
              scrollY={scrollYSV}
              viewportH={viewportH}
              onLayoutY={(y) => recordItemY(ri.key, y)}
            >
              <View
                style={[
                  styles.stepRow,
                  {
                    justifyContent:
                      side === "right" ? "flex-end" : "flex-start",
                  },
                ]}
              >
                <StepBlock
                  item={item}
                  index={idx}
                  totalDone={completedCount}
                  colors={colors}
                  isNaturallyAvailable={ri.key === activeKey}
                  rankTheme={rankTheme}
                  themeMode={themeMode}
                  intro={intro}
                  ord={ord}
                />
              </View>

              {!isLast && !ri.nextIsDivider && (
                <SnakeConnector
                  fromSide={side}
                  toSide={ri.toSide ?? (side === "right" ? "left" : "right")}
                  color={ri.lowerDone ? item.color : PATH_CONNECTOR[themeMode]}
                  intro={intro}
                  ord={ord}
                />
              )}
            </AnimatedRow>
          );
        })}

        <View style={styles.bottomHint}>
          <Ionicons
            name="arrow-up-outline"
            size={rs(14)}
            color={colors.textMuted}
          />
          <Text
            style={[
              styles.bottomHintText,
              { color: colors.textMuted, fontFamily: "Geologica_400Regular" },
            ]}
          >
            {t("startFromBottom")}
          </Text>
        </View>
      </Animated.ScrollView>


      <Animated.View
        pointerEvents={showFab ? "auto" : "none"}
        style={[
          styles.fab,
          {
            bottom: bottomPad + rs(90),
            backgroundColor:
              colorScheme === "dark"
                ? "rgba(255,255,255,0.10)"
                : "rgba(15,18,32,0.32)",
          },
          fabStyle,
        ]}
      >
        <Pressable
          onPress={onFabPress}
          accessibilityRole="button"
          accessibilityLabel={t("tabPath")}
          style={styles.fabPress}
        >
          <Ionicons
            name={direction === "up" ? "chevron-up" : "chevron-down"}
            size={rs(16)}
            color="#FFFFFF"
          />
        </Pressable>
      </Animated.View>

      <DailyTipOverlay
        visible={dailyTip.open && royalWelcome.checked && !royalWelcome.active}
        onClose={dailyTip.close}
        tip={dailyTip.tip}
      />
      <RoyalWelcomeOverlay visible={royalWelcome.active} onClose={royalWelcome.close} />
    </View>
  );
}

const STEP_W = 212;
const STEP_H = 64;
// Thickness of the volumetric brick (side wall under the face).
const DEPTH = 14;
// Half of BrickStroke's 4pt centred stroke — how far the outline sits outside the face.
const STROKE_OUT = 2;
// How far the snake thread continues behind the bricks it joins.
const THREAD_OVER = 24;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 0 },
  portalRow: { alignItems: "center", marginBottom: 0 },
  verticalLine: {
    width: 2,
    height: 24,
    alignSelf: "center",
    borderRadius: 1,
    marginVertical: 0,
  },
  moduleDivider: {
    alignItems: "center",
    marginTop: 16,
    marginBottom: 36,
    gap: 6,
  },
  moduleDividerLine: {
    width: 2,
    height: 16,
    borderRadius: 1,
  },
  moduleQuoteCard: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    gap: 8,
    overflow: "hidden",
    width: "86%",
  },
  moduleNumBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  moduleNumText: {
    fontSize: 14,
    color: "#fff",
  },
  moduleQuoteText: {
    fontSize: 14,
    textAlign: "center",
    fontStyle: "italic",
    lineHeight: 20,
  },
  stepRow: {
    flexDirection: "row",
    marginVertical: 0,
    zIndex: 1, // above the snake thread, which runs on behind the brick
  },
  stepOuter: {
    position: "relative",
    width: STEP_W,
    height: STEP_H + DEPTH,
  },
  stepFaceWrap: {
    position: "absolute",
    left: 0,
    width: STEP_W,
    height: STEP_H,
    zIndex: 1,
  },
  // The wall edge is as wide as the face's outer outline (BrickStroke draws a
  // 4pt stroke centred on the face edge, so it sticks out STROKE_OUT on each
  // side); the wall itself sits inset by the full 4pt on the left and right, so
  // the edge shows only on the sides — not on the bottom.
  stepSideEdge: {
    position: "absolute",
    left: -STROKE_OUT,
    top: DEPTH,
    width: STEP_W + STROKE_OUT * 2,
    height: STEP_H,
  },
  stepSide: {
    position: "absolute",
    left: STROKE_OUT,
    top: DEPTH,
    width: STEP_W - STROKE_OUT * 2,
    height: STEP_H,
  },
  glow: {
    position: "absolute",
    top: 0,
    left: 0,
    width: STEP_W,
    height: STEP_H,
  },
  stepFace: {
    width: STEP_W,
    height: STEP_H,
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 10,
    overflow: "hidden",
    zIndex: 1,
  },
  // Fixed 26×26 slot (LEVEL_ICON_BOX) so every glyph sits at the same scale
  // and the text column always starts at 14 + 26 + 10 = 50.
  stepLeft: { width: 26, height: 26, alignItems: "center", justifyContent: "center" },
  stepIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  stepCenter: { flex: 1, gap: 3 },
  stepTitle: { fontSize: 14 },
  stepSub: { fontSize: 11 },
  bottomHint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 28,
  },
  bottomHintText: { fontSize: 13 },
  illustrationCredit: { fontSize: 10, textAlign: "right", opacity: 0.55, marginTop: 12 },
  fab: {
    position: "absolute",
    right: 16,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: rs(4) },
    elevation: 6,
  },
  fabPress: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
  },
  devRankSwitcher: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    zIndex: 20,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: rs(4) },
    elevation: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  devRankBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  devBgReadout: {
    position: "absolute",
    alignSelf: "center",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    zIndex: 20,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
  },
  devBgReadoutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  devBgSwatch: {
    width: 12,
    height: 12,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
  },
  devRankLabelCol: {
    alignItems: "center",
    minWidth: 120,
  },
  devRankKicker: {
    fontSize: 9,
    color: "rgba(255,255,255,0.85)",
    letterSpacing: 1.2,
  },
  devRankValue: {
    fontSize: 12,
    color: "#fff",
    letterSpacing: 0.3,
  },
});
