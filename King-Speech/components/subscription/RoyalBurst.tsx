// The explosion that continues Oscar's coronation video: a jagged comic
// starburst (layered spiky stars, deep violet → bright violet/magenta rim,
// black core) punches out of the white flash with an overshoot, a shockwave
// ring rolls away, a few glossy spheres float around, then the burst keeps a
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
function Sphere({ size, kind }: { size: number; kind: "violet" | "glass" | "pearl" }) {
  const id = `sp-${kind}`;
  const stops =
    kind === "violet"
      ? ["#E6D6FF", "#9468FB", "#4A1BB8", "#1E0A52"]
      : kind === "glass"
        ? ["#8E86A8", "#3A3550", "#17131F", "#09070D"]
        : ["#FFFFFF", "#E9E4F5", "#B9AED6", "#6F6390"];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id={id} cx="36" cy="32" r="70" fx="34" fy="28" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={stops[0]} />
          <Stop offset="0.28" stopColor={stops[1]} />
          <Stop offset="0.75" stopColor={stops[2]} />
          <Stop offset="1" stopColor={stops[3]} />
        </RadialGradient>
      </Defs>
      <Circle cx="50" cy="50" r="48" fill={`url(#${id})`} />
      <Circle cx="35" cy="30" r="9" fill="#FFFFFF" opacity={0.55} />
    </Svg>
  );
}

/** One floating object: springs in after the punch, then bobs gently. */
function Floater({
  x,
  y,
  size,
  kind,
  delay,
  drift,
  period,
}: {
  x: number;
  y: number;
  size: number;
  kind: "violet" | "glass" | "pearl";
  delay: number;
  drift: number;
  period: number;
}) {
  const inV = useSharedValue(0);
  const bob = useSharedValue(0);
  useEffect(() => {
    inV.value = withDelay(delay, withSpring(1, { damping: 9, stiffness: 140 }));
    bob.value = withDelay(delay, withRepeat(withTiming(1, { duration: period, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, []);
  const st = useAnimatedStyle(() => ({
    opacity: Math.min(1, inV.value * 1.5),
    transform: [{ translateY: (bob.value - 0.5) * drift }, { scale: inV.value }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: x - size / 2, top: y - size / 2 }, st]}>
      <Sphere size={size} kind={kind} />
    </Animated.View>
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

  useEffect(() => {
    pop.value = withDelay(delay, withSpring(1, { damping: 8, stiffness: 120, mass: 0.8 }));
    popIn.value = withDelay(delay + 90, withSpring(1, { damping: 7, stiffness: 130, mass: 0.8 }));
    wave.value = withDelay(delay, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
    idle.value = withDelay(delay + 700, withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, []);

  // outer ring of spikes: punch + slow breathing + slight clockwise sway
  const outerSt = useAnimatedStyle(() => ({
    transform: [
      { scale: (0.12 + pop.value * 0.88) * (1 + idle.value * 0.025) },
      { rotate: `${(-10 * (1 - pop.value) + idle.value * 3).toFixed(3)}deg` },
    ],
  }));
  // inner layers: a beat later, counter-sway
  const innerSt = useAnimatedStyle(() => ({
    transform: [
      { scale: (0.12 + popIn.value * 0.88) * (1 - idle.value * 0.02) },
      { rotate: `${(12 * (1 - popIn.value) - idle.value * 4).toFixed(3)}deg` },
    ],
  }));
  const RING = S * 0.5;
  const ringSt = useAnimatedStyle(() => ({
    opacity: (1 - wave.value) * 0.9,
    transform: [{ scale: 0.25 + wave.value * 1.9 }],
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

      {/* glossy floaters around the burst */}
      <Floater x={width * 0.13} y={height * 0.17} size={width * 0.11} kind="violet" delay={delay + 260} drift={u * 6} period={2600} />
      <Floater x={width * 0.88} y={height * 0.13} size={width * 0.05} kind="pearl" delay={delay + 340} drift={u * 5} period={2200} />
      <Floater x={width * 0.86} y={height * 0.7} size={width * 0.13} kind="glass" delay={delay + 300} drift={u * 7} period={3000} />
      <Floater x={width * 0.09} y={height * 0.63} size={width * 0.05} kind="violet" delay={delay + 420} drift={u * 4} period={2400} />
      <Floater x={width * 0.28} y={height * 0.78} size={width * 0.035} kind="pearl" delay={delay + 480} drift={u * 3} period={2000} />
    </View>
  );
}
