// The «Анализ речи» explanation, shared by the sign-up survey (its last step)
// and the Settings screen: how Oscar hears the player, what happens to the
// recording, who helps him. Colours come from the host screen.
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { pickLang, type Lang } from "@/context/LangContext";

type L = { ru: string; en: string; kk: string };

export const ANALYSIS_LEAD: L = {
  ru: "Оскар слушает, как вы говорите, и подсказывает, что можно улучшить. Для этого запись ответа ненадолго отправляется на анализ — так же, как это делают голосовые помощники в телефоне.",
  en: "Oscar listens to how you speak and suggests what to improve. To do that, your answer is briefly sent for analysis — the same way voice assistants on your phone work.",
  kk: "Оскар сіздің қалай сөйлейтініңізді тыңдап, нені жақсартуға болатынын айтады. Ол үшін жауап жазбасы талдауға қысқа уақытқа жіберіледі — телефондағы дауыстық көмекшілер сияқты.",
};

export const ANALYSIS_OFF_NOTE: L = {
  ru: "Без анализа оценки будут менее точными — без разбора слов и личных советов Оскара. Решение можно изменить в Настройках.",
  en: "Without analysis, scores are less accurate — no word-by-word review or Oscar's personal tips. You can change this in Settings.",
  kk: "Талдаусыз бағалар дәлдігі төмен болады — сөздерді талдаусыз және Оскардың жеке кеңестерінсіз. Шешімді Баптауларда өзгертуге болады.",
};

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

/** «Как это устроено» + «Кто помогает Оскару». */
export default function SpeechAnalysisInfo({ lang, ink, strong }: { lang: Lang; ink: (a: number) => string; strong: string }) {
  const t = (v: L) => pickLang(lang, v);
  const item = (key: string, body: React.ReactNode) => (
    <View key={key} style={st.item}>
      <View style={[st.dot, { backgroundColor: ink(0.45) }]} />
      <Text style={[st.itemText, { color: ink(0.8) }]}>{body}</Text>
    </View>
  );
  return (
    <View>
      <Text style={[st.section, { color: ink(0.5) }]}>{t({ ru: "КАК ЭТО УСТРОЕНО", en: "HOW IT WORKS", kk: "ҚАЛАЙ ЖҰМЫС ІСТЕЙДІ" })}</Text>
      <View style={st.list}>{HOW.map((h, i) => item(String(i), t(h)))}</View>
      <Text style={[st.section, { color: ink(0.5) }]}>{t({ ru: "КТО ПОМОГАЕТ ОСКАРУ", en: "WHO HELPS OSCAR", kk: "ОСКАРҒА КІМ КӨМЕКТЕСЕДІ" })}</Text>
      <View style={st.list}>
        {HELPERS.map((h) =>
          item(
            h.name,
            <>
              <Text style={[st.bold, { color: strong }]}>{h.name}</Text>
              {" — "}
              {t(h.what)}
            </>,
          ),
        )}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  section: { marginTop: 28, marginBottom: 12, fontFamily: "Geologica_600SemiBold", fontSize: 11, letterSpacing: 0.6 },
  list: { gap: 12 },
  item: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 9 },
  itemText: { flex: 1, fontFamily: "Geologica_500Medium", fontSize: 15, lineHeight: 22 },
  bold: { fontFamily: "Geologica_700Bold" },
});
