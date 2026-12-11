// Flat-vector golden laurel branch (Greek wreath half). Leaves are generated
// along a curved stem, paired on both sides and shrinking toward the tip.
// `side="right"` mirrors it. Enters by unfurling from its base (rotate + scale
// + fade, spring) and then sways a little, on the UI thread.
import React, { useEffect } from "react";
import Svg, { Defs, LinearGradient, Stop, Path, G } from "react-native-svg";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";

// the viewBox is padded so outer leaves never clip
const VB_X = -14;
const VB_Y = -10;
const VB_W = 92;
const VB_H = 162;
// stem: quadratic bezier from the base (bottom, toward the centre) to the tip
const P0 = { x: 62, y: 146 };
const P1 = { x: -12, y: 78 };
const P2 = { x: 56, y: 6 };

function at(t: number) {
  const u = 1 - t;
  return {
    x: u * u * P0.x + 2 * u * t * P1.x + t * t * P2.x,
    y: u * u * P0.y + 2 * u * t * P1.y + t * t * P2.y,
  };
}
function tangentDeg(t: number) {
  const dx = 2 * (1 - t) * (P1.x - P0.x) + 2 * t * (P2.x - P1.x);
  const dy = 2 * (1 - t) * (P1.y - P0.y) + 2 * t * (P2.y - P1.y);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}
/** A pointed leaf lying along +x, base at the origin. */
function leaf(L: number, w: number) {
  return `M0 0 C${L * 0.28} ${-w} ${L * 0.72} ${-w * 0.9} ${L} 0 C${L * 0.7} ${w * 0.75} ${L * 0.3} ${w * 0.9} 0 0 Z`;
}

type LeafT = { x: number; y: number; rot: number; d: string; tone: 0 | 1 };
const LEAVES: LeafT[] = (() => {
  const out: LeafT[] = [];
  const N = 8;
  for (let i = 0; i < N; i++) {
    const t = 0.1 + (i / (N - 1)) * 0.8;
    const p = at(t);
    const a = tangentDeg(t);
    const L = 30 - i * 2;
    const w = 9.4 - i * 0.6;
    // outer leaf (away from the centre) and inner leaf, both pointing tipward
    out.push({ x: p.x, y: p.y, rot: a - 34, d: leaf(L, w), tone: 0 });
    out.push({ x: p.x, y: p.y, rot: a + 38, d: leaf(L * 0.86, w * 0.9), tone: 1 });
  }
  // the crowning leaf at the tip
  const tip = at(1);
  out.push({ x: tip.x, y: tip.y, rot: tangentDeg(1), d: leaf(18, 6), tone: 0 });
  return out;
})();

const STEM = `M${P0.x} ${P0.y} Q${P1.x} ${P1.y} ${P2.x} ${P2.y}`;

export default function Laurel({
  height,
  side = "left",
  delay = 0,
}: {
  height: number;
  side?: "left" | "right";
  delay?: number;
}) {
  const width = (height * VB_W) / VB_H;
  const enter = useSharedValue(0);
  const sway = useSharedValue(0);
  const dir = side === "left" ? 1 : -1;

  useEffect(() => {
    enter.value = withDelay(delay, withSpring(1, { damping: 13, stiffness: 90 }));
    sway.value = withDelay(delay + 900, withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, []);

  const st = useAnimatedStyle(() => {
    const e = enter.value;
    return {
      opacity: Math.min(1, e * 1.4),
      // pivot at the base (bottom, centre side): shift, rotate, shift back
      transform: [
        { translateX: dir * width * 0.33 },
        { translateY: height / 2 },
        { rotate: `${(dir * (-(1 - e) * 28 + (sway.value - 0.5) * 2.4)).toFixed(3)}deg` },
        { scale: 0.6 + e * 0.4 },
        { translateX: -dir * width * 0.33 },
        { translateY: -height / 2 },
        { scaleX: dir },
      ],
    };
  });

  const id = `laurel${side}`;
  return (
    <Animated.View pointerEvents="none" style={[{ width, height }, st]}>
      <Svg width={width} height={height} viewBox={`${VB_X} ${VB_Y} ${VB_W} ${VB_H}`}>
        <Defs>
          <LinearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFE7A3" />
            <Stop offset="0.5" stopColor="#FFC233" />
            <Stop offset="1" stopColor="#E39A12" />
          </LinearGradient>
          <LinearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFD873" />
            <Stop offset="1" stopColor="#D08A0C" />
          </LinearGradient>
        </Defs>
        <Path d={STEM} stroke="#E8A419" strokeWidth={3} strokeLinecap="round" fill="none" />
        {LEAVES.map((l, i) => (
          <G key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`}>
            <Path d={l.d} fill={`url(#${id}${l.tone ? "b" : "a"})`} />
          </G>
        ))}
      </Svg>
    </Animated.View>
  );
}

export const LAUREL_ASPECT = VB_W / VB_H;
