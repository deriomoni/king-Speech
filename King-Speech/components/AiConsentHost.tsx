// «Ваша речь и ИИ» — the consent card (App Review 5.1.1 / 5.1.2). Says plainly
// what leaves the phone, to whom and why, and asks before anything is sent.
// Opens by itself once a signed-in player reaches the app with no answer yet,
// and again whenever a feature needs AI and permission isn't given
// (requestAiConsent). Mounted once in app/_layout.
import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, usePathname } from "expo-router";
import * as Haptics from "@/lib/haptics";
import { getAiConsent, loadAiConsent, onAiConsent, setAiConsent, setAiConsentAsker } from "@/lib/aiConsent";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { useLang, pickLang } from "@/context/LangContext";

type L = { ru: string; en: string; kk: string };

const WHO: { icon: keyof typeof Ionicons.glyphMap; name: string; what: L }[] = [
  {
    icon: "mic-outline",
    name: "OpenAI",
    what: {
      ru: "превращает запись вашей речи в текст",
      en: "turns the recording of your speech into text",
      kk: "сөзіңіздің жазбасын мәтінге айналдырады",
    },
  },
  {
    icon: "sparkles-outline",
    name: "Anthropic (Claude)",
    what: {
      ru: "по этому тексту оценивает речь и пишет советы Оскара",
      en: "scores your speech from that text and writes Oscar's tips",
      kk: "осы мәтін бойынша сөзді бағалап, Оскардың кеңестерін жазады",
    },
  },
  {
    icon: "logo-apple",
    name: "Apple",
    what: {
      ru: "распознаёт слова на экране в словарном запасе и чтении",
      en: "recognises the words shown on screen in Vocabulary and Reading",
      kk: "Сөздік қор мен оқуда экрандағы сөздерді таниды",
    },
  },
];

export default function AiConsentHost() {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const { lang } = useLang();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const t = (v: L) => pickLang(lang, v);
  const ink = (a: number) => (isDark ? `rgba(240,238,233,${a})` : `rgba(38,38,40,${a})`);

  const [consent, setConsent] = useState(getAiConsent());
  const [loaded, setLoaded] = useState(false);
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    loadAiConsent().then((s) => {
      setConsent(s);
      setLoaded(true);
    });
    const off = onAiConsent(setConsent);
    setAiConsentAsker(() => setAsked(true));
    return () => {
      off();
      setAiConsentAsker(null);
    };
  }, []);

  // first visit: ask as soon as a signed-in player is in the app
  const firstAsk = loaded && consent === null && !!user?.profileCompleted;
  // stepping aside while the player reads the privacy policy screen
  const pathname = usePathname();
  const visible = (asked || firstAsk) && pathname !== "/privacy";

  const answer = (ok: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setAsked(false);
    setAiConsent(ok);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => answer(false)}>
      <View style={[st.root, { backgroundColor: theme.bg, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 12 }]}>
        <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
          <View style={[st.badge, { backgroundColor: ink(0.08) }]}>
            <Ionicons name="shield-checkmark-outline" size={28} color={theme.text} />
          </View>
          <Text style={[st.title, { color: theme.text }]}>{t({ ru: "Ваша речь и ИИ", en: "Your speech and AI", kk: "Сіздің сөзіңіз және ЖИ" })}</Text>
          <Text style={[st.lead, { color: ink(0.75) }]}>
            {t({
              ru: "Чтобы оценить вашу речь, King Speech отправляет запись голоса и её текст сторонним сервисам, в том числе сервисам искусственного интеллекта:",
              en: "To score your speech, King Speech sends your voice recording and its text to third-party services, including artificial intelligence services:",
              kk: "Сөзіңізді бағалау үшін King Speech дауыс жазбасын және оның мәтінін үшінші тарап қызметтеріне, соның ішінде жасанды интеллект қызметтеріне жібереді:",
            })}
          </Text>

          <View style={[st.card, { backgroundColor: ink(0.05), borderColor: ink(0.1) }]}>
            {WHO.map((w) => (
              <View key={w.name} style={st.row}>
                <Ionicons name={w.icon} size={20} color={theme.text} style={{ marginTop: 1 }} />
                <Text style={[st.rowText, { color: theme.text }]}>
                  <Text style={st.bold}>{w.name}</Text>
                  {" — "}
                  {t(w.what)}
                </Text>
              </View>
            ))}
          </View>

          <View style={st.points}>
            {[
              { ru: "Отправляется только то, что вы записываете в уровнях, и только для оценки.", en: "Only what you record in levels is sent, and only to score it.", kk: "Тек деңгейлерде жазғаныңыз ғана және тек бағалау үшін жіберіледі." },
              { ru: "Наш сервер не хранит записи: после оценки они удаляются. Ваши записи остаются только на телефоне.", en: "Our server doesn't keep recordings: they are deleted after scoring. Your recordings stay only on your phone.", kk: "Біздің сервер жазбаларды сақтамайды: бағалаудан кейін олар жойылады. Жазбаларыңыз тек телефонда қалады." },
              { ru: "Без разрешения Оскар не сможет оценивать речь. Решение можно изменить в Настройках.", en: "Without permission Oscar can't score your speech. You can change this in Settings.", kk: "Рұқсатсыз Оскар сөзді бағалай алмайды. Шешімді Баптауларда өзгертуге болады." },
            ].map((p, i) => (
              <View key={i} style={st.row}>
                <View style={[st.dot, { backgroundColor: theme.text }]} />
                <Text style={[st.pointText, { color: ink(0.75) }]}>{t(p)}</Text>
              </View>
            ))}
          </View>

          <Pressable
            onPress={() => router.push("/privacy" as any)}
            hitSlop={8}
            style={st.link}
            accessibilityRole="link"
          >
            <Text style={[st.linkText, { color: theme.text }]}>{t({ ru: "Политика конфиденциальности", en: "Privacy Policy", kk: "Құпиялылық саясаты" })}</Text>
          </Pressable>
        </ScrollView>

        <Pressable
          onPress={() => answer(true)}
          style={({ pressed }) => [st.btn, { backgroundColor: theme.accent, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          accessibilityRole="button"
        >
          <Text style={[st.btnText, { color: theme.accentText }]}>{t({ ru: "Разрешить", en: "Allow", kk: "Рұқсат ету" })}</Text>
        </Pressable>
        <Pressable onPress={() => answer(false)} style={st.secondary} accessibilityRole="button">
          <Text style={[st.secondaryText, { color: theme.text }]}>{t({ ru: "Не разрешать", en: "Don't allow", kk: "Рұқсат бермеу" })}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 20 },
  scroll: { paddingHorizontal: 4, paddingBottom: 16 },
  badge: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", marginBottom: 18 },
  title: { fontFamily: "Geologica_800ExtraBold", fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  lead: { fontFamily: "Geologica_500Medium", fontSize: 16, lineHeight: 23, marginTop: 10 },
  card: { marginTop: 18, borderRadius: 22, borderWidth: 1.5, padding: 18, gap: 14 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  rowText: { flex: 1, fontFamily: "Geologica_500Medium", fontSize: 15, lineHeight: 21 },
  bold: { fontFamily: "Geologica_700Bold" },
  points: { marginTop: 18, gap: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 8, marginLeft: 7 },
  pointText: { flex: 1, fontFamily: "Geologica_500Medium", fontSize: 14, lineHeight: 20 },
  link: { marginTop: 18 },
  linkText: { fontFamily: "Geologica_700Bold", fontSize: 14, textDecorationLine: "underline" },
  btn: { height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  btnText: { fontFamily: "Geologica_700Bold", fontSize: 17 },
  secondary: { height: 48, alignItems: "center", justifyContent: "center", marginTop: 4 },
  secondaryText: { fontFamily: "Geologica_600SemiBold", fontSize: 16 },
});
