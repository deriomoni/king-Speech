// A plain, neutral pill CTA for the premium ceremony — no 3D, no glow.
//   dark   black pill, white text, a hairline light edge so it reads on black
//   light  white pill, black text (leads into the white burst)
// Press feedback: a quick dip in opacity and scale, nothing more.
import React from "react";
import { Pressable, StyleSheet, Text, type ViewStyle } from "react-native";
import * as Haptics from "@/lib/haptics";
import { rs } from "@/lib/responsive";

export default function PillButton({
  label,
  onPress,
  variant = "dark",
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: "dark" | "light";
  style?: ViewStyle;
}) {
  const light = variant === "light";
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        p.base,
        light ? p.light : p.dark,
        { opacity: pressed ? 0.82 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}
    >
      <Text style={[p.label, { color: light ? "#0A0A0C" : "#FFFFFF" }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const p = StyleSheet.create({
  base: {
    height: rs(58),
    borderRadius: rs(29),
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: rs(24),
  },
  dark: {
    backgroundColor: "#000000",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
  },
  light: { backgroundColor: "#FFFFFF" },
  label: { fontFamily: "Geologica_700Bold", fontSize: rs(17), letterSpacing: -0.1 },
});
