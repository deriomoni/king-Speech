// Living night behind the Royal coronation: slow aurora blobs (violet /
// magenta / a touch of gold) drift and breathe, two stage spotlights sweep
// from above, and small four-point sparkles float up and twinkle.
// Pure react-native-svg + Reanimated on the UI thread — no Skia, no shaders.
import React, { useEffect, useMemo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, LinearGradient as SvgLinear, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

type Blob = { id: string; color: string; size: number; x: number; y: number; dx: number; dy: number; period: number; alpha: number };

/** A 0→1→0 sine loop starting after `delay`. */
function useLoop(period: number, delay = 0) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(delay, withRepeat(withTiming(1, { duration: period / 2, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(v);
  }, []);
  return v;
}

function AuroraBlob({ b, W, H }: { b: Blob; W: number; H: number }) {
  const t = useLoop(b.period);
  const u = useLoop(b.period * 1.37, 400);
  const size = b.size * Math.max(W, H);
  const DX = b.dx * W, DY = b.dy * H;
  const st = useAnimatedStyle(() => ({
    transform: [
      { translateX: (t.value - 0.5) * DX },
      { translateY: (u.value - 0.5) * DY },
      { scale: 0.88 + u.value * 0.22 },
    ],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", width: size, height: size, left: b.x * W - size / 2, top: b.y * H - size / 2 }, st]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={b.id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={b.color} stopOpacity={b.alpha} />
            <Stop offset="0.55" stopColor={b.color} stopOpacity={b.alpha * 0.35} />
            <Stop offset="1" stopColor={b.color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${b.id})`} />
      </Svg>
    </Animated.View>
  );
}

function Beam({ id, x, W, H, period, delay, tilt }: { id: string; x: number; W: number; H: number; period: number; delay: number; tilt: number }) {
  const t = useLoop(period, delay);
  const bw = W * 0.9;
  const bh = H * 0.95;
  const st = useAnimatedStyle(() => ({
    opacity: 0.55 + t.value * 0.45,
    transform: [
      // rotate around the lamp at the top centre of the beam box
      { translateY: -bh / 2 },
      { rotate: `${(tilt + (t.value - 0.5) * 26).toFixed(3)}deg` },
      { translateY: bh / 2 },
    ],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: x * W - bw / 2, top: -H * 0.04, width: bw, height: bh }, st]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <SvgLinear id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#F3E9FF" stopOpacity={0.22} />
            <Stop offset="0.6" stopColor="#C9B2FF" stopOpacity={0.06} />
            <Stop offset="1" stopColor="#C9B2FF" stopOpacity={0} />
          </SvgLinear>
        </Defs>
        <Path d="M47 0 L53 0 L78 100 L22 100 Z" fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

const STAR = "M12 0 C13 7 17 11 24 12 C17 13 13 17 12 24 C11 17 7 13 0 12 C7 11 11 7 12 0 Z";

function Sparkle({ x, y, s, d, gold, H }: { x: number; y: number; s: number; d: number; gold: boolean; H: number }) {
  const rise = useSharedValue(0);
  const tw = useLoop(1400 + (d % 900), d);
  const RISE = H * 0.18;
  useEffect(() => {
    rise.value = withDelay(d, withRepeat(withTiming(1, { duration: 9000 + (d % 4000), easing: Easing.linear }), -1, false));
    return () => cancelAnimation(rise);
  }, []);
  const st = useAnimatedStyle(() => ({
    opacity: tw.value * (rise.value < 0.15 ? rise.value / 0.15 : rise.value > 0.85 ? (1 - rise.value) / 0.15 : 1),
    transform: [{ translateY: -rise.value * RISE }, { scale: 0.5 + tw.value * 0.5 }, { rotate: `${(tw.value * 40).toFixed(3)}deg` }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: x, top: y, width: s, height: s }, st]}>
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d={STAR} fill={gold ? "#FFCF34" : "#F3E9FF"} />
      </Svg>
    </Animated.View>
  );
}

const BLOBS: Blob[] = [
  { id: "corBlobA", color: "#9468FB", size: 1.05, x: 0.2, y: 0.22, dx: 0.35, dy: 0.18, period: 13000, alpha: 0.75 },
  { id: "corBlobB", color: "#E23EB0", size: 0.95, x: 0.85, y: 0.5, dx: 0.3, dy: 0.24, period: 16000, alpha: 0.55 },
  { id: "corBlobC", color: "#5B3BE0", size: 1.1, x: 0.3, y: 0.9, dx: 0.4, dy: 0.16, period: 18000, alpha: 0.7 },
  { id: "corBlobD", color: "#FFCF34", size: 0.55, x: 0.72, y: 0.12, dx: 0.25, dy: 0.12, period: 11000, alpha: 0.22 },
];

export default function CoronationBackdrop() {
  const { width: W, height: H } = useWindowDimensions();
  const sparks = useMemo(() => {
    // deterministic scatter so the layout is the same every time
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    return Array.from({ length: 16 }, (_, i) => ({
      x: rnd() * W,
      y: H * 0.15 + rnd() * H * 0.8,
      s: 6 + rnd() * 9,
      d: Math.round(rnd() * 5000),
      gold: i % 5 === 0,
    }));
  }, [W, H]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={["#0B0724", "#120A35", "#07051A"]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      {BLOBS.map((b) => (
        <AuroraBlob key={b.id} b={b} W={W} H={H} />
      ))}
      <Beam id="corBeamL" x={0.22} W={W} H={H} period={9000} delay={0} tilt={-14} />
      <Beam id="corBeamR" x={0.78} W={W} H={H} period={11000} delay={1200} tilt={14} />
      {sparks.map((p, i) => (
        <Sparkle key={i} {...p} H={H} />
      ))}
      {/* keep text legible: a soft vignette at the bottom */}
      <LinearGradient colors={["#07051A00", "#07051AAA"]} locations={[0.55, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
}
