// The explosion that continues Oscar's coronation video: a jagged comic
// starburst (layered spiky stars, deep violet → bright violet/magenta rim,
// black core) punches out of the white flash with an overshoot, a shockwave
// ring rolls away, white sparks shoot out, then the burst keeps a
// slow, subtle pulse and counter-rotation.
//
// Motion is a handful of Animated.Views (UI thread). Worklet bodies only touch
// shared values and plain numbers precomputed outside — no rs()/helpers inside.
import React, { useEffect } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";

const BLACK = "#050308";

// Hand-tuned, irregular spike lengths so the star feels drawn, not generated.
const SPIKES = 12;
const OUT = [1, 0.84, 0.96, 0.8, 1, 0.88, 0.93, 0.82, 0.99, 0.86, 0.94, 0.8];
const INN = [0.56, 0.6, 0.54, 0.62, 0.57, 0.53, 0.61, 0.56, 0.59, 0.54, 0.6, 0.57];

/** A closed jagged-star path in a 200×200 box centred at (100,100). */
function star(R: number, rotDeg = 0): string {
  const pts: string[] = [];
  for (let i = 0; i < SPIKES; i++) {
    const k = i;
    const a0 = ((i / SPIKES) * 360 + rotDeg) * (Math.PI / 180) - Math.PI / 2;
    const a1 = (((i + 0.5) / SPIKES) * 360 + rotDeg) * (Math.PI / 180) - Math.PI / 2;
    const ro = R * OUT[k];
    const ri = R * INN[k];
    pts.push(`${(100 + Math.cos(a0) * ro).toFixed(2)} ${(100 + Math.sin(a0) * ro).toFixed(2)}`);
    pts.push(`${(100 + Math.cos(a1) * ri).toFixed(2)} ${(100 + Math.sin(a1) * ri).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
}

// nested, similar stars → concentric jagged bands: violet · black · violet · black core
const P_OUTER = star(98);
const P_GAP = star(98 * 0.8);
const P_INNER = star(98 * 0.73, 2);
const P_CORE = star(98 * 0.61, 2);

/** Glossy sphere (violet / dark glass / pearl). */
// 16 sparks at irregular angles / reach so the blast doesn't look generated
const SPARKS = Array.from({ length: 16 }, (_, i) => {
  const jit = [0.2, -0.3, 0.1, 0.35, -0.15, 0.25, -0.35, 0.05, 0.3, -0.2, 0.15, -0.05, 0.4, -0.25, 0.1, -0.4][i];
  return {
    angle: (i / 16) * 360 + jit * 14,
    reach: 0.42 + ((i * 7) % 5) * 0.05,
    len: 0.05 + ((i * 3) % 4) * 0.015,
    d: ((i * 5) % 6) * 25,
  };
});

/** A thin light streak that shoots out along `angle` and burns off. */
function Spark({ cx, cy, reach, angle, len, delay }: { cx: number; cy: number; reach: number; angle: number; len: number; delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, []);
  const rot = `${angle.toFixed(3)}deg`;
  const st = useAnimatedStyle(() => ({
    opacity: p.value < 0.15 ? p.value / 0.15 : 1 - (p.value - 0.15) / 0.85,
    transform: [{ rotate: rot }, { translateX: p.value * reach }, { scaleX: 1.6 - p.value * 1.1 }],
  }));
  const h = Math.max(2, len * 0.09);
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: cx - len / 2, top: cy - h / 2, width: len, height: h, borderRadius: h, backgroundColor: "#F1E6FF" }, st]}
    />
  );
}

export default function RoyalBurst({ cy = 0.42, delay = 120 }: { cy?: number; delay?: number }) {
  const { width, height } = useWindowDimensions();
  const S = Math.min(width * 1.75, height * 0.95);
  const cx = width / 2;
  const cY = height * cy;

  const pop = useSharedValue(0);
  const popIn = useSharedValue(0);
  const wave = useSharedValue(0);
  const idle = useSharedValue(0);
  const wave2 = useSharedValue(0);
  const core = useSharedValue(0);
  const spin = useSharedValue(0);

  useEffect(() => {
    pop.value = withDelay(delay, withSpring(1, { damping: 8, stiffness: 120, mass: 0.8 }));
    popIn.value = withDelay(delay + 90, withSpring(1, { damping: 7, stiffness: 130, mass: 0.8 }));
    wave.value = withDelay(delay, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
    wave2.value = withDelay(delay + 220, withTiming(1, { duration: 1300, easing: Easing.out(Easing.cubic) }));
    core.value = withDelay(delay, withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }));
    spin.value = withDelay(delay + 600, withRepeat(withTiming(1, { duration: 40000, easing: Easing.linear }), -1, false));
    idle.value = withDelay(delay + 700, withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, []);

  // outer ring of spikes: punch + slow breathing + slight clockwise sway
  const outerSt = useAnimatedStyle(() => ({
    transform: [
      { scale: (0.12 + pop.value * 0.88) * (1 + idle.value * 0.025) },
      { rotate: `${(-10 * (1 - pop.value) + idle.value * 3 + spin.value * 360).toFixed(3)}deg` },
    ],
  }));
  // inner layers: a beat later, counter-sway
  const innerSt = useAnimatedStyle(() => ({
    transform: [
      { scale: (0.12 + popIn.value * 0.88) * (1 - idle.value * 0.02) },
      { rotate: `${(12 * (1 - popIn.value) - idle.value * 4 - spin.value * 240).toFixed(3)}deg` },
    ],
  }));
  const RING = S * 0.5;
  const ringSt = useAnimatedStyle(() => ({
    opacity: (1 - wave.value) * 0.9,
    transform: [{ scale: 0.25 + wave.value * 1.9 }],
  }));

  const ring2St = useAnimatedStyle(() => ({
    opacity: (1 - wave2.value) * 0.6,
    transform: [{ scale: 0.2 + wave2.value * 2.6 }],
  }));
  const CORE = S * 0.42;
  const coreSt = useAnimatedStyle(() => ({
    opacity: 1 - core.value,
    transform: [{ scale: 0.6 + core.value * 1.6 }],
  }));

  const box = { position: "absolute" as const, left: cx - S / 2, top: cY - S / 2, width: S, height: S };
  const u = S / 200; // px per burst unit

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: BLACK, overflow: "hidden" }]} pointerEvents="none">
      {/* shockwave ring */}
      <Animated.View
        style={[
          {
            position: "absolute",
            left: cx - RING / 2,
            top: cY - RING / 2,
            width: RING,
            height: RING,
            borderRadius: RING / 2,
            borderWidth: 2,
            borderColor: "#C9A6FF",
          },
          ringSt,
        ]}
      />

      <Animated.View style={[box, outerSt]}>
        <Svg width={S} height={S} viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id="rb-outer" cx="100" cy="100" r="100" gradientUnits="userSpaceOnUse">
              <Stop offset="0.5" stopColor="#D35CFF" />
              <Stop offset="0.78" stopColor="#8F45FF" />
              <Stop offset="1" stopColor="#3A139A" />
            </RadialGradient>
          </Defs>
          <Path d={P_OUTER} fill="url(#rb-outer)" />
          <Path d={P_GAP} fill={BLACK} />
        </Svg>
      </Animated.View>

      <Animated.View style={[box, innerSt]}>
        <Svg width={S} height={S} viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id="rb-inner" cx="100" cy="100" r="75" gradientUnits="userSpaceOnUse">
              <Stop offset="0.45" stopColor="#C552FF" />
              <Stop offset="0.75" stopColor="#7B3FF2" />
              <Stop offset="1" stopColor="#4A1BB8" />
            </RadialGradient>
          </Defs>
          <Path d={P_INNER} fill="url(#rb-inner)" />
          <Path d={P_CORE} fill={BLACK} />
        </Svg>
      </Animated.View>

      {/* sparks flying out of the blast */}
      {SPARKS.map((sp, i) => (
        <Spark key={i} cx={cx} cy={cY} reach={S * sp.reach} angle={sp.angle} len={S * sp.len} delay={delay + sp.d} />
      ))}

      {/* second, slower shockwave */}
      <Animated.View
        style={[
          { position: "absolute", left: cx - RING / 2, top: cY - RING / 2, width: RING, height: RING, borderRadius: RING / 2, borderWidth: 1.5, borderColor: "#E9DDFF" },
          ring2St,
        ]}
      />

      {/* the blast core: a white-violet flash that burns off */}
      <Animated.View style={[{ position: "absolute", left: cx - CORE / 2, top: cY - CORE / 2, width: CORE, height: CORE, borderRadius: CORE / 2, backgroundColor: "#F3EAFF" }, coreSt]} />
    </View>
  );
}
