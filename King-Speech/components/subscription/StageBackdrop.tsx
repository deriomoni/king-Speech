// A calm, neutral night behind the Coronation: black → very dark violet,
// one soft violet glow from above (slowly breathing) and a faint perspective
// floor grid that fades into the dark. One accent family, nothing else.
import React, { useEffect } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, Ellipse, Line, RadialGradient, Stop } from "react-native-svg";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

export const STAGE_BG = "#060509";

export default function StageBackdrop() {
  const { width, height } = useWindowDimensions();
  const breathe = useSharedValue(0);
  useEffect(() => {
    breathe.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, []);
  const glowSt = useAnimatedStyle(() => ({ opacity: 0.75 + breathe.value * 0.25 }));

  // perspective floor: vanishing point above the floor's horizon
  const floorTop = height * 0.66;
  const floorH = height - floorTop;
  const vx = width / 2;
  const rays = 13;
  const spread = width * 2.4;
  const rows = [0.06, 0.15, 0.27, 0.42, 0.6, 0.82];

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: STAGE_BG }]} pointerEvents="none">
      <LinearGradient
        colors={["#060509", "#0A0712", "#130B26"]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* one soft violet glow, from above */}
      <Animated.View style={[StyleSheet.absoluteFill, glowSt]}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="sb-glow" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
              <Stop offset="0" stopColor="#7B3FF2" stopOpacity={0.38} />
              <Stop offset="0.5" stopColor="#7B3FF2" stopOpacity={0.12} />
              <Stop offset="1" stopColor="#7B3FF2" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={width / 2} cy={0} rx={width * 1.1} ry={height * 0.62} fill="url(#sb-glow)" />
        </Svg>
      </Animated.View>

      {/* faint perspective floor grid */}
      <View style={{ position: "absolute", left: 0, top: floorTop, width, height: floorH }}>
        <Svg width={width} height={floorH}>
          {Array.from({ length: rays }, (_, i) => {
            const x2 = vx - spread / 2 + (spread * i) / (rays - 1);
            return <Line key={`r${i}`} x1={vx} y1={-floorH * 0.35} x2={x2} y2={floorH} stroke="#B9A4F0" strokeOpacity={0.09} strokeWidth={1} />;
          })}
          {rows.map((k, i) => (
            <Line key={`h${i}`} x1={0} y1={floorH * k} x2={width} y2={floorH * k} stroke="#B9A4F0" strokeOpacity={0.05 + k * 0.06} strokeWidth={1} />
          ))}
        </Svg>
        {/* melt the horizon into the dark */}
        <LinearGradient
          colors={["#0C0816", "rgba(12,8,22,0)"]}
          style={{ position: "absolute", left: 0, right: 0, top: 0, height: floorH * 0.45 }}
        />
      </View>
    </View>
  );
}
