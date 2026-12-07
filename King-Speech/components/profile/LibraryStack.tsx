// «Библиотека» card art (owner's reference, Dec 2026): a stack of flat book
// spines lying on top of each other — uneven lengths and offsets, thin
// paperbacks between them, coloured bands, label squares and diamonds — with
// two tall books leaning against the stack on the left. Spine colours are the
// Path's level-brick colours (constants/pathPalette), on a dark card.
import React from "react";
import Svg, { G, Rect, Path } from "react-native-svg";

const CREAM = "#FFF6EA";
const SHADE = "rgba(0,0,0,0.28)"; // each spine's lower edge

type Book = {
  x: number;
  w: number;
  h: number;
  c: string;
  bands?: { x: number; w: number; c: string }[];
  mark?: { kind: "square" | "diamond" | "lines"; c: string };
};

// bottom → top
const STACK: Book[] = [
  { x: 40, w: 106, h: 14, c: CREAM, bands: [{ x: 4, w: 11, c: "#FF5C34" }, { x: 88, w: 18, c: "#B9CF2E" }], mark: { kind: "square", c: CREAM } },
  { x: 49, w: 90, h: 12, c: "#FF7BAC", bands: [{ x: 66, w: 13, c: CREAM }] },
  { x: 44, w: 92, h: 5, c: "#86BBD0", bands: [{ x: 70, w: 22, c: "#F2B33A" }] },
  { x: 52, w: 88, h: 12, c: "#F5DF4E", mark: { kind: "diamond", c: "#ED773C" } },
  { x: 46, w: 96, h: 12, c: "#FF5C34", bands: [{ x: 0, w: 10, c: "#FAEB86" }, { x: 78, w: 12, c: CREAM }] },
  { x: 55, w: 84, h: 5, c: "#D3B6D4", mark: { kind: "lines", c: "#6C1F41" } },
  { x: 58, w: 80, h: 12, c: "#9FC6A0", bands: [{ x: 0, w: 13, c: "#FF7BAC" }] },
];

export default function LibraryStack({ width, height }: { width: number; height: number }) {
  const base = 96;
  let y = base;
  const books = STACK.map((b, i) => {
    y -= b.h + 1.2;
    const top = y;
    const m = b.mark;
    return (
      <G key={i}>
        <Rect x={b.x} y={top} width={b.w} height={b.h} rx={1} fill={b.c} />
        {b.bands?.map((bd, j) => <Rect key={j} x={b.x + bd.x} y={top} width={bd.w} height={b.h} fill={bd.c} />)}
        {m?.kind === "square" ? <Rect x={b.x + 5.5} y={top + 3} width={8} height={8} fill="none" stroke={m.c} strokeWidth={1.3} /> : null}
        {m?.kind === "diamond" ? (
          <>
            <Path d={`M${b.x + 7} ${top + 6} l3 -3 l3 3 l-3 3z`} fill={m.c} />
            <Path d={`M${b.x + b.w - 13} ${top + 6} l3 -3 l3 3 l-3 3z`} fill={m.c} />
            <Rect x={b.x + 17} y={top} width={1.4} height={b.h} fill={m.c} />
            <Rect x={b.x + b.w - 18} y={top} width={1.4} height={b.h} fill={m.c} />
          </>
        ) : null}
        {m?.kind === "lines" ? (
          <>
            <Rect x={b.x + 22} y={top} width={1.6} height={b.h} fill={m.c} />
            <Rect x={b.x + 27} y={top} width={1.6} height={b.h} fill={m.c} />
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
        <Rect x={6} y={base - 80} width={11} height={80} rx={1} fill="#9BB7D3" />
        <Rect x={6} y={base - 70} width={11} height={1.6} fill={CREAM} />
        <Rect x={6} y={base - 66} width={11} height={1.6} fill={CREAM} />
        <Rect x={6} y={base - 14} width={11} height={1.6} fill={CREAM} />
        <Rect x={14.5} y={base - 80} width={2.5} height={80} fill={SHADE} />
      </G>
      <G transform={`rotate(11 20 ${base})`}>
        <Rect x={20} y={base - 88} width={12} height={88} rx={1} fill="#FDAC53" />
        <Rect x={20} y={base - 34} width={12} height={8} fill="#FF5C34" />
        <Rect x={29.5} y={base - 88} width={2.5} height={88} fill={SHADE} />
      </G>
      {books}
    </Svg>
  );
}
