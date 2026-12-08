// Profile «Купить монеты» card — owner's Figma rebuild (Dec 2026, file
// MSlyvSMGBE73ZTdKrhsmBL, «Buy coins card» 531:3010): a dark slab in both themes,
// a big mint-green two-line title, white subline, a green «В магазин ›» pill; on
// the right the vector line-art cart (grey→white, green wheels) with three yellow
// crown coins flying around it (assets/figma/profile/buyCoinsArt.ts).
import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { SvgXml } from "react-native-svg";
import Animated, { FadeIn } from "react-native-reanimated";
import NextChevron from "@/components/NextChevron";
import { pickLang, type Lang } from "@/context/LangContext";
import { tapHaptic } from "@/components/settings/SettingsParts";
import { rs } from "@/lib/responsive";
import { GlassRim, CARD_LIFT } from "@/components/profile/GlassRim";
import { BUY_COINS_ART_XML, BUY_COINS_ART_W, BUY_COINS_ART_H } from "@/assets/figma/profile/buyCoinsArt";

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
        <SvgXml xml={BUY_COINS_ART_XML} width="100%" height="100%" />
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
    right: rs(-6), // a little air between the cart and the subline on narrow phones
    top: 0,
    width: rs(BUY_COINS_ART_W),
    height: rs(BUY_COINS_ART_H),
  },
  copy: { flex: 1, paddingTop: rs(30), paddingLeft: rs(18), gap: rs(6) },
  title: {
    color: GREEN,
    fontFamily: "Geologica_800ExtraBold",
    fontSize: rs(29),
    lineHeight: rs(30),
    letterSpacing: -0.5,
  },
  sub: { color: "#F4F2EE", fontFamily: "Geologica_500Medium", fontSize: rs(12), maxWidth: rs(172) },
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
