// Profile «Купить монеты» card — owner's Figma rebuild (Dec 2026, file
// MSlyvSMGBE73ZTdKrhsmBL, «Buy coins card» 531:3010): a dark slab in both themes,
// a big mint-green two-line title, white subline, a green «В магазин ›» pill; on
// the right a mint wire cart (raster from Figma, assets/images/buycoins) with
// three gold crown coins flying around it.
import React from "react";
import { View, Text, StyleSheet, Pressable, Image } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import NextChevron from "@/components/NextChevron";
import { pickLang, type Lang } from "@/context/LangContext";
import { tapHaptic } from "@/components/settings/SettingsParts";
import { rs } from "@/lib/responsive";
import { GlassRim, CARD_LIFT } from "@/components/profile/GlassRim";
const CART = require("@/assets/images/buycoins/cart.png");
const COIN = require("@/assets/images/buycoins/coin.png");
const COIN_FLAT = require("@/assets/images/buycoins/coin-flat.png");

// Figma art box 170×150 (card 356×160), pieces placed in its coordinates.
const ART_W = 170;
const ART_H = 150;
const PIECES = [
  { src: COIN_FLAT, l: 36.9, t: 25.9, w: 35, h: 35, rot: -15 },
  { src: CART, l: 19, t: 5, w: 153, h: 160, rot: 0 },
  { src: COIN, l: 114, t: 93, w: 51, h: 49.5, rot: 0 },
  { src: COIN_FLAT, l: 148.9, t: 21.9, w: 25, h: 25, rot: 34.4 },
];

const GREEN = "#3EE08F";
const PILL = "#1ED67A";

export default function BuyCoinsCard({ lang, onPress }: { lang: Lang; onPress: () => void }) {
  return (
    <Pressable
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, CARD_LIFT, pressed && { transform: [{ scale: 0.985 }] }]}
    >
      <Animated.View entering={FadeIn.duration(500)} pointerEvents="none" style={styles.art}>
        {PIECES.map((p, i) => (
          <Image
            key={i}
            source={p.src}
            resizeMode="contain"
            style={[styles.abs, { left: rs(p.l), top: rs(p.t), width: rs(p.w), height: rs(p.h), transform: [{ rotate: `${p.rot}deg` }] }]}
          />
        ))}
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
      <GlassRim radii={{ borderRadius: rs(24) }} tone="dark" />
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
  art: {
    position: "absolute",
    right: rs(13),
    top: rs(-10),
    width: rs(ART_W),
    height: rs(ART_H),
  },
  copy: { flex: 1, paddingTop: rs(30), paddingLeft: rs(18), gap: rs(6) },
  title: {
    color: GREEN,
    fontFamily: "Geologica_800ExtraBold",
    fontSize: rs(29),
    lineHeight: rs(30),
    letterSpacing: -0.5,
  },
  sub: { color: "#B1E2DE", fontFamily: "Geologica_500Medium", fontSize: rs(12), maxWidth: rs(172) },
  pill: {
    marginTop: rs(1),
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
