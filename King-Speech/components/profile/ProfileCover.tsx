import React, { useId, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Svg, { ClipPath, Defs, G, Image as SvgImage, LinearGradient, Stop, Path } from "react-native-svg";
import { coverPatternById } from "./coverPatterns";
import { CROWN_PATH } from "@/constants/crownPath";
import { UI_SCALE } from "@/lib/responsive";

// Figma "Cover photo" (vector 377:1127) — neutral card banner with a circular
// notch cut around the avatar (bottom-left). Where the notch meets the bottom
// and left edges the cut has smooth rounded fillets. Geometry is the exported
// Figma path (356×126 incl. the 1pt stroke overhang); only the right edge is
// parametrised so the banner stretches with the screen width while the avatar
// notch keeps its exact shape.

// Phone-design height (raw: used in profile's auto-scaled StyleSheet). The
// banner is drawn in design units and scaled by UI_SCALE on tablets so the
// notch stays aligned with the (scaled) avatar.
export const COVER_HEIGHT = 124;

function coverPath(w: number) {
  // w = outer width of the svg (356 at the design width); R = right edge.
  const R = w - 1;
  return (
    `M25 1H${R - 24}C${R - 10.75} 1 ${R} 11.75 ${R} 25V101C${R} 114.25 ${R - 10.75} 125 ${R - 24} 125` +
    `H137.96C132.13 125 127.14 120.8 126.14 115.06C122.17 92.26 105.04 74 82.54 68.6` +
    `C60.04 63.2 36.48 71.69 22.6 90.2C19.5 94.33 14.11 96.02 9.21 94.38` +
    `C4.31 92.75 1 88.17 1 83V25C1 11.75 11.75 1 25 1Z`
  );
}

/**
 * Full-bleed plate (design edits, Dec 2026): the banner runs to the top and
 * both side edges of the screen. L / T = how far it reaches past the header's
 * left and top (design units). The avatar notch keeps its exact shape; left of
 * it the plate ends in a short shelf at the screen edge.
 */
function bleedPath(w: number, L: number, T: number) {
  const X = (x: number) => +(x + L).toFixed(2);
  const Y = (y: number) => +(y + T).toFixed(2);
  const R = w + 1; // right edge just past the screen, so its stroke hides
  return (
    `M-2 -2H${R}V${Y(101)}C${R} ${Y(114.25)} ${R - 10.75} ${Y(125)} ${R - 24} ${Y(125)}` +
    `H${X(137.96)}C${X(132.13)} ${Y(125)} ${X(127.14)} ${Y(120.8)} ${X(126.14)} ${Y(115.06)}` +
    `C${X(122.17)} ${Y(92.26)} ${X(105.04)} ${Y(74)} ${X(82.54)} ${Y(68.6)}` +
    `C${X(60.04)} ${Y(63.2)} ${X(36.48)} ${Y(71.69)} ${X(22.6)} ${Y(90.2)}` +
    `C${X(19.5)} ${Y(94.33)} ${X(15)} ${Y(97)} ${X(10)} ${Y(97)}H-2Z`
  );
}

/**
 * The default («Без узора») plate: the King Speech logo crown tiled faintly in
 * the plate's own ink, every crown turned −12° on a half-drop grid — the same
 * ornament as the Roles screen, so the plain plate still feels branded.
 */
export function NeutralCrowns({ w, h, ink, opacity = 0.07 }: { w: number; h: number; ink: string; opacity?: number }) {
  const out: React.ReactNode[] = [];
  const dx = 44;
  const dy = 38;
  for (let col = 0, x = 14; x < w + dx; col++, x += dx) {
    for (let y = 16 + (col % 2 ? dy / 2 : 0) - dy; y < h + dy; y += dy) {
      out.push(
        <Path
          key={`${col}_${y}`}
          d={CROWN_PATH}
          fill={ink}
          fillOpacity={opacity}
          transform={`translate(${x} ${y}) rotate(-12) scale(0.4) translate(-24.13 -19)`}
        />,
      );
    }
  }
  return <G>{out}</G>;
}

/** Small preview of the plain plate (catalogue thumbnail), drawn at the design size. */
export function PlainPlateThumb({ fill, ink, stroke }: { fill: string; ink: string; stroke: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const d = coverPath(356);
  return (
    <Svg width="100%" height="100%" viewBox="0 0 356 126">
      <Defs>
        <ClipPath id={`plainThumb${uid}`}>
          <Path d={d} />
        </ClipPath>
      </Defs>
      <Path d={d} fill={fill} />
      <G clipPath={`url(#plainThumb${uid})`}>
        <NeutralCrowns w={356} h={126} ink={ink} />
      </G>
      <Path d={d} stroke={stroke} strokeWidth={2} fill="none" />
    </Svg>
  );
}

export default function ProfileCover({
  fill,
  stroke,
  sheen,
  pattern,
  ink = "#FFFFFF",
  bleed,
}: {
  /** run the plate to the screen's top/side edges: how far past the header (design units) */
  bleed?: { side: number; top: number };
  fill: string;
  stroke: string;
  /** Colour of the faint crown ornament on the plain plate (theme text colour). */
  ink?: string;
  /** Colour of the soft top-left sheen (Figma: #F0EEE9 @55% → 0). */
  sheen: string;
  /** Background from the catalogue (null = the plain neutral plate). */
  pattern?: string | null;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const pat = coverPatternById(pattern);
  const [width, setWidth] = useState(354);
  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== width) setWidth(w);
  };
  // svgW is in design units (layout width Г· UI_SCALE); the Svg element itself
  // is drawn at UI_SCALE so the whole plate (notch, radii, stroke) grows.
  const svgW = width / UI_SCALE + 2;
  const T = bleed?.top ?? 0;
  const H = COVER_HEIGHT + T;
  const d = bleed ? bleedPath(svgW, bleed.side, T) : coverPath(svgW);
  const box = bleed
    ? {
        height: H * UI_SCALE,
        marginTop: -T * UI_SCALE,
        marginLeft: -bleed.side * UI_SCALE,
        marginRight: -bleed.side * UI_SCALE,
      }
    : { height: COVER_HEIGHT * UI_SCALE };
  return (
    <View style={box} onLayout={onLayout}>
      <Svg
        width={svgW * UI_SCALE}
        height={(H + 2) * UI_SCALE}
        viewBox={`0 0 ${svgW} ${H + 2}`}
        style={{ position: "absolute", left: -UI_SCALE, top: -UI_SCALE }}
      >
        <Defs>
          <LinearGradient
            id={`profileCoverGrad${uid}`}
            x1={-61.93}
            y1={45.08}
            x2={67.55}
            y2={229.92}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset={0} stopColor={sheen} stopOpacity={pat ? 0.3 : 0.55} />
            <Stop offset={1} stopColor={sheen} stopOpacity={0} />
          </LinearGradient>
          <ClipPath id={`profileCoverClip${uid}`}>
            <Path d={d} />
          </ClipPath>
        </Defs>
        <Path d={d} fill={pat ? pat.bg : fill} />
        {pat && (
          <G clipPath={`url(#profileCoverClip${uid})`}>
            {/* artwork is the plate itself (356×126); anchor top-left so the notch lines up */}
            <SvgImage
              href={pat.image}
              x={0}
              y={0}
              width={svgW}
              height={H + 2}
              preserveAspectRatio="xMinYMin slice"
            />
          </G>
        )}
        {!pat && (
          <G clipPath={`url(#profileCoverClip${uid})`}>
            <NeutralCrowns w={svgW} h={H + 2} ink={ink} />
          </G>
        )}
        {!pat && <Path d={d} fill={`url(#profileCoverGrad${uid})`} />}
        <Path d={d} stroke={stroke} strokeWidth={2} fill="none" />
      </Svg>
    </View>
  );
}
