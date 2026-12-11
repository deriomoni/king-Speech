// «Переход на Королевский» — the first part of the Royal purchase ceremony.
//
//   video   Oscar raises his hands, an energy ball grows over him, explodes
//           (≈ 4 s) (assets/video/royal-coronation.mp4, with its own sound)
//   flash   the explosion burns everything out to white; onLight() fires so the
//           parent can start the premium melody
//   light   royal energy burning (EnergyFire) + laurel crest:
//           «Поздравляю! Ты переходишь на Королевский уровень»
//   →       «Продолжить» hands over to <Coronation> (what the plan opened)
import React, { useEffect, useRef, useState } from "react";
import { View, StyleSheet, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useVideoPlayer, VideoView } from "expo-video";
import Animated, {
  Easing,
  FadeInDown,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { playSfx } from "@/lib/sfx";
import { rs } from "@/lib/responsive";
import { pickLang, type Lang } from "@/context/LangContext";
import Button3D from "./Button3D";
import EnergyFire from "./EnergyFire";
import Laurel from "./Laurel";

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
  kicker: { ru: "КОРОЛЕВСКИЙ ПЛАН", en: "ROYAL PLAN", kk: "ПАТША ЖОСПАРЫ" },
  title: { ru: "Поздравляю!", en: "Congratulations!", kk: "Құттықтаймын!" },
  lead: {
    ru: "Ты переходишь\nна Королевский уровень",
    en: "You're moving up\nto the Royal level",
    kk: "Сіз Патша\nдеңгейіне өтесіз",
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
      cta.value = withDelay(1500, withSpring(1, { damping: 10, stiffness: 140, mass: 0.9 }));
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
  const ctaLift = rs(40); // rs() is plain JS — calling it inside the worklet crashed iOS
  const ctaSt = useAnimatedStyle(() => ({
    opacity: Math.min(1, cta.value * 1.6),
    transform: [{ translateY: (1 - cta.value) * ctaLift }, { scale: 0.7 + cta.value * 0.3 }],
  }));
  const t = (v: { ru: string; en: string; kk: string }) => pickLang(lang, v);

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: "#0E0626" }]}>
      {!light ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none" {...({ dataSet: { royalIntro: "1" } } as any)}>
          <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} pointerEvents="none" />
        </View>
      ) : (
        <View style={StyleSheet.absoluteFill}>
          <EnergyFire coreY={0.36} />

          <View style={st.center}>
            {/* laurel crest around the kicker */}
            <View style={st.crest}>
              <Laurel height={LAUREL_H} side="left" delay={150} />
              <Animated.Text entering={FadeInDown.delay(420).duration(500)} style={st.kicker}>
                {t(COPY.kicker)}
              </Animated.Text>
              <Laurel height={LAUREL_H} side="right" delay={280} />
            </View>
            <Animated.Text entering={ZoomIn.delay(520).springify().damping(12)} style={st.title}>
              {t(COPY.title)}
            </Animated.Text>
            <Animated.Text entering={FadeInDown.delay(880).duration(600)} style={st.lead}>
              {t(COPY.lead)}
            </Animated.Text>
          </View>

          <Animated.View style={[st.footer, { paddingBottom: bottomPad + rs(20) }, ctaSt]}>
            <Button3D
              label={t(COPY.next)}
              onPress={onDone}
              colors={["#C9A6FF", "#9468FB", "#6D35E8"]}
              base="#3A1290"
              glow="#B57BFF"
              textColor="#FFFFFF"
            />
          </Animated.View>
        </View>
      )}

      {/* white-out between the video and the fire screen */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#FFFFFF" }, flashSt]} />
    </View>
  );
}

const LAUREL_H = rs(108);

const st = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: rs(24), paddingBottom: rs(120) },
  crest: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: rs(2) },
  kicker: {
    fontFamily: "Geologica_800ExtraBold",
    fontSize: rs(12),
    letterSpacing: 2.6,
    color: "#FFD66B",
    marginBottom: rs(16),
  },
  title: {
    fontFamily: "Geologica_900Black",
    fontSize: rs(48),
    lineHeight: rs(54),
    letterSpacing: -1.2,
    color: "#FFF6E3",
    textAlign: "center",
    marginTop: rs(8),
    textShadowColor: "rgba(255,120,40,0.75)",
    textShadowRadius: 22,
    textShadowOffset: { width: 0, height: 0 },
  },
  lead: {
    fontFamily: "Geologica_500Medium",
    fontSize: rs(19),
    lineHeight: rs(27),
    color: "rgba(255,236,214,0.82)",
    textAlign: "center",
    marginTop: rs(16),
    maxWidth: rs(300),
  },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: rs(24) },
});
