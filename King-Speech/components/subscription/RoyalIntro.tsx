// «Переход на Королевский» — the first part of the Royal purchase ceremony.
//
//   video   Oscar raises his hands, an energy ball grows over him, explodes
//           (≈ 4 s) and the screen fills with rays (assets/video/royal-coronation.mp4)
//   flash   at the end of the video everything burns out to white
//   light   a very bright screen: «Поздравляю! Вы переходите на Королевский уровень»
//   →       «Продолжить» hands over to <Coronation> (what the plan opened)
import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useVideoPlayer, VideoView } from "expo-video";
import Svg, { Defs, RadialGradient, Stop, Rect } from "react-native-svg";
import { SvgXml } from "react-native-svg";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { isSfxMuted, playSfx } from "@/lib/sfx";
import { rs } from "@/lib/responsive";
import { pickLang, type Lang } from "@/context/LangContext";
import { CROWN_ICON_SVG } from "@/assets/figma/new/svgs";

const VIDEO = require("@/assets/video/royal-coronation.mp4");
/** The rays fade out near the end — the white flash starts here (seconds). */
const FLASH_AT = 6.0;
/** If the video can't start or report time (web autoplay rules, slow device). */
const FALLBACK_MS = 9000;

const INK = "#2A0E4A";

// Web: expo-video leaves the <video> at its intrinsic size (inset:0 doesn't
// stretch a replaced element), so «cover» needs an explicit 100% box.
if (Platform.OS === "web" && typeof document !== "undefined" && !document.getElementById("royal-intro-css")) {
  const css = document.createElement("style");
  css.id = "royal-intro-css";
  css.textContent = "[data-royal-intro] video{width:100%!important;height:100%!important;object-fit:cover}";
  document.head.appendChild(css);
}

const COPY = {
  kicker: { ru: "КОРОЛЕВСКИЙ ПЛАН", en: "ROYAL PLAN", kk: "ПАТША ЖОСПАРЫ" },
  title: { ru: "Поздравляю!", en: "Congratulations!", kk: "Құттықтаймын!" },
  lead: {
    ru: "Вы переходите\nна Королевский уровень",
    en: "You're moving up\nto the Royal level",
    kk: "Сіз Патша\nдеңгейіне өтесіз",
  },
  next: { ru: "Продолжить", en: "Continue", kk: "Жалғастыру" },
};

export default function RoyalIntro({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const bottomPad = Platform.OS === "web" ? 24 : insets.bottom;
  const [light, setLight] = useState(false);
  const flashed = useRef(false);
  const flash = useSharedValue(0);
  const glow = useSharedValue(0);

  const player = useVideoPlayer(VIDEO, (p) => {
    try {
      p.loop = false;
      p.muted = isSfxMuted();
      p.timeUpdateEventInterval = 0.1;
      p.play();
    } catch {}
  });

  const goLight = () => {
    if (flashed.current) return;
    flashed.current = true;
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
      glow.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
    }, 520);
  };

  useEffect(() => {
    const subs = [
      player.addListener("timeUpdate", ({ currentTime }) => {
        if (currentTime >= FLASH_AT) goLight();
      }),
      player.addListener("playToEnd", goLight),
    ];
    // Browsers may refuse autoplay with sound: retry muted.
    const retry = setTimeout(() => {
      try {
        if (!player.playing && !flashed.current) {
          player.muted = true;
          player.play();
        }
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
  const glowSt = useAnimatedStyle(() => ({ opacity: 0.75 + glow.value * 0.25, transform: [{ scale: 0.94 + glow.value * 0.08 }] }));
  const t = (v: { ru: string; en: string; kk: string }) => pickLang(lang, v);

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: light ? "#FFFFFF" : "#0E0626" }]}>
      {!light ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none" {...({ dataSet: { royalIntro: "1" } } as any)}>
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          nativeControls={false}
          pointerEvents="none"
        />
        </View>
      ) : (
        <View style={StyleSheet.absoluteFill}>
          <LinearGradient colors={["#FFFFFF", "#FFF8FF", "#F7E8FF"]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
          {/* the light that's left after the explosion */}
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, glowSt]}>
            <Svg width="100%" height="100%" viewBox="0 0 100 180" preserveAspectRatio="xMidYMid slice">
              <Defs>
                <RadialGradient id="royalAfterglow" cx="50%" cy="40%" r="60%">
                  <Stop offset="0" stopColor="#FFE7A3" stopOpacity="0.9" />
                  <Stop offset="0.35" stopColor="#F4C8FF" stopOpacity="0.55" />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="100" height="180" fill="url(#royalAfterglow)" />
            </Svg>
          </Animated.View>

          <View style={st.center}>
            <Animated.View entering={ZoomIn.delay(150).springify().damping(11)}>
              <SvgXml xml={CROWN_ICON_SVG} width={rs(96)} height={rs(96) * (422 / 548)} />
            </Animated.View>
            <Animated.Text entering={FadeInDown.delay(350).duration(500)} style={st.kicker}>
              {t(COPY.kicker)}
            </Animated.Text>
            <Animated.Text entering={ZoomIn.delay(500).springify().damping(12)} style={st.title}>
              {t(COPY.title)}
            </Animated.Text>
            <Animated.Text entering={FadeIn.delay(850).duration(600)} style={st.lead}>
              {t(COPY.lead)}
            </Animated.Text>
          </View>

          <Animated.View entering={FadeInUp.delay(1400).duration(500)} style={[st.footer, { paddingBottom: bottomPad + rs(16) }]}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                onDone();
              }}
              style={({ pressed }) => [st.ctaWrap, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}
            >
              <LinearGradient colors={["#7B3BF2", "#C23DD8"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.cta}>
                <Text style={st.ctaText}>{t(COPY.next)}</Text>
              </LinearGradient>
            </Pressable>
          </Animated.View>
        </View>
      )}

      {/* white-out between the video and the bright screen */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#FFFFFF" }, flashSt]} />
    </View>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: rs(28), paddingBottom: rs(60) },
  kicker: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(12), letterSpacing: 2.2, color: "#A24BD6", marginTop: rs(22) },
  title: {
    fontFamily: "Geologica_900Black",
    fontSize: rs(44),
    lineHeight: rs(50),
    letterSpacing: -1,
    color: INK,
    textAlign: "center",
    marginTop: rs(10),
  },
  lead: {
    fontFamily: "Geologica_600SemiBold",
    fontSize: rs(19),
    lineHeight: rs(26),
    color: "rgba(42,14,74,0.72)",
    textAlign: "center",
    marginTop: rs(14),
  },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: rs(24) },
  ctaWrap: { borderRadius: rs(28), overflow: "hidden" },
  cta: { height: rs(56), borderRadius: rs(28), alignItems: "center", justifyContent: "center" },
  ctaText: { fontFamily: "Geologica_900Black", fontSize: rs(17), color: "#FFFFFF", letterSpacing: -0.2 },
});
