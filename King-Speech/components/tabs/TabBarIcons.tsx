import React from "react";
import Svg, { Path, Circle, Line, Rect } from "react-native-svg";

interface IconProps {
  size?: number;
  color?: string;
}

const STROKE = 1.9;

// All icons share viewBox 32×32 with their visible bbox roughly y∈[4..28],
// geometric centre at (16, 16). This keeps every icon optically aligned
// inside its tab slot.

export function IconHome({ size = 30, color = "#FCF6E6" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Path
        d="M5 14.2 L16 5 L27 14.2 V25.5 a1.5 1.5 0 0 1 -1.5 1.5 H6.5 a1.5 1.5 0 0 1 -1.5 -1.5 Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// Classic microphone — capsule + U-shaped cradle + stem + base.
// Resized so the visible bbox matches the other icons (~4..28 vertically).
export function IconMic({ size = 30, color = "#FCF6E6" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Capsule */}
      <Rect
        x={11}
        y={4}
        width={10}
        height={15}
        rx={5}
        ry={5}
        stroke={color}
        strokeWidth={STROKE}
        fill="none"
      />
      {/* U-shaped cradle */}
      <Path
        d="M7 14 a9 9 0 0 0 18 0"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        fill="none"
      />
      {/* Stem */}
      <Line
        x1={16}
        y1={23}
        x2={16}
        y2={27}
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
      {/* Base */}
      <Line
        x1={10}
        y1={27.5}
        x2={22}
        y2={27.5}
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
    </Svg>
  );
}

// Flame — «Шпаргалка» / emergency warm-up. Single stroke-only silhouette
// matching the other tab icons (viewBox 32, stroke 1.9).
export function IconCheatSheet({ size = 30, color = "#FCF6E6" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Path
        d="M16 27 c 5 0 8.5 -3.4 8.5 -8.5 c 0 -3.6 -2.6 -6.8 -4.4 -8.8 c -0.6 2 -2.2 3 -3.1 1.2 C 16.2 8.2 17 5.4 14 4 c 0.5 3.6 -1.6 5.5 -3.4 7.5 C 8.9 13.3 7.5 15.4 7.5 18.5 C 7.5 23.6 11 27 16 27 Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M16 27 c 2.7 0 4.6 -1.9 4.6 -4.7 c 0 -2 -1.5 -3.4 -2.6 -4.9 c -0.7 1.4 -1.9 1.7 -3 2.9 c -0.9 1 -1.6 1.9 -1.6 3.4 C 13.4 25.3 14.4 27 16 27 Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

// Clapperboard — direct port of user-provided SVG.
export function IconClapperboard({ size = 30, color = "#FCF6E6" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Slate body */}
      <Path
        d="M4.78 15.20 H28.19 A1.48 1.48 0 0 1 29.67 16.68 V26.92 A2.93 2.93 0 0 1 26.74 29.85 H6.23 A2.93 2.93 0 0 1 3.30 26.92 V16.68 A1.48 1.48 0 0 1 4.78 15.20 Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        fill="none"
      />
      {/* Tilted top arm — as long as the body is wide, a touch thicker */}
      <Path
        d="M2.17 9.11 L27.28 2.38 L28.91 8.47 L3.80 15.20 Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
      {/* Two diagonal stripes crossing the arm */}
      <Line x1={17.25} y1={5.07} x2={24.9} y2={9.55} stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Line x1={8.45} y1={7.43} x2={16.11} y2={11.9} stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

// Avatar — outlined circle with stroke-only person silhouette inside.
export function IconAvatar({ size = 30, color = "#FCF6E6" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Circle cx={16} cy={16} r={11} stroke={color} strokeWidth={STROKE} fill="none" />
      <Circle cx={16} cy={13.6} r={3.2} stroke={color} strokeWidth={STROKE} fill="none" />
      <Path
        d="M9.6 24.8 a6.4 5.4 0 0 1 12.8 0"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

// Gear — 8 evenly spaced rectangular teeth around a hollow ring.
// Centred at (16, 16). Inner radius 8.5, outer (tooth tip) radius 11,
// each tooth spans 20° (±10° from its centre angle).
export function IconGear({ size = 30, color = "#FCF6E6" }: IconProps) {
  const d =
    "M24.37 14.52 L26.83 14.09 L26.83 17.91 L24.37 17.48 " +
    "A8.5 8.5 0 0 1 22.96 20.88 L25.01 22.31 L22.31 25.01 L20.88 22.96 " +
    "A8.5 8.5 0 0 1 17.48 24.37 L17.91 26.83 L14.09 26.83 L14.52 24.37 " +
    "A8.5 8.5 0 0 1 11.12 22.96 L9.69 25.01 L6.99 22.31 L9.04 20.88 " +
    "A8.5 8.5 0 0 1 7.63 17.48 L5.17 17.91 L5.17 14.09 L7.63 14.52 " +
    "A8.5 8.5 0 0 1 9.04 11.12 L6.99 9.69 L9.69 6.99 L11.12 9.04 " +
    "A8.5 8.5 0 0 1 14.52 7.63 L14.09 5.17 L17.91 5.17 L17.48 7.63 " +
    "A8.5 8.5 0 0 1 20.88 9.04 L22.31 6.99 L25.01 9.69 L22.96 11.12 " +
    "A8.5 8.5 0 0 1 24.37 14.52 Z";
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Path
        d={d}
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx={16} cy={16} r={3.4} stroke={color} strokeWidth={STROKE} fill="none" />
    </Svg>
  );
}
