// Profile · «Аудио-дневник» tile art (design edits, Dec 2026): the tile's own
// gradient (periwinkle → lilac → pale pink), a big cassette with a hard,
// unblurred drop shadow (a solid ink copy of its body, offset down-right) and
// a straight tape lead dropping from under the cassette and, with one 90°
// turn, running out to the right edge just above the title.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path, SvgXml } from "react-native-svg";
import { CASSETTE, themedSvg } from "@/assets/figma/profile/tiles";
import { rs } from "@/lib/responsive";

const INK = "#1F1E1D";
/** the tile's title band (TILE_BAND in the profile screen) */
const BAND = 62;
/** the cassette body outline (first path of the Figma export) — the shadow */
const BODY = CASSETTE.xml.match(/<path d="([^"]+)"/)?.[1] ?? "";
const VB_W = 129;
const VB_H = 82;
const XML = themedSvg(CASSETTE, "dark");

export default function DiaryTileArt() {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const cw = rs(150);
  const ch = (cw * VB_H) / VB_W;
  const shadow = rs(7);
  const top = rs(20);
  const left = (box.w - cw) / 2 - rs(2);

  // the lead: drops from under the right reel, turns 90° and runs out to the
  // right edge just above the title band (the art area's bottom-right corner)
  const x0 = left + cw * 0.6;
  const y0 = top + ch * 0.7;
  const yTurn = box.h - rs(BAND) - rs(2);

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      <LinearGradient
        colors={["#7F84FF", "#A89CFF", "#E7C8F4"]}
        locations={[0, 0.55, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {box.w > 0 ? (
        <>
          <Svg style={StyleSheet.absoluteFill} width={box.w} height={box.h}>
            <Path
              d={`M${x0} ${y0} V${yTurn} H${box.w + 2}`}
              stroke={INK}
              strokeWidth={rs(2.5)}
              strokeLinecap="round"
              strokeLinejoin="miter"
              fill="none"
            />
          </Svg>
          {/* hard shadow: the body in solid ink, no blur */}
          <View style={{ position: "absolute", left: left + shadow, top: top + shadow }}>
            <Svg width={cw} height={ch} viewBox={`0 0 ${VB_W} ${VB_H}`}>
              <Path d={BODY} fill={INK} />
            </Svg>
          </View>
          <View style={{ position: "absolute", left, top }}>
            <SvgXml xml={XML} width={cw} height={ch} />
          </View>
        </>
      ) : null}
    </View>
  );
}
