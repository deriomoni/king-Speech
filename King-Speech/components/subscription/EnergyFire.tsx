// «Royal energy» background: a deep violet night, flame tongues rising from
// the bottom in three depth layers (violet-magenta far, orange mid, gold near),
// a hot core glow that breathes behind the headline, and embers drifting up.
// Everything moves on the UI thread (Reanimated shared values), plain
// react-native-svg + expo-linear-gradient, so it runs on web and native.
import React, { useEffect, useMemo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, LinearGradient as SvgLinear, RadialGradient, Stop, Path, Rect } from "react-native-svg";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

/** A soft tongue with a slightly bent tip (viewBox 0 0 100 200, base at y=200). */
const TONGUE = "M54 0 C46 34 84 70 92 118 C99 160 80 200 50 200 C20 200 1 160 8 120 C14 84 40 64 38 36 C37 22 46 8 54 0 Z";
/** Inner, brighter heart of a tongue. */
const HEART = "M52 70 C50 96 76 118 76 150 C76 180 64 200 50 200 C36 200 24 180 24 152 C24 124 46 104 52 70 Z";

type FlameSpec = {
  x: number; // left, fraction of width
  w: number; // fraction of width
  h: number; // fraction of height
  colors: [string, string, string]; // base → mid → tip
  heart?: string;
  opacity: number;
  dur: number;
  delay: number;
  flip?: boolean;
};

const FAR: [string, string, string] = ["#FF4FA3", "#A42BB8", "#5B1B9E"];
const MID: [string, string, string] = ["#FFA531", "#FF5C5C", "#D2349E"];
const NEAR: [string, string, string] = ["#FFF1B8", "#FFC233", "#FF7A1A"];

const FLAMES: FlameSpec[] = [
  // far — tall, wide, cool
  { x: -0.22, w: 0.62, h: 0.62, colors: FAR, opacity: 0.55, dur: 1700, delay: 0 },
  { x: 0.2, w: 0.6, h: 0.7, colors: FAR, opacity: 0.5, dur: 2100, delay: 300, flip: true },
  { x: 0.6, w: 0.62, h: 0.6, colors: FAR, opacity: 0.55, dur: 1900, delay: 150 },
  // mid — orange to magenta
  { x: -0.12, w: 0.42, h: 0.44, colors: MID, opacity: 0.85, dur: 1300, delay: 120, flip: true },
  { x: 0.18, w: 0.36, h: 0.5, colors: MID, opacity: 0.8, dur: 1500, delay: 420 },
  { x: 0.46, w: 0.38, h: 0.46, colors: MID, opacity: 0.85, dur: 1400, delay: 0, flip: true },
  { x: 0.74, w: 0.4, h: 0.42, colors: MID, opacity: 0.8, dur: 1250, delay: 260 },
  // near — gold, short and quick, with a white-hot heart
  { x: -0.04, w: 0.3, h: 0.26, colors: NEAR, heart: "#FFE7A3", opacity: 0.95, dur: 900, delay: 80 },
  { x: 0.24, w: 0.26, h: 0.3, colors: NEAR, heart: "#FFE7A3", opacity: 0.95, dur: 1050, delay: 300, flip: true },
  { x: 0.48, w: 0.28, h: 0.24, colors: NEAR, heart: "#FFE7A3", opacity: 0.95, dur: 950, delay: 0 },
  { x: 0.74, w: 0.3, h: 0.28, colors: NEAR, heart: "#FFE7A3", opacity: 0.95, dur: 1100, delay: 180, flip: true },
];

function Flame({ spec, W, H, id }: { spec: FlameSpec; W: number; H: number; id: string }) {
  const w = spec.w * W;
  const h = spec.h * H;
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(
      spec.delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: spec.dur, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.25, { duration: spec.dur * 0.6, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.8, { duration: spec.dur * 0.5, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: spec.dur * 0.9, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
  }, []);
  const st = useAnimatedStyle(() => {
    const sy = 0.84 + v.value * 0.26;
    const sx = 1.06 - v.value * 0.12;
    return {
      opacity: spec.opacity * (0.85 + v.value * 0.15),
      // keep the base planted while the tongue stretches
      transform: [
        { translateY: (h * (1 - sy)) / 2 },
        { scaleY: sy },
        { scaleX: (spec.flip ? -1 : 1) * sx },
        { skewX: `${((v.value - 0.5) * 7).toFixed(3)}deg` },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: spec.x * W, bottom: -h * 0.06, width: w, height: h }, st]}>
      <Svg width={w} height={h} viewBox="0 0 100 200" preserveAspectRatio="none">
        <Defs>
          <SvgLinear id={`${id}g`} x1="0" y1="1" x2="0" y2="0">
            <Stop offset="0" stopColor={spec.colors[0]} stopOpacity="1" />
            <Stop offset="0.45" stopColor={spec.colors[1]} stopOpacity="0.95" />
            <Stop offset="0.82" stopColor={spec.colors[2]} stopOpacity="0.55" />
            <Stop offset="1" stopColor={spec.colors[2]} stopOpacity="0" />
          </SvgLinear>
          {spec.heart ? (
            <SvgLinear id={`${id}h`} x1="0" y1="1" x2="0" y2="0">
              <Stop offset="0" stopColor={spec.heart} stopOpacity="1" />
              <Stop offset="0.7" stopColor={spec.heart} stopOpacity="0.6" />
              <Stop offset="1" stopColor={spec.heart} stopOpacity="0" />
            </SvgLinear>
          ) : null}
        </Defs>
        <Path d={TONGUE} fill={`url(#${id}g)`} />
        {spec.heart ? <Path d={HEART} fill={`url(#${id}h)`} /> : null}
      </Svg>
    </Animated.View>
  );
}

// deterministic pseudo-random so embers don't reshuffle on re-render
function rand(i: number, salt: number) {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const EMBERS = 16;

function Ember({ i, W, H }: { i: number; W: number; H: number }) {
  const cfg = useMemo(
    () => ({
      x: (0.06 + rand(i, 1) * 0.88) * W,
      size: 2.5 + rand(i, 2) * 3.5,
      rise: (0.5 + rand(i, 3) * 0.4) * H,
      drift: 10 + rand(i, 4) * 22,
      dur: 3600 + rand(i, 5) * 3200,
      delay: rand(i, 6) * 3500,
      color: rand(i, 7) > 0.45 ? "#FFD66B" : "#FF9A4D",
      phase: rand(i, 8) * Math.PI * 2,
      // a few sparks are born higher up so the upper half isn't empty
      start: (i % 4 === 0 ? 0.3 + rand(i, 9) * 0.25 : 0.08 + rand(i, 9) * 0.1) * H,
    }),
    [i, W, H],
  );
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(cfg.delay, withRepeat(withTiming(1, { duration: cfg.dur, easing: Easing.linear }), -1, false));
  }, []);
  const st = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.12, 0.6, 1], [0, 1, 0.8, 0]),
    transform: [
      { translateY: -p.value * cfg.rise },
      { translateX: Math.sin(p.value * Math.PI * 2.4 + cfg.phase) * cfg.drift },
      { scale: 1 - p.value * 0.55 },
    ],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: cfg.x,
          bottom: cfg.start,
          width: cfg.size,
          height: cfg.size,
          borderRadius: cfg.size,
          backgroundColor: cfg.color,
          shadowColor: cfg.color,
          shadowOpacity: 1,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 0 },
        },
        st,
      ]}
    />
  );
}

/** `coreY` — vertical centre of the core glow, fraction of the height. */
export default function EnergyFire({ coreY = 0.4 }: { coreY?: number }) {
  const { width: W, height: H } = useWindowDimensions();
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, []);
  const core = Math.max(W, H * 0.6) * 1.5;
  const coreSt = useAnimatedStyle(() => ({
    opacity: 0.7 + pulse.value * 0.3,
    transform: [{ scale: 0.92 + pulse.value * 0.12 }],
  }));
  const bedSt = useAnimatedStyle(() => ({ opacity: 0.75 + pulse.value * 0.25 }));

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={["#0B0318", "#120626", "#2A0B4A"]} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFill} />

      {/* hot core behind the headline */}
      <Animated.View style={[{ position: "absolute", width: core, height: core, left: (W - core) / 2, top: H * coreY - core / 2 }, coreSt]}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="efCore" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#FFB547" stopOpacity="0.6" />
              <Stop offset="0.2" stopColor="#F0569A" stopOpacity="0.38" />
              <Stop offset="0.5" stopColor="#8A2FD0" stopOpacity="0.22" />
              <Stop offset="1" stopColor="#2A0B4A" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#efCore)" />
        </Svg>
      </Animated.View>

      {/* glowing bed the fire burns from */}
      <Animated.View style={[{ position: "absolute", left: 0, right: 0, bottom: 0, height: H * 0.5 }, bedSt]}>
        <LinearGradient colors={["rgba(255,90,60,0)", "rgba(214,52,158,0.28)", "rgba(255,140,40,0.55)"]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>

      {FLAMES.map((f, i) => (
        <Flame key={i} spec={f} W={W} H={H} id={`ef${i}`} />
      ))}

      {Array.from({ length: EMBERS }, (_, i) => (
        <Ember key={i} i={i} W={W} H={H} />
      ))}
    </View>
  );
}
