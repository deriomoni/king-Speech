// «Коронация» — what the player sees right after buying Royal (or Emperor).
//
//   · a calm neutral night behind it (StageBackdrop: dark gradient, one violet glow, floor grid)
//   · one small kicker «PREMIUM SUBSCRIPTION» (English in every language) —
//     no big title, the showcase gets the room
//   · FeatureShowcase: four short scenes of what just opened,
//     auto-advancing, tap to skip
//   · all motion is calm: timings with ease-out, no springs / overshoot
//   · «Начать» (white PillButton) appears once the second scene has played
//   · pressing it: a white burst grows from the button over the whole screen,
//     then (Royal) Oscar's welcome is armed and the player lands on the Path,
//     where that white melts away (components/subscription/RoyalWelcome).
// Everything moves on the UI thread (Reanimated).
import React, { useEffect, useRef, useState } from "react";
import { View, StyleSheet, Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { playSfx } from "@/lib/sfx";
import { rs } from "@/lib/responsive";
import { pickLang, type Lang } from "@/context/LangContext";
import StageBackdrop from "./StageBackdrop";
import GradientText from "./GradientText";
import FeatureShowcase from "./FeatureShowcase";
import PillButton from "./PillButton";
import { armRoyalWelcome } from "./RoyalWelcome";

export type Tier = "royal" | "emperor";
type L10n = { ru: string; en: string; kk: string };
type Item = { title: string; detail: string };

const ACCENT: Record<Tier, string> = { royal: "#B99CFF", emperor: "#E6D2A8" };

const COPY: Record<Tier, { kicker: L10n; title?: L10n }> = {
  royal: {
    kicker: { ru: "Королевская подписка", en: "Royal Subscription", kk: "Патша жазылымы" },
  },
  emperor: {
    kicker: {
      ru: "ИМПЕРАТОРСКИЙ ПЛАН",
      en: "EMPEROR PLAN",
      kk: "ИМПЕРАТОР ЖОСПАРЫ",
    },
    title: { ru: "Без границ", en: "No limits", kk: "Шексіз мүмкіндік" },
  },
};

const START: L10n = { ru: "Начать", en: "Let's go", kk: "Бастау" };
const BURST_MS = 500;

export default function Coronation({
  tier,
  lang,
  onDone,
  previewScene,
}: {
  tier: Tier;
  lang: Lang;
  /** Kept for the caller's API; the benefits are now told by FeatureShowcase. */
  items?: Item[];
  onDone: () => void;
  /** Previews / screenshots only: hold the showcase on one scene. */
  previewScene?: number;
}) {
  const copy = COPY[tier];
  const t = (v: L10n) => pickLang(lang, v);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const topPad = Platform.OS === "web" ? 40 : insets.top;
  const bottomPad = Platform.OS === "web" ? 24 : insets.bottom;

  const cardW = Math.min(width - rs(40), rs(380));
  // no big title any more: the showcase takes the freed height
  const cardH = Math.max(rs(260), Math.min(rs(460), height * 0.5));

  const [ctaShown, setCtaShown] = useState(previewScene != null);
  const [burst, setBurst] = useState<{ x: number; y: number } | null>(null);
  const rootRef = useRef<React.ComponentRef<typeof View>>(null);
  const btnRef = useRef<any>(null);
  const leaving = useRef(false);

  const veil = useSharedValue(0);
  const grow = useSharedValue(0);
  useEffect(() => {
    veil.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) });
    const tm = setTimeout(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
      playSfx("success").catch(() => {});
    }, 350);
    // «Начать» must always be reachable, even if the scene timer is throttled
    const cta = setTimeout(() => setCtaShown(true), 7600);
    return () => {
      clearTimeout(tm);
      clearTimeout(cta);
    };
  }, []);

  const veilSt = useAnimatedStyle(() => ({ opacity: veil.value }));
  const R = Math.hypot(width, height) * 1.05; // enough to cover from any point
  const burstSt = useAnimatedStyle(() => ({
    transform: [{ scale: grow.value }],
  }));

  const finish = () => {
    if (tier === "royal") {
      armRoyalWelcome();
      onDone();
      router.replace("/(tabs)" as any);
    } else {
      onDone();
    }
  };

  const start = () => {
    if (leaving.current) return;
    leaving.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    const go = (x: number, y: number) => {
      setBurst({ x, y });
      grow.value = withTiming(1, {
        duration: BURST_MS,
        easing: Easing.inOut(Easing.cubic),
      });
      setTimeout(finish, BURST_MS + 40);
    };
    const fallback = () => go(width / 2, height - bottomPad - rs(50));
    const b = btnRef.current,
      r = rootRef.current;
    if (!b || !r) return fallback();
    r.measureInWindow((rx: number, ry: number) => {
      b.measureInWindow((bx: number, by: number, bw: number, bh: number) => {
        if (!bw) return fallback();
        go(bx - rx + bw / 2, by - ry + bh / 2);
      });
    });
  };

  return (
    <View ref={rootRef} style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, veilSt]}>
        <StageBackdrop />
      </Animated.View>

      <View
        style={[
          s.column,
          { paddingTop: topPad + rs(18), paddingBottom: bottomPad + rs(16) },
        ]}
      >
        <View style={s.middle}>
          <View style={{ alignItems: "center", marginBottom: copy.title ? rs(30) : rs(26) }}>
            <Animated.View entering={FadeInDown.delay(250).duration(520).easing(Easing.out(Easing.cubic))} style={s.kickerWrap}>
              <GradientText style={s.kicker} colors={["#F1EAFF", "#A27FFF"]} fallback={ACCENT[tier]}>
                {t(copy.kicker)}
              </GradientText>
            </Animated.View>
            {copy.title ? (
              <Animated.Text
                entering={FadeInDown.delay(400).duration(620).easing(Easing.out(Easing.cubic))}
                style={s.title}
              >
                {t(copy.title)}
              </Animated.Text>
            ) : null}
          </View>

          <Animated.View entering={FadeIn.delay(650).duration(520).easing(Easing.out(Easing.cubic))}>
            <FeatureShowcase
              lang={lang}
              width={cardW}
              height={cardH}
              onStep={(i) => i >= 2 && setCtaShown(true)}
              startAt={previewScene ?? 0}
              paused={previewScene != null}
            />
          </Animated.View>
        </View>

        <View style={s.footer}>
          {ctaShown ? (
            <Animated.View
              entering={FadeInUp.duration(480).easing(Easing.out(Easing.cubic))}
              ref={btnRef}
              collapsable={false}
            >
              <PillButton label={t(START)} onPress={start} variant="light" />
            </Animated.View>
          ) : null}
        </View>
      </View>

      {burst ? (
        <Animated.View
          pointerEvents="auto"
          style={[
            {
              position: "absolute",
              left: burst.x - R,
              top: burst.y - R,
              width: R * 2,
              height: R * 2,
              borderRadius: R,
              backgroundColor: "#FFFFFF",
            },
            burstSt,
          ]}
        />
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  // a little lower than the block centre, closer to the showcase
  kickerWrap: { marginTop: rs(36) },
  column: { flex: 1, alignItems: "center" },
  middle: { flex: 1, alignItems: "center", justifyContent: "center" },
  kicker: {
    fontFamily: "InterTight_700Bold",
    fontSize: rs(28),
    lineHeight: rs(34),
    letterSpacing: -0.6,
    textAlign: "center",
  },
  title: {
    fontFamily: "Geologica_900Black",
    fontSize: rs(38),
    lineHeight: rs(42),
    letterSpacing: -1.2,
    color: "#FFFFFF",
    textAlign: "center",
    marginTop: rs(10),
    paddingHorizontal: rs(20),
  },
  footer: {
    alignSelf: "stretch",
    paddingHorizontal: rs(24),
    height: rs(80),
    justifyContent: "flex-end",
  },
});
