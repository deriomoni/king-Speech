// «Анализ речи» — opened from the card after sign-in («Узнать подробнее») and
// from Settings. A calm explanation of how Oscar hears the player, who helps
// him and what happens to the recording. Undecided: «Принять» / «Не принимать»
// at the bottom; afterwards a switch (and what turning it off costs).
import React, { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Animated, { FadeIn, FadeInDown, FadeOut } from "react-native-reanimated";
import { GoldSwitch } from "@/components/settings/SettingsParts";
import { getAiConsent, onAiConsent, setAiConsent } from "@/lib/aiConsent";
import { useTheme } from "@/context/ThemeContext";
import { useLang, pickLang } from "@/context/LangContext";

type L = { ru: string; en: string; kk: string };

const HOW: L[] = [
  { ru: "На анализ уходит только то, что вы записываете в уровнях.", en: "Only what you record in levels is analysed.", kk: "Талдауға тек деңгейлерде жазғаныңыз ғана жіберіледі." },
  { ru: "После анализа запись удаляется с сервера — ваши записи хранятся только на телефоне.", en: "After the analysis the recording is deleted from the server — your recordings stay only on your phone.", kk: "Талдаудан кейін жазба серверден жойылады — жазбаларыңыз тек телефонда сақталады." },
  { ru: "Записи не прослушивают люди и не используют для рекламы.", en: "Recordings aren't listened to by people and are never used for ads.", kk: "Жазбаларды адамдар тыңдамайды және жарнамаға пайдаланылмайды." },
];

const HELPERS: { name: string; what: L }[] = [
  { name: "OpenAI", what: { ru: "переводит речь в текст", en: "turns speech into text", kk: "сөзді мәтінге айналдырады" } },
  { name: "Anthropic", what: { ru: "разбирает текст и готовит советы Оскара", en: "reviews the text and prepares Oscar's tips", kk: "мәтінді талдап, Оскардың кеңестерін дайындайды" } },
  { name: "Apple", what: { ru: "узнаёт слова на экране в словарном запасе и чтении", en: "recognises the words on screen in Vocabulary and Reading", kk: "Сөздік қор мен оқуда экрандағы сөздерді таниды" } },
];

export default function SpeechAnalysisScreen() {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const { lang } = useLang();
  const insets = useSafeAreaInsets();
  const t = (v: L) => pickLang(lang, v);
  const ink = (a: number) => (isDark ? `rgba(240,238,233,${a})` : `rgba(38,38,40,${a})`);
  const topPad = Platform.OS === "web" ? 54 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [choice, setChoice] = useState(getAiConsent());
  useEffect(() => onAiConsent(setChoice), []);
  const on = choice === true;
  const undecided = choice === null;

  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/settings" as any);
  };

  return (
    <View style={[st.root, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={{ paddingTop: topPad, paddingBottom: bottomPad + 24 }} showsVerticalScrollIndicator={false}>
        <View style={st.header}>
          <Pressable onPress={back} hitSlop={12} style={st.backBtn} accessibilityLabel={t({ ru: "Назад", en: "Back", kk: "Артқа" })}>
            <Ionicons name="chevron-back" size={24} color={theme.text} />
          </Pressable>
          <Text style={[st.headerTitle, { color: theme.text }]}>{t({ ru: "Анализ речи", en: "Speech analysis", kk: "Сөзді талдау" })}</Text>
        </View>

        <Animated.Text entering={FadeInDown.duration(380)} style={[st.lead, { color: ink(0.8) }]}>
          {t({
            ru: "Оскар слушает, как вы говорите, и подсказывает, что можно улучшить. Для этого запись ответа ненадолго отправляется на анализ — так же, как это делают голосовые помощники в телефоне.",
            en: "Oscar listens to how you speak and suggests what to improve. To do that, your answer is briefly sent for analysis — the same way voice assistants on your phone work.",
            kk: "Оскар сіздің қалай сөйлейтініңізді тыңдап, нені жақсартуға болатынын айтады. Ол үшін жауап жазбасы талдауға қысқа уақытқа жіберіледі — телефондағы дауыстық көмекшілер сияқты.",
          })}
        </Animated.Text>

        {undecided ? null : (
        <Animated.View entering={FadeInDown.delay(80).duration(380)} style={[st.card, { backgroundColor: ink(0.05), borderColor: ink(0.1) }]}>
          <View style={st.switchRow}>
            <Text style={[st.switchLabel, { color: theme.text }]}>{t({ ru: "Анализ речи", en: "Speech analysis", kk: "Сөзді талдау" })}</Text>
            <GoldSwitch value={on} onValueChange={(v) => setAiConsent(v)} theme={theme} themeMode={themeMode} />
          </View>
          {on ? (
            <Animated.Text key="on" entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)} style={[st.state, { color: ink(0.6) }]}>
              {t({ ru: "Включён: Оскар разбирает каждое слово и даёт точные оценки и советы.", en: "On: Oscar goes through every word and gives accurate scores and tips.", kk: "Қосулы: Оскар әр сөзді талдап, нақты баға мен кеңес береді." })}
            </Animated.Text>
          ) : (
            <Animated.Text key="off" entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)} style={[st.state, { color: ink(0.6) }]}>
              {t({ ru: "Выключен: записи никуда не отправляются, но оценки будут менее точными — без разбора слов и личных советов Оскара.", en: "Off: nothing is sent, but scores will be less accurate — without a word-by-word review or Oscar's personal tips.", kk: "Өшірулі: жазбалар ешқайда жіберілмейді, бірақ бағалар дәлдігі төмен болады — сөздерді талдаусыз және Оскардың жеке кеңестерінсіз." })}
            </Animated.Text>
          )}
        </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(140).duration(380)}>
          <Text style={[st.section, { color: ink(0.5) }]}>{t({ ru: "КАК ЭТО УСТРОЕНО", en: "HOW IT WORKS", kk: "ҚАЛАЙ ЖҰМЫС ІСТЕЙДІ" })}</Text>
          <View style={st.list}>
            {HOW.map((h, i) => (
              <View key={i} style={st.item}>
                <View style={[st.dot, { backgroundColor: ink(0.45) }]} />
                <Text style={[st.itemText, { color: ink(0.8) }]}>{t(h)}</Text>
              </View>
            ))}
          </View>

          <Text style={[st.section, { color: ink(0.5) }]}>{t({ ru: "КТО ПОМОГАЕТ ОСКАРУ", en: "WHO HELPS OSCAR", kk: "ОСКАРҒА КІМ КӨМЕКТЕСЕДІ" })}</Text>
          <View style={st.list}>
            {HELPERS.map((h) => (
              <View key={h.name} style={st.item}>
                <View style={[st.dot, { backgroundColor: ink(0.45) }]} />
                <Text style={[st.itemText, { color: ink(0.8) }]}>
                  <Text style={[st.bold, { color: theme.text }]}>{h.name}</Text>
                  {" — "}
                  {t(h.what)}
                </Text>
              </View>
            ))}
          </View>

          <Pressable onPress={() => router.push("/privacy" as any)} hitSlop={8} style={st.link} accessibilityRole="link">
            <Text style={[st.linkText, { color: ink(0.7) }]}>{t({ ru: "Подробнее — в Политике конфиденциальности", en: "More in the Privacy Policy", kk: "Толығырақ — Құпиялылық саясатында" })}</Text>
          </Pressable>
        </Animated.View>
        {undecided ? (
          <Text style={[st.note, { color: ink(0.55) }]}>
            {t({ ru: "Без анализа оценки будут менее точными — без разбора слов и личных советов Оскара. Решение можно изменить в Настройках.", en: "Without analysis, scores are less accurate — no word-by-word review or Oscar's personal tips. You can change this in Settings.", kk: "Талдаусыз бағалар дәлдігі төмен болады — сөздерді талдаусыз және Оскардың жеке кеңестерінсіз. Шешімді Баптауларда өзгертуге болады." })}
          </Text>
        ) : null}
      </ScrollView>

      {undecided ? (
        <View style={[st.footer, { paddingBottom: bottomPad + 12 }]}>
          <Pressable
            onPress={() => {
              setAiConsent(true);
              back();
            }}
            style={({ pressed }) => [st.accept, { backgroundColor: theme.text, opacity: pressed ? 0.85 : 1 }]}
            accessibilityRole="button"
          >
            <Text style={[st.acceptText, { color: theme.bg }]}>{t({ ru: "Принять", en: "Accept", kk: "Қабылдау" })}</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setAiConsent(false);
              back();
            }}
            style={st.decline}
            accessibilityRole="button"
          >
            <Text style={[st.declineText, { color: ink(0.7) }]}>{t({ ru: "Не принимать", en: "Don't accept", kk: "Қабылдамау" })}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1 },
  header: { height: 44, justifyContent: "center", alignItems: "center" },
  backBtn: { position: "absolute", left: 14, top: 6, width: 32, height: 32, justifyContent: "center" },
  headerTitle: { fontSize: 17, fontFamily: "Geologica_700Bold" },
  lead: { marginHorizontal: 24, marginTop: 18, fontFamily: "Geologica_500Medium", fontSize: 16, lineHeight: 24 },
  card: { marginHorizontal: 20, marginTop: 22, borderRadius: 22, borderWidth: 1.5, paddingHorizontal: 18, paddingVertical: 16, gap: 10 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  switchLabel: { fontFamily: "Geologica_700Bold", fontSize: 16 },
  state: { fontFamily: "Geologica_500Medium", fontSize: 14, lineHeight: 20 },
  section: { marginTop: 30, marginLeft: 24, marginBottom: 12, fontFamily: "Geologica_600SemiBold", fontSize: 11, letterSpacing: 0.6 },
  list: { marginHorizontal: 24, gap: 12 },
  item: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 9 },
  itemText: { flex: 1, fontFamily: "Geologica_500Medium", fontSize: 15, lineHeight: 22 },
  bold: { fontFamily: "Geologica_700Bold" },
  link: { marginHorizontal: 24, marginTop: 26 },
  note: { marginHorizontal: 24, marginTop: 18, fontFamily: "Geologica_500Medium", fontSize: 13, lineHeight: 19 },
  footer: { paddingHorizontal: 20, paddingTop: 10 },
  accept: { height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  acceptText: { fontFamily: "Geologica_700Bold", fontSize: 16 },
  decline: { height: 46, alignItems: "center", justifyContent: "center", marginTop: 4 },
  declineText: { fontFamily: "Geologica_600SemiBold", fontSize: 15 },
  linkText: { fontFamily: "Geologica_600SemiBold", fontSize: 14, textDecorationLine: "underline" },
});
