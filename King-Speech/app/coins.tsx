// «Монеты» — Figma "Screen / 10 · Купить монеты" (450:2332 dark, Light mode instance).
// Plate with tappable Oscar (5 taps → one-time +10 bonus) and the framed balance,
// then the weekly daily-bonus calendar, «Пополнить» packs and «Бесплатные монеты» on the backing.
// Coin packs are App Store consumables (lib/purchases.ts, RevenueCat): store
// prices, coins credited once per transaction. «Бесплатные монеты» (rewarded
// video) has no ad SDK yet: the button is shown (ADS_ENABLED) and explains it.
import React, { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform, Image, useWindowDimensions } from "react-native";
import OverscrollFill from "@/components/OverscrollFill";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import Animated, { Easing, FadeInDown, FadeOutUp, useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "@/lib/haptics";
import GoldCoin from "@/components/GoldCoin";
import { rs } from "@/lib/responsive";
import DailyRewards from "@/components/DailyRewards";
import { useGame } from "@/context/GameContext";
import { coinsLabel } from "@/lib/subscription";
import { useLang, pickLang, type Lang } from "@/context/LangContext";
import { useTheme } from "@/context/ThemeContext";
import { ADS_ENABLED } from "@/lib/payments";
import { showRewarded } from "@/lib/ads";
import type { PurchasesStoreProduct } from "react-native-purchases";
import { COIN_PRODUCTS, buy as storeBuy, loadProducts } from "@/lib/purchases";
import { appAlert } from "@/lib/appAlert";

const OSCAR_BAGS = require("@/assets/figma/levels/oscar-bags.png");
const GOLD = "#FFD857";
// One-time easter egg: 5 taps on Oscar → +10 coins.
const OSCAR_BONUS_KEY = "@kingspeech_oscar_tap_bonus_v1";
const OSCAR_TAPS = 5;
const OSCAR_BONUS = 10;


const Coin = GoldCoin;

// 1–3 overlapping coins, offsets from the Figma pack icons (40×40 frame).
function CoinPile({ count }: { count: 1 | 2 | 3 }) {
  const spots =
    count === 1
      ? [{ x: 6, y: 8 }]
      : count === 2
        ? [
            { x: 6, y: 10 },
            { x: 9, y: 6 },
          ]
        : [
            { x: 6, y: 12 },
            { x: 9, y: 8 },
            { x: 12, y: 4 },
          ];
  return (
    <View style={{ width: rs(44), height: rs(40) }}>
      {spots.map((p, i) => (
        <View key={i} style={{ position: "absolute", left: rs(p.x), top: rs(p.y) }}>
          <Coin />
        </View>
      ))}
    </View>
  );
}

type Pack = { id: string; coins: number; pile: 1 | 2 | 3; badge?: { ru: string; en: string; kk: string; kind: "popular" | "plain" } };

const PACKS: Pack[] = [
  { id: "com.kingspeech.app.coins100", coins: 100, pile: 1 },
  { id: "com.kingspeech.app.coins300", coins: 300, pile: 2, badge: { ru: "Популярно", en: "Popular", kk: "Танымал", kind: "popular" } },
  { id: "com.kingspeech.app.coins700", coins: 700, pile: 3, badge: { ru: "+15%", en: "+15%", kk: "+15%", kind: "plain" } },
  { id: "com.kingspeech.app.coins1500", coins: 1500, pile: 3, badge: { ru: "Выгодно", en: "Best value", kk: "Тиімді", kind: "plain" } },
];

function coinsWord(n: number, lang: Lang) {
  if (lang === "en") return n === 1 ? "coin" : "coins";
  if (lang === "kk") return "монета";
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "монета";
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "монеты";
  return "монет";
}

export default function CoinsScreen() {
  const insets = useSafeAreaInsets();
  const { lang } = useLang();
  const { theme: c } = useTheme();
  const mode = c.mode;
  const { coins, addCoins } = useGame();

  // Oscar pump + one-time 5-tap bonus
  const pump = useSharedValue(1);
  const pumpStyle = useAnimatedStyle(() => ({ transform: [{ scale: pump.value }] }));
  const taps = useRef(0);
  const [bonusTaken, setBonusTaken] = useState(true);
  const [plus, setPlus] = useState(0); // key of the floating «+10», 0 = hidden
  useEffect(() => {
    AsyncStorage.getItem(OSCAR_BONUS_KEY)
      .then((b) => setBonusTaken(b === "1"))
      .catch(() => {});
  }, []);

  const tapOscar = () => {
    pump.value = withSequence(
      withTiming(1.07, { duration: 70, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 130, easing: Easing.inOut(Easing.quad) }),
    );
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (bonusTaken) return;
    taps.current += 1;
    if (taps.current >= OSCAR_TAPS) {
      setBonusTaken(true);
      AsyncStorage.setItem(OSCAR_BONUS_KEY, "1").catch(() => {});
      addCoins(OSCAR_BONUS);
      setPlus(Date.now());
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
      setTimeout(() => setPlus(0), 1100);
    }
  };

  const { width: winW } = useWindowDimensions();

  // Store products (localized prices); empty until loaded / when the store is unavailable.
  const [products, setProducts] = useState<Record<string, PurchasesStoreProduct>>({});
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadProducts(Object.keys(COIN_PRODUCTS), "coins").then((p) => alive && setProducts(p));
    return () => {
      alive = false;
    };
  }, []);

  const topPad = Platform.OS === "web" ? 54 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const contentW = Math.min(winW, rs(480)) - rs(48);
  const packW = Math.floor((contentW - rs(12)) / 2);
  const darkPill = mode === "dark" ? "rgba(240,238,233,0.10)" : "rgba(38,38,40,0.08)";

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  const buy = async (pack: Pack) => {
    if (busy) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setBusy(pack.id);
    const r = await storeBuy(products[pack.id]);
    setBusy(null);
    // Success: coins arrive through the purchases listener (balance animates up).
    if (r.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      return;
    }
    if (r.reason === "cancelled") return;
    if (r.reason === "unavailable")
      appAlert(
        pickLang(lang, { ru: "Магазин недоступен", en: "Store unavailable", kk: "Дүкен қолжетімсіз" }),
        pickLang(lang, {
          ru: "Не удалось связаться с App Store. Проверь интернет и попробуй ещё раз.",
          en: "Couldn't reach the App Store. Check your connection and try again.",
          kk: "App Store-ға қосылу мүмкін болмады. Интернетті тексеріп, қайталап көріңіз.",
        }),
      );
    else if (r.reason === "pending")
      appAlert(
        pickLang(lang, { ru: "Ожидает подтверждения", en: "Awaiting approval", kk: "Растауды күтуде" }),
        pickLang(lang, {
          ru: "Монеты придут, как только покупку подтвердят.",
          en: "Coins will arrive once the purchase is approved.",
          kk: "Сатып алу расталған соң монеталар түседі.",
        }),
      );
    else
      appAlert(
        pickLang(lang, { ru: "Не получилось", en: "Something went wrong", kk: "Сәтсіз аяқталды" }),
        pickLang(lang, {
          ru: "Оплата не прошла, деньги не списаны. Попробуй ещё раз.",
          en: "The payment didn't go through and you weren't charged. Please try again.",
          kk: "Төлем өтпеді, ақша алынбады. Қайталап көріңіз.",
        }),
      );
  };

  // «Бесплатные монеты»: a rewarded video (lib/ads) → +10 coins.
  const adBusy = useRef(false);
  const watchAd = async () => {
    if (adBusy.current) return;
    adBusy.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const earned = await showRewarded();
    adBusy.current = false;
    if (earned) {
      addCoins(10);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      appAlert(
        pickLang(lang, { ru: "Видео не загрузилось", en: "The video didn't load", kk: "Бейне жүктелмеді" }),
        pickLang(lang, {
          ru: "Попробуй чуть позже — монеты начислятся, когда досмотришь ролик.",
          en: "Try again a bit later — the coins arrive once you watch the video to the end.",
          kk: "Сәл кейінірек көріңіз — роликті соңына дейін көргенде монета түседі.",
        }),
      );
    }
  };

  return (
    <View style={[s.container, { backgroundColor: c.backingTop }]}>
      <ScrollView contentContainerStyle={s.scrollOuter} showsVerticalScrollIndicator={false}>
        <OverscrollFill top={c.bg} bottom={c.backingBottom} />
        {/* Top plate (Figma "Top panel" 450:2334) */}
        <View style={[s.plate, { backgroundColor: c.bg, borderColor: c.panelStroke, paddingTop: topPad + rs(10) }]}>
          <Pressable onPress={goBack} hitSlop={12} style={[s.back, { top: topPad + rs(10) }]} accessibilityRole="button">
            <Ionicons name="chevron-back" size={rs(26)} color={c.text} />
          </Pressable>
          <Animated.View entering={FadeInDown.delay(60).duration(420)} style={s.hero}>
            <Pressable onPress={tapOscar} accessibilityRole="button" accessibilityLabel="Oscar">
              <Animated.View style={pumpStyle}>
                <Image source={OSCAR_BAGS} style={s.oscar} resizeMode="contain" />
              </Animated.View>
            </Pressable>
            {plus > 0 && (
              <Animated.View
                key={plus}
                entering={FadeInDown.duration(260)}
                exiting={FadeOutUp.duration(300)}
                style={s.plus}
                pointerEvents="none"
              >
                <View>
                  <Coin size={rs(22)} />
                </View>
                <Text style={s.plusText}>+{OSCAR_BONUS}</Text>
              </Animated.View>
            )}
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(110).duration(420)} style={[s.wallet, { borderColor: c.tileStroke }]}>
            <Text style={[s.balanceLbl, { color: c.textMuted }]}>{pickLang(lang, { ru: "Баланс", en: "Balance", kk: "Баланс" })}</Text>
            <View style={s.balanceRow}>
              <Text style={[s.balance, { color: c.text }]}>{coinsLabel(coins)}</Text>
              <View>
                <Coin size={rs(30)} />
              </View>
            </View>
          </Animated.View>
        </View>

        {/* Backing (Figma 450:2333) */}
        <View style={[s.body, { paddingBottom: bottomPad + rs(40) }]}>
          <LinearGradient
            colors={[c.backingTop, c.backingMid, c.backingBottom]}
            locations={[0, 0.65, 1]}
            style={s.backing}
            pointerEvents="none"
          />

          {/* Daily bonus — weekly streak calendar */}
          <Animated.View entering={FadeInDown.delay(100).duration(380)}>
            <DailyRewards width={contentW} onClaim={addCoins} />
          </Animated.View>

          <Text style={[s.section, { color: c.text, marginTop: rs(28) }]}>{pickLang(lang, { ru: "Пополнить", en: "Top up", kk: "Толтыру" })}</Text>
          <View style={s.packs}>
            {PACKS.map((p, i) => {
              const popular = p.badge?.kind === "popular";
              return (
                <Animated.View key={p.coins} entering={FadeInDown.delay(120 + i * 50).duration(380)}>
                  <Pressable
                    onPress={() => buy(p)}
                    style={({ pressed }) => [
                      s.pack,
                      {
                        width: packW,
                        borderColor: popular ? GOLD : c.tileStroke,
                        borderWidth: popular ? 2 : 1,
                        opacity: busy === p.id ? 0.6 : pressed ? 0.9 : 1,
                      },
                    ]}
                  >
                    <LinearGradient colors={[c.tileTop, c.tileBottom]} style={s.fill} pointerEvents="none" />
                    <View style={s.packTop}>
                      <CoinPile count={p.pile} />
                      {p.badge && (
                        <View style={[s.badge, { backgroundColor: popular ? GOLD : darkPill }]}>
                          <Text style={[s.badgeText, { color: popular ? "#262628" : c.textSecondary }]}>
                            {pickLang(lang, p.badge)}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={[s.packCoins, { color: c.text }]}>{p.coins}</Text>
                    <Text style={[s.packUnit, { color: c.textMuted }]}>{coinsWord(p.coins, lang)}</Text>
                    <View style={[s.price, { backgroundColor: mode === "dark" ? "#F0EEE9" : "#FFFFFF" }]}>
                      <Text style={s.priceText}>{products[p.id]?.priceString ?? "…"}</Text>
                    </View>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>

          {/* «Бесплатные монеты» — same staggered entrance as the packs */}
          {ADS_ENABLED && (
          <Animated.View entering={FadeInDown.delay(120 + PACKS.length * 50).duration(380)}>
          <Pressable
            onPress={watchAd}
            style={({ pressed }) => [s.free, { borderColor: c.tileStroke, opacity: pressed ? 0.9 : 1 }]}
          >
            <LinearGradient colors={[c.tileTop, c.tileBottom]} style={s.fill} pointerEvents="none" />
            <View style={[s.freePlay, { backgroundColor: mode === "dark" ? "#18181A" : c.text }]}>
              <Ionicons name="play" size={rs(16)} color="#F0EEE9" style={{ marginLeft: rs(2) }} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.freeTitle, { color: c.text }]}>{pickLang(lang, { ru: "Бесплатные монеты", en: "Free coins", kk: "Тегін монеталар" })}</Text>
              <Text style={[s.freeSub, { color: c.textMuted }]}>
                {pickLang(lang, { ru: "Посмотри короткое видео", en: "Watch a short video", kk: "Қысқа бейне көріңіз" })}
              </Text>
            </View>
            <View style={s.freePill}>
              <Text style={s.freePillText}>+10</Text>
            </View>
          </Pressable>
          </Animated.View>
          )}

        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scrollOuter: { flexGrow: 1 },
  fill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  plate: {
    borderWidth: 1.5,
    borderTopWidth: 0,
    marginHorizontal: -1.5,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    paddingBottom: 18,
    alignItems: "center",
    zIndex: 1,
  },
  back: { position: "absolute", left: 16, width: 44, height: 44, justifyContent: "center", zIndex: 2 },
  hero: { marginTop: 24, alignItems: "center" },
  oscar: { width: 262, height: 188 },
  plus: { position: "absolute", top: -26, alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 6 },
  plusText: { color: GOLD, fontSize: 24, fontFamily: "Geologica_900Black", textShadowColor: "rgba(0,0,0,0.35)", textShadowRadius: 6 },
  wallet: {
    marginTop: 18,
    borderRadius: 24,
    borderWidth: 2.5,
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 28,
  },
  balanceRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  balance: { fontSize: 34, lineHeight: 40, letterSpacing: -0.6, fontFamily: "Geologica_900Black" },
  balanceUnit: { fontSize: 15, fontFamily: "Geologica_700Bold" },
  balanceLbl: { fontSize: 12, fontFamily: "Geologica_600SemiBold" },

  body: { flexGrow: 1, paddingTop: 30, paddingHorizontal: 24 },
  backing: { position: "absolute", top: -40, left: 0, right: 0, bottom: 0 },
  section: { fontSize: 19, letterSpacing: -0.2, fontFamily: "Geologica_800ExtraBold", marginBottom: 13 },

  packs: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  pack: { height: 148, borderRadius: 22, overflow: "hidden", padding: 14 },
  packTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  badge: { height: 21, borderRadius: 11, paddingHorizontal: 8, justifyContent: "center", marginTop: 4 },
  badgeText: { fontSize: 10, fontFamily: "Geologica_800ExtraBold" },
  packCoins: { fontSize: 27, letterSpacing: -0.4, fontFamily: "Geologica_900Black", marginTop: 6, marginLeft: 2 },
  packUnit: { fontSize: 12, fontFamily: "Geologica_600SemiBold", marginLeft: 2, marginTop: -2 },
  price: {
    position: "absolute",
    right: 14,
    bottom: 14,
    height: 27,
    borderRadius: 14,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  priceText: { color: "#262628", fontSize: 12, fontFamily: "Geologica_800ExtraBold" },

  free: {
    height: 76,
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 18,
  },
  freePlay: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  freeTitle: { fontSize: 15, fontFamily: "Geologica_800ExtraBold" },
  freeSub: { fontSize: 12, fontFamily: "Geologica_600SemiBold", marginTop: 4 },
  freePill: { height: 30, borderRadius: 15, paddingHorizontal: 12, backgroundColor: GOLD, justifyContent: "center" },
  freePillText: { color: "#262628", fontSize: 13, fontFamily: "Geologica_900Black" },

});
