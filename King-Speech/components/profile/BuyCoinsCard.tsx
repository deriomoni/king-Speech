// Profile «Купить монеты» card — owner's reference (design edits, Dec 2026):
// a dark slab in both themes, a big mint-green two-line title, white subline,
// a green «В магазин ›» pill; on the right a flat white shopping cart drawn in
// code (traced from the owner's reference: grid basket in perspective, blue
// wheels), the 3D green crown coins over it (assets/figma/profile/
// buy-coins-coins.png, cut out of the old art) and iridescent spheres.
import React from "react";
import { View, Text, StyleSheet, Pressable, Image } from "react-native";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";
import Animated, { FadeIn } from "react-native-reanimated";
import NextChevron from "@/components/NextChevron";
import { pickLang, type Lang } from "@/context/LangContext";
import { tapHaptic } from "@/components/settings/SettingsParts";
import { rs } from "@/lib/responsive";

const COINS = require("@/assets/figma/profile/buy-coins-coins.png");

// The cart, traced over the reference (600×520 frame): front face of the
// basket with a 2×2 grid, side face 3×2 in perspective, the handle, the base
// frame and three wheels.
const CART_D =
  "M30 220 L236 222 L488 110 L495 370 L230 412 L108 402 Z M236 222 L230 412 M133 221 L169 407 M69 311 L233 317 M320 184.7 L318.3 398 M404 147.3 L406.7 384 M233 317 L491.5 240 M467 54 L467 40 L562 40 L488 110 M199.5 409.5 L140 480 L310 490 L476 398 L495 370";
const CART_WHEELS: [number, number][] = [[140, 480], [310, 490], [476, 398]];

function Cart({ width }: { width: number }) {
  // viewBox crops the frame to the cart itself (strokes and wheels included)
  const vb = { x: 18, y: 28, w: 562, h: 490 };
  return (
    <Svg width={width} height={(width * vb.h) / vb.w} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}>
      <Path d={CART_D} fill="none" stroke="#FFFFFF" strokeWidth={19} strokeLinecap="round" strokeLinejoin="round" />
      {CART_WHEELS.map(([cx, cy]) => (
        <React.Fragment key={cx}>
          <Circle cx={cx} cy={cy} r={28} fill="#2196F3" />
          <Circle cx={cx} cy={cy} r={10} fill="none" stroke="#0D2B4F" strokeWidth={3.5} />
        </React.Fragment>
      ))}
    </Svg>
  );
}

const GREEN = "#3EE08F";
const PILL = "#1ED67A";

/** A glossy iridescent ball (pink → violet → cyan), lit from the top-left. */
function Orb({ size, hue }: { size: number; hue: "pink" | "violet" | "blue" }) {
  const stops =
    hue === "pink"
      ? ["#FFFFFF", "#F6C8F2", "#C9A6F5", "#8FD3F4"]
      : hue === "violet"
        ? ["#FCE1FF", "#E07BF0", "#A64BE6", "#6A2BC9"]
        : ["#FFFFFF", "#9DD9FF", "#C08BFF", "#FF8FD8"];
  const id = `orb-${hue}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id={id} cx="35%" cy="30%" r="75%">
          <Stop offset="0" stopColor={stops[0]} />
          <Stop offset="0.35" stopColor={stops[1]} />
          <Stop offset="0.7" stopColor={stops[2]} />
          <Stop offset="1" stopColor={stops[3]} />
        </RadialGradient>
      </Defs>
      <Circle cx={50} cy={50} r={50} fill={`url(#${id})`} />
    </Svg>
  );
}

export default function BuyCoinsCard({ lang, onPress }: { lang: Lang; onPress: () => void }) {
  return (
    <Pressable
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.985 }] }]}
    >
      {/* Spheres behind the art */}
      <View pointerEvents="none" style={[styles.abs, { top: rs(-22), left: "45%" }]}>
        <Orb size={rs(56)} hue="pink" />
      </View>
      <View pointerEvents="none" style={[styles.abs, { top: rs(-14), right: rs(-16) }]}>
        <Orb size={rs(44)} hue="violet" />
      </View>
      <View pointerEvents="none" style={[styles.abs, { bottom: rs(22), left: "52%" }]}>
        <Orb size={rs(11)} hue="blue" />
      </View>

      {/* Soft blue glow under the cart wheels */}
      <View pointerEvents="none" style={[styles.abs, { right: rs(34), bottom: rs(-26) }]}>
        <Svg width={rs(120)} height={rs(60)} viewBox="0 0 120 60">
          <Defs>
            <RadialGradient id="cartGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#2196F3" stopOpacity={0.55} />
              <Stop offset="1" stopColor="#2196F3" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={60} cy={30} r={30} fill="url(#cartGlow)" />
        </Svg>
      </View>

      <Animated.View entering={FadeIn.duration(500)} pointerEvents="none" style={styles.art}>
        <View style={styles.cart}>
          <Cart width={rs(140)} />
        </View>
        <Image source={COINS} resizeMode="contain" style={styles.coins} />
      </Animated.View>

      <View style={styles.copy}>
        <Text style={styles.title}>
          {pickLang(lang, { ru: "Купить\nмонеты", en: "Buy\ncoins", kk: "Монета\nсатып алу" })}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {pickLang(lang, { ru: "Подсказки, темы и бонусы", en: "Hints, themes and bonuses", kk: "Кеңестер, тақырыптар, бонустар" })}
        </Text>
        <View style={styles.pill}>
          <Text style={styles.pillText}>{pickLang(lang, { ru: "В магазин", en: "To the shop", kk: "Дүкенге" })}</Text>
          <NextChevron color="#0E0E10" size={rs(12)} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    height: rs(160),
    borderRadius: rs(24),
    backgroundColor: "#1C1C1E",
    overflow: "hidden",
  },
  abs: { position: "absolute" },
  cart: { position: "absolute", left: rs(-6), top: rs(20) },
  coins: { position: "absolute", left: 0, top: 0, width: rs(158), height: rs(148) },
  art: {
    position: "absolute",
    right: rs(-14),
    top: rs(8),
    width: rs(158),
    height: rs(148),
  },
  copy: { flex: 1, justifyContent: "center", paddingLeft: rs(18), gap: rs(6) },
  title: {
    color: GREEN,
    fontFamily: "Geologica_800ExtraBold",
    fontSize: rs(29),
    lineHeight: rs(30),
    letterSpacing: -0.5,
  },
  sub: { color: "#F4F2EE", fontFamily: "Geologica_500Medium", fontSize: rs(12), maxWidth: rs(172) },
  pill: {
    marginTop: rs(8),
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: rs(4),
    height: rs(30),
    paddingHorizontal: rs(12),
    borderRadius: rs(15),
    backgroundColor: PILL,
  },
  pillText: { color: "#0E0E10", fontFamily: "Geologica_700Bold", fontSize: rs(13) },
});
