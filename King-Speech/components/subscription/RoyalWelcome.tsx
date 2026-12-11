// Oscar's «welcome to Royal» on the Path, right after the coronation.
//
// The coronation ends in a white flash and lands on the Path. It calls
// armRoyalWelcome(): the flag goes to AsyncStorage (survives a restart) and
// any mounted Path hears it at once, so the white is already up under the
// navigation. The Path's overlay then fades the white away and slides in a
// sheet: Oscar + «Поздравляю…» + «Вперёд». The flag is cleared when shown.
import React, { useEffect, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import AsyncStorage from "@react-native-async-storage/async-storage";
import OscarMascot from "@/components/OscarMascot";
import * as Haptics from "@/lib/haptics";
import { rs } from "@/lib/responsive";
import { pickLang, useLang } from "@/context/LangContext";

export const ROYAL_WELCOME_KEY = "@kingspeech_royal_welcome_v1";

const listeners = new Set<() => void>();

/** Called by the coronation right before it navigates to the Path. */
export function armRoyalWelcome() {
  AsyncStorage.setItem(ROYAL_WELCOME_KEY, "1").catch(() => {});
  listeners.forEach((f) => f());
}

/**
 * `checked` — the stored flag has been read (other overlays should wait for it);
 * `active` — the welcome is showing (other overlays should wait until it closes).
 */
export function useRoyalWelcome() {
  const [checked, setChecked] = useState(false);
  const [active, setActive] = useState(false);
  useEffect(() => {
    const arm = () => setActive(true);
    listeners.add(arm);
    AsyncStorage.getItem(ROYAL_WELCOME_KEY)
      .then((v) => {
        if (v === "1") setActive(true);
      })
      .catch(() => {})
      .finally(() => setChecked(true));
    return () => {
      listeners.delete(arm);
    };
  }, []);
  return {
    checked,
    active,
    close: () => {
      setActive(false);
      AsyncStorage.removeItem(ROYAL_WELCOME_KEY).catch(() => {});
    },
  };
}

const VIOLET = "#9468FB";
const INK = "#262628";

export default function RoyalWelcomeOverlay({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { lang } = useLang();
  const insets = useSafeAreaInsets();
  const bottomPad = Platform.OS === "web" ? 24 : insets.bottom;
  const white = useSharedValue(1);
  const dim = useSharedValue(0);
  const sheet = useSharedValue(0);

  useEffect(() => {
    if (!visible) return;
    // the white from the coronation burst melts into the Path
    white.value = 1;
    dim.value = 0;
    sheet.value = 0;
    white.value = withDelay(350, withTiming(0, { duration: 750, easing: Easing.out(Easing.quad) }));
    dim.value = withDelay(700, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
    // a calm slide-up + fade: plain timing, ease-out, no overshoot
    sheet.value = withDelay(800, withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) }));
    const t = setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}), 950);
    return () => clearTimeout(t);
  }, [visible]);

  const SHEET_RUN = rs(56); // a short slide: the sheet mostly fades in, it never jumps
  const whiteSt = useAnimatedStyle(() => ({ opacity: white.value }));
  const dimSt = useAnimatedStyle(() => ({ opacity: dim.value }));
  const sheetSt = useAnimatedStyle(() => ({ opacity: sheet.value, transform: [{ translateY: (1 - sheet.value) * SHEET_RUN }] }));

  const done = () => {
    Haptics.selectionAsync().catch(() => {});
    sheet.value = withTiming(0, { duration: 240, easing: Easing.in(Easing.cubic) });
    dim.value = withTiming(0, { duration: 260 });
    setTimeout(onClose, 260);
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={done} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, dimSt]}>
        <BlurView intensity={18} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(38,38,40,0.62)" }]} />
        <Pressable style={StyleSheet.absoluteFill} onPress={done} />
      </Animated.View>

      <View style={s.bottom} pointerEvents="box-none">
        <Animated.View style={[s.sheetWrap, sheetSt]}>
          <View style={s.oscar} pointerEvents="none">
            {/* idle: calm blinking — the «happy» timeline hops */}
            <OscarMascot emotion="idle" size={rs(150)} tight />
          </View>
          <View style={[s.sheet, { paddingBottom: bottomPad + rs(20) }]}>
            <Text style={s.kicker}>{pickLang(lang, { ru: "КОРОЛЕВСКИЙ ПЛАН", en: "ROYAL PLAN", kk: "ПАТША ЖОСПАРЫ" })}</Text>
            <Text style={s.title}>
              {pickLang(lang, {
                ru: "Поздравляю с Королевским планом!",
                en: "Congrats on the Royal plan!",
                kk: "Патша жоспарымен құттықтаймын!",
              })}
            </Text>
            <Text style={s.body}>
              {pickLang(lang, {
                ru: "Теперь весь путь открыт — пойдём дальше вместе",
                en: "The whole path is open now — let's keep going together",
                kk: "Енді бүкіл жол ашық — әрі қарай бірге барайық",
              })}
            </Text>
            <Pressable onPress={done} accessibilityRole="button" style={({ pressed }) => [s.cta, { opacity: pressed ? 0.88 : 1 }]}>
              <Text style={s.ctaText}>{pickLang(lang, { ru: "Вперёд", en: "Let's go", kk: "Алға" })}</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>

      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#FFFFFF" }, whiteSt]} />
    </Modal>
  );
}

const s = StyleSheet.create({
  bottom: { flex: 1, justifyContent: "flex-end" },
  sheetWrap: { alignItems: "center" },
  oscar: { marginBottom: -rs(12), zIndex: 2 },
  sheet: {
    alignSelf: "stretch",
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: rs(32),
    borderTopRightRadius: rs(32),
    paddingTop: rs(34),
    paddingHorizontal: rs(28),
    alignItems: "center",
  },
  kicker: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(11), letterSpacing: 1.6, color: VIOLET },
  title: {
    fontFamily: "Geologica_800ExtraBold",
    fontSize: rs(24),
    lineHeight: rs(29),
    letterSpacing: -0.4,
    color: INK,
    textAlign: "center",
    marginTop: rs(8),
  },
  body: {
    fontFamily: "Geologica_400Regular",
    fontSize: rs(15),
    lineHeight: rs(21),
    color: "rgba(38,38,40,0.72)",
    textAlign: "center",
    marginTop: rs(8),
    maxWidth: rs(300),
  },
  cta: {
    marginTop: rs(22),
    alignSelf: "stretch",
    height: rs(54),
    borderRadius: rs(32),
    backgroundColor: "#FFD857",
    alignItems: "center",
    justifyContent: "center",
  },
  ctaText: { fontFamily: "Geologica_900Black", fontSize: rs(16), color: INK },
});
