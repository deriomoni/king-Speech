// Profile cards' glass edge (owner's reference, Dec 2026): the card stays
// opaque, but its rounded rim reads like thick glass — a thin bright hairline,
// a soft white glow bleeding in from every edge, a brighter top lip and a
// faint shade along the bottom. Drawn with inset box-shadows (RN ≥ 0.76 and
// web), laid over the card's content, never catching touches.
import React from "react";
import { View, StyleSheet, type ViewStyle } from "react-native";

export function GlassRim({ radii, tone = "light" }: { radii: ViewStyle; tone?: "light" | "dark" }) {
  const a = tone === "dark" ? 0.16 : 0.42;
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        radii,
        {
          boxShadow: [
            `inset 0px 0px 0px 1px rgba(255,255,255,${(a * 0.8).toFixed(2)})`,
            `inset 0px 1.5px 0px 0px rgba(255,255,255,${Math.min(0.9, a * 1.6).toFixed(2)})`,
            `inset 0px 0px 9px 0px rgba(255,255,255,${(a * 0.7).toFixed(2)})`,
            `inset 0px -4px 10px 0px rgba(20,10,50,0.10)`,
          ].join(", "),
        } as ViewStyle,
      ]}
    />
  );
}

/** Soft lift under a profile card (outside the clipped card). */
export const CARD_LIFT = { boxShadow: "0px 14px 28px -14px rgba(28,18,64,0.45)" } as ViewStyle;
