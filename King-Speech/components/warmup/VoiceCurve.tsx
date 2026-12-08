import React, { useEffect, useMemo } from "react";
import Svg, { Circle, Path, Text as SvgText } from "react-native-svg";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import type { CurveShape } from "@/constants/voiceDrills";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const W = 320;
const H = 160;
const PAD_X = 26;
const PAD_Y = 30;
const N = 64;

// Control points (t, y) with y: 0 = top (high voice), 1 = bottom (low voice).
// Crater (зевок): «А» rises, «Х» sinks to the bottom of the pit, «А» climbs
// back to the starting level.
const SHAPES: Record<CurveShape, { pts: [number, number][]; letterT: [number, number, number] }> = {
  crater: { pts: [[0, 0.42], [0.18, 0.14], [0.5, 0.92], [0.82, 0.14], [1, 0.42]], letterT: [0.18, 0.5, 0.82] },
  hill: { pts: [[0, 0.88], [0.5, 0.1], [1, 0.88]], letterT: [0.08, 0.5, 0.92] },
  slide: { pts: [[0, 0.1], [0.3, 0.22], [0.7, 0.7], [1, 0.9]], letterT: [0.08, 0.45, 0.92] },
};

/** Catmull-Rom through the control points, sampled at t = 0..1. */
function sample(pts: [number, number][]): { x: number[]; y: number[] } {
  const x: number[] = [];
  const y: number[] = [];
  const P = [pts[0], ...pts, pts[pts.length - 1]];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    let k = 1;
    while (k < P.length - 2 && P[k + 1][0] < t) k++;
    const [t1, y1] = P[k];
    const [t2, y2] = P[k + 1];
    const y0 = P[k - 1][1];
    const y3 = P[k + 2][1];
    const u = t2 > t1 ? (t - t1) / (t2 - t1) : 0;
    const yy =
      0.5 *
      (2 * y1 + (-y0 + y2) * u + (2 * y0 - 5 * y1 + 4 * y2 - y3) * u * u + (-y0 + 3 * y1 - 3 * y2 + y3) * u * u * u);
    x.push(PAD_X + t * (W - 2 * PAD_X));
    y.push(PAD_Y + Math.min(1, Math.max(0, yy)) * (H - 2 * PAD_Y));
  }
  return { x, y };
}

interface Props {
  shape: CurveShape;
  letters: [string, string, string];
  /** Increment to launch a pass; 0 = ball resting at the start. */
  passKey: number;
  passMs: number;
  color: string;
  dimColor: string;
  inkColor: string;
  width: number;
}

/** The line the voice follows; a ball travels it once per pass. */
export default function VoiceCurve({ shape, letters, passKey, passMs, color, dimColor, inkColor, width }: Props) {
  const { pts, letterT } = SHAPES[shape];
  const { x, y } = useMemo(() => sample(pts), [pts]);
  const d = useMemo(() => x.map((xx, i) => `${i ? "L" : "M"}${xx.toFixed(1)} ${y[i].toFixed(1)}`).join(" "), [x, y]);
  const len = useMemo(() => {
    let l = 0;
    for (let i = 1; i < x.length; i++) l += Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
    return l;
  }, [x, y]);

  const p = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(p);
    p.value = 0;
    if (passKey > 0) p.value = withTiming(1, { duration: passMs, easing: Easing.inOut(Easing.sin) });
  }, [passKey, passMs, p]);

  const ballProps = useAnimatedProps(() => {
    const f = p.value * N;
    const i = Math.min(N - 1, Math.floor(f));
    const r = f - i;
    return { cx: x[i] + (x[i + 1] - x[i]) * r, cy: y[i] + (y[i + 1] - y[i]) * r };
  });
  const trailProps = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - p.value) }));

  const h = (width * H) / W;
  return (
    <Svg width={width} height={h} viewBox={`0 0 ${W} ${H}`}>
      <Path d={d} stroke={dimColor} strokeWidth={6} strokeLinecap="round" fill="none" />
      <AnimatedPath
        d={d}
        stroke={color}
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`${len} ${len}`}
        animatedProps={trailProps}
      />
      {letterT.map((t, k) => {
        const i = Math.round(t * N);
        const below = shape === "crater" ? k === 1 : shape === "hill" ? k !== 1 : k === 2;
        return (
          <SvgText
            key={k}
            x={x[i]}
            y={below ? y[i] + 26 : y[i] - 14}
            fill={inkColor}
            fontSize={20}
            fontFamily="Geologica_800ExtraBold"
            textAnchor="middle"
          >
            {letters[k]}
          </SvgText>
        );
      })}
      <AnimatedCircle r={11} fill={color} stroke="#FFFFFF" strokeWidth={3} animatedProps={ballProps} />
    </Svg>
  );
}
