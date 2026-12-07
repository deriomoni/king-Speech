// Profile stats icons, built as one family with the King Speech coin
// (components/CoinIcon): a solid disc with the emblem cut out of it (even-odd),
// all on the same 24 grid so the three read at the same size and weight.
//   Ранг   — a shield cut-out with a solid star left inside it
//   Модуль — a stack of layers: a rhombus and a chevron band below it
import React from "react";
import Svg, { Path } from "react-native-svg";

const DISC = "M12 0A12 12 0 1 1 12 24A12 12 0 1 1 12 0Z";

const SHIELD = "M12 3.12L18.72 5.76V11.52C18.72 15.96 15.84 19.2 12 20.88C8.16 19.2 5.28 15.96 5.28 11.52V5.76Z";
const STAR =
  "M12 7.57L13.04 10.43L16.03 10.56L13.69 12.38L14.47 15.24L12 13.55L9.53 15.24L10.31 12.38L7.97 10.56L10.96 10.43Z";

const LAYER_TOP = "M12 4.26L19.36 8.28L12 12.31L4.64 8.28Z";
const LAYER_BAND = "M4.64 12.19L12 16.22L19.36 12.19V14.72L12 18.75L4.64 14.72Z";

function Disc({ size, color, d }: { size: number; color: string; d: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path fillRule="evenodd" clipRule="evenodd" d={`${DISC}${d}`} fill={color} />
    </Svg>
  );
}

export function RankIcon({ size, color }: { size: number; color: string }) {
  return <Disc size={size} color={color} d={`${SHIELD}${STAR}`} />;
}

export function ModuleIcon({ size, color }: { size: number; color: string }) {
  return <Disc size={size} color={color} d={`${LAYER_TOP}${LAYER_BAND}`} />;
}
