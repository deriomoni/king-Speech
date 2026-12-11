// Premium paywall plans on the aurora: frosted-glass cards (blur + tinted
// gradient + grain + top sheen + hairline rim) and a compact matte «free» row.
import React, { useEffect, useState } from "react";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Image, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Defs, G, LinearGradient as SvgGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { rs } from "@/lib/responsive";

const AnimatedRect = Animated.createAnimatedComponent(Rect);

const CREAM = "#FFF7F0";
export const APRICOT = "#FFDAB9";
const NOISE = require("@/assets/images/noise.png");

/** Frosted glass base: blur of the aurora + tint + grain + sheen + rim. */
function Glass({
  tint,
  radius,
  blur = 36,
  rim = "rgba(255,255,255,0.22)",
  grain = false, // no grain on the plan cards (design edits, Dec 2026)
  style,
  children,
}: {
  grain?: boolean;
  tint: readonly [string, string, ...string[]];
  radius: number;
  blur?: number;
  rim?: string;
  style?: ViewStyle;
  children: React.ReactNode;
}) {
  return (
    <View style={[{ borderRadius: radius, overflow: "hidden" }, style]}>
      <BlurView
        intensity={blur}
        tint="dark"
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient colors={tint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {grain ? <Image source={NOISE} resizeMode="repeat" style={[StyleSheet.absoluteFill, { opacity: 0.07 }]} /> : null}
      {/* glass sheen: light from the top edge */}
      <LinearGradient
        pointerEvents="none"
        colors={["rgba(255,255,255,0.16)", "rgba(255,255,255,0)"]}
        locations={[0, 0.45]}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: 1, borderColor: rim }]}
      />
      {children}
    </View>
  );
}

/** The free plan: matte dark glass (no grain) — name + «current» on top,
 *  the price underneath, everything on one symmetric grid. */
export function FreePlanRow({ title, badge, price, per }: { title: string; badge: string; price: string; per: string }) {
  return (
    <Glass
      tint={["rgba(10,8,22,0.66)", "rgba(10,8,22,0.54)"]}
      radius={rs(24)}
      blur={28}
      grain={false}
      rim="rgba(255,255,255,0.10)"
    >
      <View style={st.free}>
        <View style={st.freeTop}>
          <Text style={st.freeTitle}>{title}</Text>
          {badge ? (
            <View style={st.freeBadge}>
              <Text style={st.freeBadgeText}>{badge}</Text>
            </View>
          ) : null}
        </View>
        <View style={st.freePriceRow}>
          <Text style={st.freePrice}>{price}</Text>
          <Text style={st.freePer}>{per}</Text>
        </View>
      </View>
    </Glass>
  );
}

/** Check mark: a filled gradient coin with a crisp white stroke tick. */
function CheckCoin({ from, to, id }: { from: string; to: string; id: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22" style={st.coin}>
      <Defs>
        <SvgGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </SvgGradient>
      </Defs>
      <Circle cx={11} cy={11} r={11} fill={`url(#${id})`} />
      <Path
        d="M6.6 11.4 L9.6 14.3 L15.4 8.1"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Flat vector crown watermark (low opacity, clipped by the card corner). */
function CrownMark({ color, opacity }: { color: string; opacity: number }) {
  return (
    <Svg pointerEvents="none" width={104} height={104} viewBox="0 0 100 100" style={st.crown}>
      {/* opacity on the group, not the fill: overlapping parts then blend as one shape (no seams) */}
      <G fill={color} opacity={opacity}>
        <Path d="M14 72 L8 30 L32 50 L50 18 L68 50 L92 30 L86 72 Z" />
        <Rect x={14} y={77} width={72} height={10} rx={5} />
        <Circle cx={8} cy={28} r={6} />
        <Circle cx={50} cy={15} r={7} />
        <Circle cx={92} cy={28} r={6} />
      </G>
    </Svg>
  );
}

function BuyButton({
  label,
  colors,
  textColor,
  glow,
  onPress,
}: {
  label: string;
  colors: readonly [string, string, ...string[]];
  textColor: string;
  glow: string;
  onPress: () => void;
}) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(pulse);
  }, [pulse]);
  const halo = useAnimatedStyle(() => ({
    opacity: 0.22 + pulse.value * 0.38,
    transform: [{ scaleX: 1 + pulse.value * 0.025 }, { scaleY: 1 + pulse.value * 0.12 }],
  }));
  const shine = useAnimatedStyle(() => ({ shadowOpacity: 0.35 + pulse.value * 0.45 }));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [{ marginTop: 24, transform: [{ scale: pressed ? 0.985 : 1 }] }]}
    >
      {/* breathing halo behind the pill */}
      <Animated.View pointerEvents="none" style={[st.halo, { backgroundColor: glow }, halo]} />
      <Animated.View style={[st.ctaWrap, { shadowColor: glow }, shine]}>
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.cta}>
          {/* glass: bright top sheen */}
          <LinearGradient
            pointerEvents="none"
            colors={["rgba(255,255,255,0.75)", "rgba(255,255,255,0)"]}
            locations={[0, 0.55]}
            style={StyleSheet.absoluteFill}
          />
          <Text style={[st.ctaText, { color: textColor }]}>{label}</Text>
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}

type Period = "month" | "year";

export function GlassPlanCard({
  title,
  badge,
  sub,
  tint,
  accent,
  monthLabel,
  yearLabel,
  monthPrice,
  yearPrice,
  save,
  period,
  onPeriod,
  perMonth,
  items,
  cta,
  ctaColors,
  ctaText,
  glow,
  onCta,
  accentDeep,
  royal = false,
}: {
  /** second stop of the check-coin gradient (defaults to accent) */
  accentDeep?: string;
  /** premium dressing: orbiting rim shimmer, crown watermark, layered glow */
  royal?: boolean;
  /** colour of the button's breathing halo */
  glow: string;
  title: string;
  badge: string;
  sub: string;
  tint: readonly [string, string, ...string[]];
  /** check marks / badge colour */
  accent: string;
  monthLabel: string;
  yearLabel: string;
  monthPrice: string;
  yearPrice: string;
  save: string;
  period: Period;
  onPeriod: (p: Period) => void;
  perMonth: string;
  items: { title: string; detail: string }[];
  cta: string;
  ctaColors: readonly [string, string, ...string[]];
  ctaText: string;
  onCta: () => void;
}) {
  const price = period === "year" ? yearPrice : monthPrice;
  const radius = rs(28);
  const coinId = `coin-${title.replace(/\W/g, "") || "plan"}`;
  return (
    <View style={[{ borderRadius: radius }, royal ? [st.royalGlow, { shadowColor: glow }] : st.cardShadow]}>
    <Glass tint={tint} radius={radius} rim={royal ? "rgba(247,182,240,0.30)" : undefined}>
      {royal ? (
        <>
          {/* inner light: a soft bloom from the upper left + crown watermark */}
          <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
            <Defs>
              <RadialGradient id="royalBloom" cx="0.15" cy="0.05" rx="0.9" ry="0.55">
                <Stop offset="0" stopColor="#FFD9F6" stopOpacity={0.32} />
                <Stop offset="1" stopColor="#FFD9F6" stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="royalFloor" cx="0.85" cy="1" rx="0.8" ry="0.45">
                <Stop offset="0" stopColor="#3A0F6B" stopOpacity={0.55} />
                <Stop offset="1" stopColor="#3A0F6B" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#royalBloom)" />
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#royalFloor)" />
          </Svg>
          <CrownMark color="#FFECFA" opacity={0.09} />
        </>
      ) : null}
      <View style={st.card}>
        <View style={st.head}>
          <Text style={st.title}>{title}</Text>
          {badge ? (
            <View style={[st.badge, { borderColor: accent }]}>
              <Text style={[st.badgeText, { color: accent }]}>{badge}</Text>
            </View>
          ) : null}
        </View>
        <Text style={st.sub}>{sub}</Text>

        <View style={st.tiles}>
          {(["month", "year"] as const).map((p) => {
            const on = period === p;
            return (
              <Pressable
                key={p}
                onPress={() => onPeriod(p)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={({ pressed }) => [st.tile, on ? st.tileOn : st.tileOff, { opacity: pressed ? 0.85 : 1 }]}
              >
                <Text style={[st.tileLabel, { color: on ? "rgba(20,10,30,0.55)" : "rgba(255,247,240,0.6)" }]}>
                  {p === "month" ? monthLabel : yearLabel}
                </Text>
                <Text style={[st.tilePrice, { color: on ? "#140A1E" : CREAM }]}>
                  {p === "month" ? monthPrice : yearPrice}
                </Text>
                {p === "year" ? (
                  <View style={st.save}>
                    <Text style={st.saveText}>{save}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <Text style={st.perMonth}>{perMonth}</Text>

        <View style={st.items}>
          {items.map((it) => (
            <View key={it.title} style={st.item}>
              <CheckCoin from={accent} to={accentDeep ?? accent} id={coinId} />
              <View style={{ flex: 1 }}>
                <Text style={st.itemTitle}>{it.title}</Text>
                {it.detail ? <Text style={st.itemDetail}>{it.detail}</Text> : null}
              </View>
            </View>
          ))}
        </View>

        <BuyButton label={`${cta} · ${price}`} colors={ctaColors} textColor={ctaText} glow={glow} onPress={onCta} />
      </View>
    </Glass>
    </View>
  );
}

const st = StyleSheet.create({
  cardShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
  },
  royalGlow: {
    shadowOpacity: 0.42,
    shadowRadius: 34,
    shadowOffset: { width: 0, height: 10 },
  },
  crown: { position: "absolute", right: -14, top: -12, transform: [{ rotate: "16deg" }] },
  coin: { marginTop: 0 },
  card: { padding: 20, paddingTop: 22 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  title: { fontSize: 28, letterSpacing: -0.4, color: CREAM, fontFamily: "Geologica_900Black", flexShrink: 1 },
  badge: { borderWidth: 1, borderRadius: 32, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 10.5, letterSpacing: 0.8, fontFamily: "Geologica_800ExtraBold" },
  sub: { marginTop: 6, fontSize: 14, lineHeight: 19, color: "rgba(255,247,240,0.72)", fontFamily: "Geologica_500Medium" },
  tiles: { flexDirection: "row", gap: 10, marginTop: 18 },
  tile: { flex: 1, height: 70, borderRadius: 20, paddingHorizontal: 14, justifyContent: "center" },
  tileOn: { backgroundColor: "#FFF7F0" },
  tileOff: { backgroundColor: "rgba(255,255,255,0.12)" },
  tileLabel: { fontSize: 11, letterSpacing: 0.6, fontFamily: "Geologica_800ExtraBold" },
  tilePrice: { marginTop: 3, fontSize: 21, letterSpacing: -0.2, fontFamily: "Geologica_900Black" },
  save: {
    position: "absolute",
    right: 10,
    top: 10,
    backgroundColor: APRICOT,
    borderRadius: 20,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  saveText: { fontSize: 11, color: "#140A1E", fontFamily: "Geologica_900Black" },
  perMonth: { marginTop: 9, fontSize: 12, color: "rgba(255,247,240,0.55)", fontFamily: "Geologica_600SemiBold" },
  items: { marginTop: 18, gap: 13 },
  item: { flexDirection: "row", alignItems: "flex-start", gap: 11 },
  itemTitle: { fontSize: 15, lineHeight: 20, color: CREAM, fontFamily: "Geologica_700Bold" },
  itemDetail: { marginTop: 2, fontSize: 12.5, lineHeight: 17, color: "rgba(255,247,240,0.62)", fontFamily: "Geologica_500Medium" },
  halo: { position: "absolute", left: 6, right: 6, top: 2, bottom: 2, borderRadius: 24 },
  ctaWrap: { borderRadius: 20, shadowRadius: 18, shadowOffset: { width: 0, height: 0 } },
  cta: { height: 58, borderRadius: 20, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  ctaText: { fontSize: 17, letterSpacing: -0.1, fontFamily: "Geologica_900Black" },

  free: { padding: 20, gap: 14 },
  freeTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  freeTitle: { fontSize: 20, color: CREAM, fontFamily: "Geologica_800ExtraBold" },
  freeBadge: { backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  freeBadgeText: { fontSize: 10.5, letterSpacing: 0.8, color: "rgba(255,247,240,0.8)", fontFamily: "Geologica_800ExtraBold" },
  freePriceRow: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  freePrice: { fontSize: 32, letterSpacing: -0.4, color: CREAM, fontFamily: "Geologica_900Black" },
  freePer: { fontSize: 13, color: "rgba(255,247,240,0.55)", fontFamily: "Geologica_600SemiBold" },
});
