// A chunky, "physical" CTA for the premium ceremony: a darker base slab under
// a glossy gradient top. Pressing pushes the top down onto the base; a soft
// glow breathes behind it and a light sweep crosses the face now and then.
import React, { useEffect } from "react";
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { rs } from "@/lib/responsive";

export type Button3DProps = {
  label: string;
  onPress: () => void;
  /** Top face gradient (light → deep). */
  colors?: [string, string, ...string[]];
  /** The slab under the face. */
  base?: string;
  /** Breathing glow colour behind the button. */
  glow?: string;
  textColor?: string;
  style?: ViewStyle;
  height?: number;
};

export default function Button3D({
  label,
  onPress,
  colors = ["#FFE38A", "#FFC233", "#F59E0B"],
  base = "#B45309",
  glow = "#FFC233",
  textColor = "#3A1A00",
  style,
  height = rs(60),
}: Button3DProps) {
  const DEPTH = rs(7);
  const press = useSharedValue(0);
  const breathe = useSharedValue(0);
  const sweep = useSharedValue(-1);

  useEffect(() => {
    breathe.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
    sweep.value = withDelay(
      600,
      withRepeat(withSequence(withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.quad) }), withTiming(1, { duration: 1800 }), withTiming(-1, { duration: 0 })), -1, false),
    );
  }, []);

  const RUN = rs(420);
  const faceSt = useAnimatedStyle(() => ({ transform: [{ translateY: press.value * DEPTH * 0.8 }] }));
  const glowSt = useAnimatedStyle(() => ({ opacity: 0.35 + breathe.value * 0.35, transform: [{ scaleX: 1 + breathe.value * 0.04 }, { scaleY: 1 + breathe.value * 0.18 }] }));
  const sweepSt = useAnimatedStyle(() => ({ transform: [{ translateX: sweep.value * RUN }, { rotate: "20deg" }] }));

  return (
    <Pressable
      onPressIn={() => {
        press.value = withTiming(1, { duration: 70 });
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      }}
      onPressOut={() => {
        press.value = withSpring(0, { damping: 9, stiffness: 260 });
      }}
      onPress={onPress}
      accessibilityRole="button"
      style={[{ height: height + DEPTH }, style]}
    >
      <Animated.View pointerEvents="none" style={[s.glow, { backgroundColor: glow, borderRadius: height, shadowColor: glow }, glowSt]} />
      <View style={[s.base, { top: DEPTH, height, borderRadius: height / 2, backgroundColor: base }]} />
      <Animated.View style={[{ height, borderRadius: height / 2, overflow: "hidden" }, faceSt]}>
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* gloss on the upper half */}
        <LinearGradient
          colors={["rgba(255,255,255,0.55)", "rgba(255,255,255,0)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[s.gloss, { borderRadius: height / 2, height: height * 0.5 }]}
        />
        <Animated.View pointerEvents="none" style={[s.sweep, sweepSt]}>
          <LinearGradient colors={["#FFFFFF00", "#FFFFFFAA", "#FFFFFF00"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <View style={s.center}>
          <Text style={[s.label, { color: textColor }]} numberOfLines={1}>
            {label}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  glow: { position: "absolute", left: rs(18), right: rs(18), top: rs(10), bottom: 0, shadowOpacity: 0.9, shadowRadius: rs(24), shadowOffset: { width: 0, height: 0 } },
  base: { position: "absolute", left: 0, right: 0 },
  gloss: { position: "absolute", left: rs(10), right: rs(10), top: rs(3) },
  sweep: { position: "absolute", top: -rs(30), bottom: -rs(30), left: -rs(160), width: rs(60) },
  center: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  label: { fontFamily: "Geologica_900Black", fontSize: rs(18), letterSpacing: -0.2 },
});
