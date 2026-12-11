// Text filled with a vertical gradient (premium headlines of the Royal ceremony).
//
// The real <Text> lays the words out (wrapping, font metrics); once it reports
// its lines (onTextLayout, native) it turns transparent and an SVG redraws each
// line at the same spot with a gradient fill. Where line metrics aren't
// available (web) the text simply stays solid in `fallback`.
import React, { useId, useState } from "react";
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from "react-native";
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from "react-native-svg";

type Line = { text: string; x: number; y: number; width: number; height: number; ascender?: number };

export default function GradientText({
  children,
  style,
  colors = ["#FFFFFF", "#CDB8FF"],
  fallback,
  numberOfLines,
}: {
  children: string;
  style: StyleProp<TextStyle>;
  /** top → bottom */
  colors?: [string, string];
  fallback?: string;
  numberOfLines?: number;
}) {
  const id = "gt" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const [lines, setLines] = useState<Line[] | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const flat = StyleSheet.flatten(style) || {};
  const ready = !!lines && lines.length > 0 && !!box && lines.every((l) => typeof l.ascender === "number");

  return (
    <View>
      <Text
        style={[style, { color: ready ? "transparent" : fallback ?? colors[0] }]}
        numberOfLines={numberOfLines}
        onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        onTextLayout={(e) => setLines(e.nativeEvent.lines as unknown as Line[])}
      >
        {children}
      </Text>
      {ready ? (
        <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={box!.w} height={box!.h}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors[0]} />
              <Stop offset="1" stopColor={colors[1]} />
            </LinearGradient>
          </Defs>
          {lines!.map((l, i) => (
            <SvgText
              key={i}
              x={l.x + l.width / 2}
              y={l.y + (l.ascender as number)}
              textAnchor="middle"
              fill={`url(#${id})`}
              fontFamily={flat.fontFamily}
              fontSize={flat.fontSize}
              letterSpacing={flat.letterSpacing}
            >
              {l.text.replace(/\s+$/, "")}
            </SvgText>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}
