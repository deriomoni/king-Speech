// «Настройки → Политика конфиденциальности» — the policy lives inside the app,
// no external link. Keep it in step with what the app really collects:
// AuthContext (profile, Firestore, avatar in Storage), the speech server
// (audio → transcript → feedback), RevenueCat purchases, local reminders.
import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useTheme } from "@/context/ThemeContext";
import { useLang, pickLang, type Lang } from "@/context/LangContext";
import { rs } from "@/lib/responsive";

const UPDATED = { ru: "Обновлено 6 декабря 2026", en: "Updated December 6, 2026", kk: "Жаңартылған күні: 2026 жылғы 6 желтоқсан" };

type Section = { h: string; p: string[] };

const POLICY: Record<Lang, { intro: string; sections: Section[] }> = {
  ru: {
    intro:
      "King Speech — приложение для тренировки речи. Здесь коротко и честно рассказано, какие данные мы собираем, зачем и как ими можно управлять.",
    sections: [
      {
        h: "Какие данные мы собираем",
        p: [
          "Аккаунт: имя, email и способ входа (почта, Google или Apple).",
          "Профиль: возраст или дата рождения, обращение (мужской / женский / не указано) и ответы анкеты при регистрации. Они нужны, чтобы подобрать тексты, вопросы и мягкость оценок под тебя.",
          "Прогресс: пройденные уровни, оценки, монеты, серия занятий.",
          "Фото профиля — только если ты сам его загрузишь.",
        ],
      },
      {
        h: "Голос и камера",
        p: [
          "Чтобы оценить речь, запись голоса отправляется на наш сервер. Там она превращается в текст и анализируется ИИ, после чего отзыв возвращается в приложение. Мы не храним записи после обработки и не используем их для рекламы.",
          "Записи, которые ты сохраняешь сам (дневник, библиотека чтения, выступления), хранятся только на твоём телефоне.",
          "Камера используется в упражнениях «Роли», чтобы подсказать, как встать в кадр. Видео остаётся на телефоне и никуда не отправляется.",
        ],
      },
      {
        h: "Покупки",
        p: [
          "Подписки и монеты оплачиваются через App Store или Google Play. Данные карты мы не видим и не храним — мы получаем только подтверждение покупки через сервис RevenueCat.",
        ],
      },
      {
        h: "Уведомления",
        p: [
          "Напоминания о занятиях и ежедневной награде создаются прямо на телефоне. Их можно выключить или выбрать время в Настройках.",
        ],
      },
      {
        h: "Кто обрабатывает данные",
        p: [
          "Google Firebase — вход и хранение профиля и прогресса.",
          "OpenAI — распознавание речи в текст.",
          "Anthropic — анализ речи и советы.",
          "RevenueCat — проверка покупок.",
          "Мы не продаём данные и не передаём их рекламодателям.",
        ],
      },
      {
        h: "Дети",
        p: [
          "Для игроков младше 14 лет приложение показывает отдельные детские тексты и задания. Мы собираем только то, что нужно для работы приложения. Если ты родитель и хочешь удалить данные ребёнка — удали аккаунт в Настройках.",
        ],
      },
      {
        h: "Твои права",
        p: [
          "Имя, возраст и обращение можно изменить в Настройках.",
          "Аккаунт и все связанные данные можно удалить: Настройки → Аккаунт → Удалить аккаунт. Удаление необратимо.",
        ],
      },
      {
        h: "Изменения",
        p: ["Если политика изменится, обновлённая версия появится здесь, в приложении."],
      },
    ],
  },
  en: {
    intro:
      "King Speech is an app for practising speech. This page explains, briefly and honestly, what data we collect, why, and how you can control it.",
    sections: [
      {
        h: "What we collect",
        p: [
          "Account: name, email and how you sign in (email, Google or Apple).",
          "Profile: age or date of birth, form of address (male / female / not specified) and your sign-up survey answers. We use them to pick texts, questions and how gently to grade.",
          "Progress: finished levels, scores, coins and your practice streak.",
          "Profile photo — only if you upload one.",
        ],
      },
      {
        h: "Voice and camera",
        p: [
          "To grade your speech, the voice recording is sent to our server, turned into text and analysed by AI; the feedback comes back to the app. We don't keep recordings after processing and never use them for advertising.",
          "Recordings you choose to save (diary, reading library, performances) stay on your phone only.",
          "The camera is used in the «Roles» exercises to help you stay in frame. The video stays on your phone and is never uploaded.",
        ],
      },
      {
        h: "Purchases",
        p: [
          "Subscriptions and coins are paid through the App Store or Google Play. We never see or store your card details — we only receive a purchase confirmation via RevenueCat.",
        ],
      },
      {
        h: "Notifications",
        p: ["Practice and daily-reward reminders are created on your phone. You can turn them off or pick the time in Settings."],
      },
      {
        h: "Who processes data",
        p: [
          "Google Firebase — sign-in and storing your profile and progress.",
          "OpenAI — speech-to-text.",
          "Anthropic — speech analysis and tips.",
          "RevenueCat — purchase validation.",
          "We don't sell your data or share it with advertisers.",
        ],
      },
      {
        h: "Children",
        p: [
          "Players under 14 get separate kids' texts and tasks. We only collect what the app needs to work. If you are a parent and want your child's data removed, delete the account in Settings.",
        ],
      },
      {
        h: "Your rights",
        p: [
          "You can change your name, age and form of address in Settings.",
          "You can delete your account and all related data: Settings → Account → Delete account. This can't be undone.",
        ],
      },
      {
        h: "Changes",
        p: ["If this policy changes, the updated version will appear here in the app."],
      },
    ],
  },
  kk: {
    intro:
      "King Speech — сөйлеуді жаттықтыруға арналған қосымша. Мұнда қандай деректер жинайтынымыз, не үшін екені және оларды қалай басқаруға болатыны қысқа әрі ашық айтылған.",
    sections: [
      {
        h: "Қандай деректер жинаймыз",
        p: [
          "Аккаунт: аты, email және кіру тәсілі (пошта, Google немесе Apple).",
          "Профиль: жасы немесе туған күні, қаратпа (ер / әйел / көрсетілмеген) және тіркелу кезіндегі сауалнама жауаптары. Олар мәтіндерді, сұрақтарды және бағалаудың жұмсақтығын саған лайықтап таңдау үшін қажет.",
          "Прогресс: өтілген деңгейлер, бағалар, тиындар, сабақ сериясы.",
          "Профиль фотосы — тек өзің жүктесең ғана.",
        ],
      },
      {
        h: "Дауыс және камера",
        p: [
          "Сөйлеуді бағалау үшін дауыс жазбасы біздің серверге жіберіледі: ол мәтінге айналып, ЖИ арқылы талданады, содан кейін пікір қосымшаға қайтады. Өңдеуден кейін жазбаларды сақтамаймыз және жарнамаға пайдаланбаймыз.",
          "Өзің сақтаған жазбалар (күнделік, оқу кітапханасы, сөз сөйлеулер) тек телефоныңда сақталады.",
          "Камера «Рөлдер» жаттығуларында кадрға қалай тұру керегін көрсету үшін қолданылады. Бейне телефонда қалады және ешқайда жіберілмейді.",
        ],
      },
      {
        h: "Сатып алулар",
        p: [
          "Жазылымдар мен тиындар App Store немесе Google Play арқылы төленеді. Карта деректерін көрмейміз және сақтамаймыз — RevenueCat қызметі арқылы тек сатып алу растамасын аламыз.",
        ],
      },
      {
        h: "Хабарландырулар",
        p: ["Сабақ пен күнделікті сыйлық туралы еске салғыштар тікелей телефонда жасалады. Оларды Баптауларда өшіруге немесе уақытын таңдауға болады."],
      },
      {
        h: "Деректерді кім өңдейді",
        p: [
          "Google Firebase — кіру, профиль мен прогресті сақтау.",
          "OpenAI — сөйлеуді мәтінге айналдыру.",
          "Anthropic — сөйлеуді талдау және кеңестер.",
          "RevenueCat — сатып алуларды тексеру.",
          "Деректерді сатпаймыз және жарнама берушілерге бермейміз.",
        ],
      },
      {
        h: "Балалар",
        p: [
          "14 жасқа толмаған ойыншыларға жеке балалар мәтіндері мен тапсырмалары көрсетіледі. Тек қосымшаның жұмысына қажетті деректерді жинаймыз. Ата-ана болсаңыз және баланың деректерін жойғыңыз келсе, Баптауларда аккаунтты жойыңыз.",
        ],
      },
      {
        h: "Сенің құқықтарың",
        p: [
          "Атыңды, жасыңды және қаратпаны Баптауларда өзгертуге болады.",
          "Аккаунтты және оған байланысты барлық деректерді жоюға болады: Баптаулар → Аккаунт → Аккаунтты жою. Бұл әрекетті қайтару мүмкін емес.",
        ],
      },
      {
        h: "Өзгерістер",
        p: ["Саясат өзгерсе, жаңартылған нұсқасы осында, қосымшада пайда болады."],
      },
    ],
  },
};

export default function PrivacyScreen() {
  const { theme } = useTheme();
  const { lang } = useLang();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 54 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const doc = POLICY[lang] ?? POLICY.ru;

  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/settings" as any);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { marginTop: topPad }]}>
        <Pressable onPress={back} hitSlop={12} style={styles.backBtn} accessibilityLabel={pickLang(lang, { ru: "Назад", en: "Back", kk: "Артқа" })}>
          <Ionicons name="chevron-back" size={rs(24)} color={theme.text} />
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: rs(24), paddingBottom: bottomPad + rs(40) }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.Text entering={FadeInDown.duration(400)} style={[styles.title, { color: theme.text }]}>
          {pickLang(lang, { ru: "Политика конфиденциальности", en: "Privacy policy", kk: "Құпиялылық саясаты" })}
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(60).duration(400)} style={[styles.updated, { color: theme.textMuted }]}>
          {pickLang(lang, UPDATED)}
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(100).duration(400)} style={[styles.intro, { color: theme.text }]}>
          {doc.intro}
        </Animated.Text>
        {doc.sections.map((s, i) => (
          <Animated.View key={s.h} entering={FadeInDown.delay(140 + i * 40).duration(400)} style={styles.section}>
            <Text style={[styles.h, { color: theme.text }]}>{s.h}</Text>
            {s.p.map((line) => (
              <Text key={line} style={[styles.p, { color: theme.textMuted }]}>
                {line}
              </Text>
            ))}
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { height: 44, justifyContent: "center" },
  backBtn: { position: "absolute", left: 14, top: 6, width: 32, height: 32, justifyContent: "center" },
  title: { fontSize: rs(30), lineHeight: rs(36), fontFamily: "Geologica_800ExtraBold", marginTop: rs(8), maxWidth: 520 },
  updated: { fontSize: rs(13), fontFamily: "Geologica_400Regular", marginTop: rs(8) },
  intro: { fontSize: rs(16), lineHeight: rs(24), fontFamily: "Geologica_500Medium", marginTop: rs(24), maxWidth: 560 },
  section: { marginTop: rs(32), maxWidth: 560 },
  h: { fontSize: rs(17), fontFamily: "Geologica_700Bold", marginBottom: rs(8) },
  p: { fontSize: rs(15), lineHeight: rs(22), fontFamily: "Geologica_400Regular", marginTop: rs(6) },
});
