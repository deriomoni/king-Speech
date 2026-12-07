// Profile stats icons, built as one family with the King Speech coin
// (components/CoinIcon): a solid disc with the emblem cut out of it (even-odd),
// all on the same 24 grid so the three read at the same size and weight.
//   Ранг   — a star cut-out
//   Модуль — a stack of layers: a rhombus and a chevron band below it
import React from "react";
import Svg, { Path } from "react-native-svg";

const DISC = "M12 0A12 12 0 1 1 12 24A12 12 0 1 1 12 0Z";

const LAYER_TOP = "M12 4.26L19.36 8.28L12 12.31L4.64 8.28Z";
const LAYER_BAND = "M4.64 12.19L12 16.22L19.36 12.19V14.72L12 18.75L4.64 14.72Z";

function Disc({ size, color, d }: { size: number; color: string; d: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path fillRule="evenodd" clipRule="evenodd" d={`${DISC}${d}`} fill={color} />
    </Svg>
  );
}

const BIG_STAR =
  "M12 4.9L13.88 9.91L19.23 10.15L15.04 13.49L16.47 18.65L12 15.7L7.53 18.65L8.96 13.49L4.77 10.15L10.12 9.91Z";

export function RankIcon({ size, color }: { size: number; color: string }) {
  return <Disc size={size} color={color} d={BIG_STAR} />;
}

export function ModuleIcon({ size, color }: { size: number; color: string }) {
  return <Disc size={size} color={color} d={`${LAYER_TOP}${LAYER_BAND}`} />;
}
