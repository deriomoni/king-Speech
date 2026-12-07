// «Библиотека» card art (owner's reference, Dec 2026): a stack of flat book
// spines lying on top of each other — uneven lengths and offsets, thin
// paperbacks between them, lime and magenta bands, little label squares and
// diamonds — with two tall books leaning against the stack on the left.
import React from "react";
import Svg, { G, Rect, Path } from "react-native-svg";

const W = "#FFF6FA"; // white spine
const P = "#B8226A"; // deep magenta spine
const L = "#D9F36A"; // lime band
const SHADE = "rgba(70,0,35,0.22)"; // the spine's lower edge

type Book = { x: number; w: number; h: number; c: string; bands?: { x: number; w: number; c: string }[]; mark?: "square" | "diamond" | "lines" };

// bottom → top
const STACK: Book[] = [
  { x: 40, w: 106, h: 14, c: W, bands: [{ x: 4, w: 11, c: P }, { x: 88, w: 18, c: L }], mark: "square" },
  { x: 49, w: 90, h: 12, c: P, bands: [{ x: 66, w: 13, c: W }] },
  { x: 44, w: 92, h: 5, c: W, bands: [{ x: 70, w: 22, c: P }] },
  { x: 52, w: 88, h: 12, c: W, mark: "diamond" },
  { x: 46, w: 96, h: 12, c: P, bands: [{ x: 0, w: 10, c: L }, { x: 78, w: 12, c: W }] },
  { x: 55, w: 84, h: 5, c: W, mark: "lines" },
  { x: 58, w: 80, h: 12, c: P, bands: [{ x: 0, w: 13, c: L }] },
];

export default function LibraryStack({ width, height }: { width: number; height: number }) {
  const base = 96;
  let y = base;
  const books = STACK.map((b, i) => {
    y -= b.h + 1.2;
    const top = y;
    return (
      <G key={i}>
        <Rect x={b.x} y={top} width={b.w} height={b.h} rx={1} fill={b.c} />
        {b.bands?.map((bd, j) => <Rect key={j} x={b.x + bd.x} y={top} width={bd.w} height={b.h} fill={bd.c} />)}
        {b.mark === "square" ? <Rect x={b.x + 5.5} y={top + 3} width={8} height={8} fill="none" stroke={W} strokeWidth={1.3} /> : null}
        {b.mark === "diamond" ? (
          <>
            <Path d={`M${b.x + 7} ${top + 6} l3 -3 l3 3 l-3 3z`} fill={P} />
            <Path d={`M${b.x + b.w - 13} ${top + 6} l3 -3 l3 3 l-3 3z`} fill={P} />
            <Rect x={b.x + 17} y={top} width={1.4} height={b.h} fill={P} />
            <Rect x={b.x + b.w - 18} y={top} width={1.4} height={b.h} fill={P} />
          </>
        ) : null}
        {b.mark === "lines" ? (
          <>
            <Rect x={b.x + 22} y={top} width={1.6} height={b.h} fill={P} />
            <Rect x={b.x + 27} y={top} width={1.6} height={b.h} fill={P} />
          </>
        ) : null}
        <Rect x={b.x} y={top + b.h - 1.6} width={b.w} height={1.6} fill={SHADE} />
      </G>
    );
  });

  return (
    <Svg width={width} height={height} viewBox="0 0 150 100" pointerEvents="none">
      {/* two tall books leaning on the stack, pivoting on their bottom-left corners */}
      <G transform={`rotate(16 6 ${base})`}>
        <Rect x={6} y={base - 80} width={11} height={80} rx={1} fill={P} />
        <Rect x={6} y={base - 70} width={11} height={1.6} fill={W} />
        <Rect x={6} y={base - 66} width={11} height={1.6} fill={W} />
        <Rect x={6} y={base - 14} width={11} height={1.6} fill={W} />
        <Rect x={14.5} y={base - 80} width={2.5} height={80} fill={SHADE} />
      </G>
      <G transform={`rotate(11 20 ${base})`}>
        <Rect x={20} y={base - 88} width={12} height={88} rx={1} fill={W} />
        <Rect x={20} y={base - 34} width={12} height={8} fill={L} />
        <Rect x={29.5} y={base - 88} width={2.5} height={88} fill={SHADE} />
      </G>
      {books}
    </Svg>
  );
}
