// Profile «Купить монеты» card: a compact dark slab with a mint-green title,
// a white subline and a green «В магазин ›» pill on the right. No artwork.
import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import NextChevron from "@/components/NextChevron";
import { pickLang, type Lang } from "@/context/LangContext";
import { tapHaptic } from "@/components/settings/SettingsParts";
import { rs } from "@/lib/responsive";
import { GlassRim, CARD_LIFT } from "@/components/profile/GlassRim";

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
      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={1}>
          {pickLang(lang, { ru: "Купить монеты", en: "Buy coins", kk: "Монета сатып алу" })}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {pickLang(lang, { ru: "Подсказки, темы и бонусы", en: "Hints, themes and bonuses", kk: "Кеңестер, тақырыптар, бонустар" })}
        </Text>
      </View>
      <View style={styles.pill}>
        <Text style={styles.pillText}>{pickLang(lang, { ru: "В магазин", en: "Shop", kk: "Дүкенге" })}</Text>
        <NextChevron color="#0E0E10" size={rs(12)} />
      </View>
      <GlassRim radii={{ borderRadius: rs(24) }} tone="dark" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: rs(12),
    minHeight: rs(84),
    paddingHorizontal: rs(18),
    paddingVertical: rs(16),
    borderRadius: rs(24),
    backgroundColor: "#1C1C1E",
    overflow: "hidden",
  },
  copy: { flex: 1, gap: rs(4) },
  title: {
    color: GREEN,
    fontFamily: "Geologica_800ExtraBold",
    fontSize: rs(22),
    lineHeight: rs(26),
    letterSpacing: -0.4,
  },
  sub: { color: "#B1E2DE", fontFamily: "Geologica_500Medium", fontSize: rs(12) },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: rs(4),
    height: rs(34),
    paddingHorizontal: rs(14),
    borderRadius: rs(17),
    backgroundColor: PILL,
  },
  pillText: { color: "#0E0E10", fontFamily: "Geologica_700Bold", fontSize: rs(13) },
});
