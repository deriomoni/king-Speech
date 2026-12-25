// Coins floating up whenever the wallet grows (see lib/coinBurst). Drawn in a
// full-window overlay on iOS so it shows above modals (victory screen, ad
// sheets), never catches touches.
import React, { useEffect, useState } from "react";
import { Platform, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { FullWindowOverlay } from "react-native-screens";
import GoldCoin, { COIN_GOLD } from "@/components/GoldCoin";
import { onCoinBurst } from "@/lib/coinBurst";
import * as Haptics from "@/lib/haptics";

const COINS = 9;
const DUR = 1300;

type Burst = { id: number; amount: number };

function RisingCoin({ i, w, h }: { i: number; w: number; h: number }) {
  const p = useSharedValue(0);
  // fixed per-coin path, worked out on the JS side (no JS calls in worklets)
  const x0 = (i - (COINS - 1) / 2) * 22 + ((i * 37) % 13) - 6;
  const drift = ((i * 53) % 41) - 20;
  const rise = h * (0.28 + ((i * 29) % 17) / 100);
  const size = 24 + ((i * 7) % 3) * 4;
  const delay = i * 55;
  const spin = ((i % 2) * 2 - 1) * 40;
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: DUR, easing: Easing.out(Easing.cubic) }));
  }, [p, delay]);
  const st = useAnimatedStyle(() => {
    const v = p.value;
    const opacity = v < 0.12 ? v / 0.12 : v > 0.7 ? Math.max(0, (1 - v) / 0.3) : 1;
    const scale = v < 0.18 ? 0.4 + (v / 0.18) * 0.6 : 1;
    return {
      opacity,
      transform: [
        { translateX: x0 + drift * v },
        { translateY: -rise * v },
        { rotate: `${spin * v}deg` },
        { scale },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: "absolute", left: w / 2 - size / 2, top: h * 0.62 }, st]}>
      <GoldCoin size={size} />
    </Animated.View>
  );
}

function PlusLabel({ amount, w, h }: { amount: number; w: number; h: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: DUR + 300, easing: Easing.out(Easing.quad) });
  }, [p]);
  const st = useAnimatedStyle(() => {
    const v = p.value;
    return {
      opacity: v < 0.15 ? v / 0.15 : v > 0.72 ? Math.max(0, (1 - v) / 0.28) : 1,
      transform: [{ translateY: -h * 0.16 * v }, { scale: v < 0.15 ? 0.7 + v * 2 : 1 }],
    };
  });
  return (
    <Animated.View style={[{ position: "absolute", left: 0, width: w, top: h * 0.55, alignItems: "center" }, st]}>
      <Text style={styles.plus}>+{amount}</Text>
    </Animated.View>
  );
}

function BurstView({ burst, onDone }: { burst: Burst; onDone: (id: number) => void }) {
  const { width: w, height: h } = useWindowDimensions();
  useEffect(() => {
    const t = setTimeout(() => onDone(burst.id), DUR + COINS * 55 + 400);
    return () => clearTimeout(t);
  }, [burst.id, onDone]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: COINS }, (_, i) => (
        <RisingCoin key={i} i={i} w={w} h={h} />
      ))}
      <PlusLabel amount={burst.amount} w={w} h={h} />
    </View>
  );
}

let seq = 0;

export default function CoinRiseHost() {
  const [bursts, setBursts] = useState<Burst[]>([]);
  useEffect(
    () =>
      onCoinBurst((amount) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setBursts((b) => [...b.slice(-2), { id: ++seq, amount }]);
      }),
    [],
  );
  const done = React.useCallback((id: number) => setBursts((b) => b.filter((x) => x.id !== id)), []);
  if (bursts.length === 0) return null;
  const body = (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {bursts.map((b) => (
        <BurstView key={b.id} burst={b} onDone={done} />
      ))}
    </View>
  );
  return Platform.OS === "ios" ? <FullWindowOverlay>{body}</FullWindowOverlay> : body;
}

const styles = StyleSheet.create({
  plus: {
    fontFamily: "Geologica_800ExtraBold",
    fontSize: 34,
    color: COIN_GOLD,
    textShadowColor: "rgba(0,0,0,0.35)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
});
