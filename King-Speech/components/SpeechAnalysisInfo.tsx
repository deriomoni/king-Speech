// The «Анализ речи» explanation, shared by the sign-up survey (its last step)
// and the Settings screen: how Oscar hears the player, what happens to the
// recording, what powers him. Colours come from the host screen.
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { pickLang, type Lang } from "@/context/LangContext";

type L = { ru: string; en: string; kk: string };

export const ANALYSIS_LEAD: L = {
  ru: "Оскар — встроенный ИИ-помощник King Speech. Он анализирует и оценивает вашу речь, чтобы обратная связь была точнее и полезнее.",
  en: "Oscar is King Speech's built-in AI helper. He analyses and scores your speech so your feedback is more accurate and useful.",
  kk: "Оскар — King Speech-тің кіріктірілген ЖИ-көмекшісі. Ол сөзіңізді талдап, бағалайды, сондықтан кері байланыс дәлірек әрі пайдалырақ болады.",
};

export const ANALYSIS_OFF_NOTE: L = {
  ru: "Без анализа оценки будут менее точными — без разбора слов и личных советов Оскара. Решение можно изменить в Настройках.",
  en: "Without analysis, scores are less accurate — no word-by-word review or Oscar's personal tips. You can change this in Settings.",
  kk: "Талдаусыз бағалар дәлдігі төмен болады — сөздерді талдаусыз және Оскардың жеке кеңестерінсіз. Шешімді Баптауларда өзгертуге болады.",
};

const HOW: L[] = [
  { ru: "На анализ уходит только то, что вы записываете в уровнях.", en: "Only what you record in levels is analysed.", kk: "Талдауға тек деңгейлерде жазғаныңыз ғана жіберіледі." },
  { ru: "После анализа запись удаляется с сервера. Записи, которые вы решите сохранить, хранятся только на вашем телефоне.", en: "After the analysis the recording is deleted from the server. Recordings you choose to keep are stored only on your phone.", kk: "Талдаудан кейін жазба серверден жойылады. Сақтауды шешкен жазбаларыңыз тек телефоныңызда сақталады." },
  { ru: "Записи не прослушивают люди и не используют для рекламы.", en: "Recordings aren't listened to by people and are never used for ads.", kk: "Жазбаларды адамдар тыңдамайды және жарнамаға пайдаланылмайды." },
];

const POWERED: L = {
  ru: "Чтобы понять, что вы сказали, речь переводится в текст с помощью OpenAI. Anthropic помогает разобрать сказанное и дать более точные и полезные советы. А слова на экране в некоторых заданиях распознаются встроенными средствами вашего устройства.",
  en: "To understand what you said, your speech is turned into text with OpenAI. Anthropic helps make sense of it and give more accurate, useful tips. The words on screen in some tasks are recognised by your device's built-in speech recognition.",
  kk: "Не айтқаныңызды түсіну үшін сөзіңіз OpenAI көмегімен мәтінге айналады. Anthropic айтылғанды талдап, дәлірек әрі пайдалы кеңестер беруге көмектеседі. Ал кейбір тапсырмаларда экрандағы сөздерді құрылғыңыздың кіріктірілген құралдары таниды.",
};

/** «Как это устроено» + «На чём работает Оскар». */
export default function SpeechAnalysisInfo({ lang, ink }: { lang: Lang; ink: (a: number) => string; strong?: string }) {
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
      <Text style={[st.section, { color: ink(0.5) }]}>{t({ ru: "НА ЧЁМ РАБОТАЕТ ОСКАР", en: "WHAT POWERS OSCAR", kk: "ОСКАР НЕМЕН ЖҰМЫС ІСТЕЙДІ" })}</Text>
      <Text style={[st.para, { color: ink(0.8) }]}>{t(POWERED)}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  section: { marginTop: 28, marginBottom: 12, fontFamily: "Geologica_600SemiBold", fontSize: 11, letterSpacing: 0.6 },
  list: { gap: 12 },
  item: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 9 },
  itemText: { flex: 1, fontFamily: "Geologica_500Medium", fontSize: 15, lineHeight: 22 },
  para: { fontFamily: "Geologica_500Medium", fontSize: 15, lineHeight: 22 },
});
