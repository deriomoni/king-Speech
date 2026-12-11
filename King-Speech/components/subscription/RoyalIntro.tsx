// «Переход на Королевский» — the first part of the Royal purchase ceremony.
//
//   video   Oscar raises his hands, an energy ball grows over him, explodes
//           (≈ 4 s) (assets/video/royal-coronation.mp4, with its own sound)
//   flash   the explosion burns everything out to white; onLight() fires so the
//           parent can start the premium melody
//   light   the explosion continues as a comic starburst (RoyalBurst) with
//           «Поздравляю! / Ты переходишь на Королевский план» on its black core
//   →       «Продолжить» hands over to <Coronation> (what the plan opened)
import React, { useEffect, useRef, useState } from "react";
import { View, StyleSheet, Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useVideoPlayer, VideoView } from "expo-video";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { playSfx } from "@/lib/sfx";
import { rs } from "@/lib/responsive";
import { pickLang, type Lang } from "@/context/LangContext";
import PillButton from "./PillButton";
import GradientText from "./GradientText";
import RoyalBurst from "./RoyalBurst";

const VIDEO = require("@/assets/video/royal-coronation.mp4");
/** The ball explodes at 4.0 s — the white flash starts with it (seconds). */
const FLASH_AT = 3.9;
/** If the video can't start or report time (web autoplay rules, slow device). */
const FALLBACK_MS = 9000;

// Web: expo-video leaves the <video> at its intrinsic size (inset:0 doesn't
// stretch a replaced element), so «cover» needs an explicit 100% box.
if (Platform.OS === "web" && typeof document !== "undefined" && !document.getElementById("royal-intro-css")) {
  const css = document.createElement("style");
  css.id = "royal-intro-css";
  css.textContent = "[data-royal-intro] video{width:100%!important;height:100%!important;object-fit:cover}";
  document.head.appendChild(css);
}

const COPY = {
  title: { ru: "Поздравляю!", en: "Congratulations!", kk: "Құттықтаймын!" },
  lead: {
    ru: "Ты переходишь\nна Королевский план",
    en: "You're moving up\nto the Royal plan",
    kk: "Сен Патша\nжоспарына өтесің",
  },
  next: { ru: "Продолжить", en: "Continue", kk: "Жалғастыру" },
};

export default function RoyalIntro({
  lang,
  onDone,
  onLight,
}: {
  lang: Lang;
  onDone: () => void;
  /** Fires when the white flash starts — the parent starts the premium melody here. */
  onLight?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const bottomPad = Platform.OS === "web" ? 24 : insets.bottom;
  const [light, setLight] = useState(false);
  const flashed = useRef(false);
  const flash = useSharedValue(0);
  const cta = useSharedValue(0);

  const player = useVideoPlayer(VIDEO, (p) => {
    try {
      p.loop = false;
      p.muted = true; // the clip has no audio track; its sound is the premium-intro sting (lib/music)
      p.timeUpdateEventInterval = 0.1;
      p.play();
    } catch {}
  });

  const goLight = () => {
    if (flashed.current) return;
    flashed.current = true;
    try {
      onLight?.();
    } catch {}
    // burn to white, then the bright screen fades in under it
    flash.value = withSequence(
      withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 180 }),
      withTiming(0, { duration: 900, easing: Easing.inOut(Easing.quad) }),
    );
    setTimeout(() => {
      setLight(true);
      try {
        player.pause();
      } catch {}
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      playSfx("success").catch(() => {});
      cta.value = withDelay(1300, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
    }, 520);
  };

  useEffect(() => {
    const subs = [
      player.addListener("timeUpdate", ({ currentTime }) => {
        if (currentTime >= FLASH_AT) goLight();
      }),
      player.addListener("playToEnd", goLight),
    ];
    // a browser may hold back autoplay until the next tick
    const retry = setTimeout(() => {
      try {
        if (!player.playing && !flashed.current) player.play();
      } catch {}
    }, 700);
    const fallback = setTimeout(goLight, FALLBACK_MS);
    return () => {
      subs.forEach((s) => s.remove());
      clearTimeout(retry);
      clearTimeout(fallback);
    };
  }, [player]);

  const flashSt = useAnimatedStyle(() => ({ opacity: flash.value }));
  const titleLift = rs(26);
  const ctaLift = rs(16); // rs() is plain JS — calling it inside the worklet crashed iOS
  const ctaSt = useAnimatedStyle(() => ({
    opacity: cta.value,
    transform: [{ translateY: (1 - cta.value) * ctaLift }],
  }));
  const t = (v: { ru: string; en: string; kk: string }) => pickLang(lang, v);

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: "#050308" }]}>
      {!light ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none" {...({ dataSet: { royalIntro: "1" } } as any)}>
          <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} pointerEvents="none" />
        </View>
      ) : (
        <View style={StyleSheet.absoluteFill}>
          <RoyalBurst cy={BURST_CY} delay={140} />

          <View style={[st.center, { top: height * BURST_CY - rs(80) }]} pointerEvents="none">
            {/* «Поздравляю!» lands letter by letter out of the blast */}
            <View style={st.titleRow}>
              {Array.from(t(COPY.title)).map((ch, i) => (
                <Letter key={i} ch={ch} delay={420 + i * 55} lift={titleLift} />
              ))}
            </View>
            <Animated.Text entering={FadeIn.delay(1150).duration(700)} style={st.lead}>
              {t(COPY.lead)}
            </Animated.Text>
          </View>

          <Animated.View style={[st.footer, { paddingBottom: bottomPad + rs(20) }, ctaSt]}>
            <PillButton label={t(COPY.next)} onPress={onDone} variant="dark" />
          </Animated.View>
        </View>
      )}

      {/* white-out between the video and the fire screen */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#FFFFFF" }, flashSt]} />
    </View>
  );
}

const BURST_CY = 0.44;

/** One letter of the headline: drops in from above, oversized and blurred-out by opacity, settles calmly. */
function Letter({ ch, delay, lift }: { ch: string; delay: number; lift: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));
  }, []);
  const ls = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [{ translateY: (1 - p.value) * -lift }, { scale: 1.8 - p.value * 0.8 }],
  }));
  return (
    <Animated.View style={ls}>
      <GradientText style={st.title} colors={["#FFFFFF", "#D8C6FF"]}>{ch === " " ? " " : ch}</GradientText>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  center: { position: "absolute", left: 0, right: 0, alignItems: "center", paddingHorizontal: rs(28) },
  titleRow: { flexDirection: "row", justifyContent: "center", flexWrap: "nowrap" },
  title: {
    fontFamily: "InterTight_700Bold",
    fontSize: rs(48),
    lineHeight: rs(56),
    letterSpacing: 0,
    color: "#FFFFFF",
    textAlign: "center",
    textShadowColor: "rgba(5,3,8,0.95)",
    textShadowRadius: 18,
    textShadowOffset: { width: 0, height: 2 },
  },
  lead: {
    fontFamily: "InterTight_500Medium",
    fontSize: rs(17),
    lineHeight: rs(23),
    color: "rgba(255,255,255,0.78)",
    textAlign: "center",
    marginTop: rs(12),
    textShadowColor: "rgba(5,3,8,0.9)",
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 1 },
  },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: rs(24) },
});
