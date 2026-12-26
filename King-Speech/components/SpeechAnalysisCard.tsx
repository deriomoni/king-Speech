// After signing in (or continuing as a guest) and finishing sign-up: a calm
// bottom card — Oscar is an AI helper who scores your speech and gives
// feedback — with a quiet «Узнать подробнее». The choice itself («Принять» /
// «Не принимать») is made on the «Анализ речи» screen. Shown until the player
// decides. Mounted once in app/_layout.
import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, usePathname } from "expo-router";
import Animated, { Easing, FadeIn, SlideInDown } from "react-native-reanimated";
import { getAiConsent, loadAiConsent, onAiConsent } from "@/lib/aiConsent";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { useLang, pickLang } from "@/context/LangContext";

const OPEN_DELAY_MS = 900;

export default function SpeechAnalysisCard() {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const { lang } = useLang();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const ink = (a: number) => (isDark ? `rgba(240,238,233,${a})` : `rgba(38,38,40,${a})`);

  const [consent, setConsent] = useState(getAiConsent());
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    loadAiConsent().then((s) => {
      setConsent(s);
      setLoaded(true);
    });
    return onAiConsent(setConsent);
  }, []);

  const due = loaded && consent === null && !!user?.profileCompleted;
  // the screens the card leads to (and the welcome/sign-up ones) stay clear
  const away = pathname === "/speech-analysis" || pathname === "/privacy";
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!due) {
      setReady(false);
      return;
    }
    const id = setTimeout(() => setReady(true), OPEN_DELAY_MS);
    return () => clearTimeout(id);
  }, [due]);
  const visible = due && ready && !away;

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      {visible ? (
        <View style={st.root}>
          <Animated.View entering={FadeIn.duration(350)} style={[StyleSheet.absoluteFill, st.dim]} />
          <Animated.View
            entering={SlideInDown.duration(480).easing(Easing.out(Easing.cubic))}
            style={[st.card, { backgroundColor: theme.bg, paddingBottom: insets.bottom + 18 }]}
          >
            <View style={[st.grabber, { backgroundColor: ink(0.15) }]} />
            <Text style={[st.title, { color: theme.text }]}>
              {pickLang(lang, { ru: "Знакомьтесь, Оскар", en: "Meet Oscar", kk: "Танысыңыз, Оскар" })}
            </Text>
            <Text style={[st.text, { color: ink(0.75) }]}>
              {pickLang(lang, {
                ru: "Оскар — ИИ-помощник. Он оценивает вашу речь и даёт обратную связь, чтобы вы говорили увереннее.",
                en: "Oscar is an AI helper. He scores your speech and gives feedback so you speak with more confidence.",
                kk: "Оскар — ЖИ-көмекші. Ол сөзіңізді бағалап, сенімдірек сөйлеуіңіз үшін кері байланыс береді.",
              })}
            </Text>
            <Pressable
              onPress={() => router.push("/speech-analysis" as any)}
              style={({ pressed }) => [st.btn, { backgroundColor: ink(0.08), borderColor: ink(0.14), opacity: pressed ? 0.8 : 1 }]}
              accessibilityRole="button"
            >
              <Text style={[st.btnText, { color: theme.text }]}>
                {pickLang(lang, { ru: "Узнать подробнее", en: "Learn more", kk: "Толығырақ білу" })}
              </Text>
            </Pressable>
          </Animated.View>
        </View>
      ) : null}
    </Modal>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  dim: { backgroundColor: "rgba(0,0,0,0.45)" },
  card: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 10 },
  grabber: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, marginBottom: 20 },
  title: { fontFamily: "Geologica_800ExtraBold", fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  text: { fontFamily: "Geologica_500Medium", fontSize: 16, lineHeight: 23, marginTop: 8, marginBottom: 24 },
  btn: { height: 52, borderRadius: 26, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  btnText: { fontFamily: "Geologica_700Bold", fontSize: 16 },
});
