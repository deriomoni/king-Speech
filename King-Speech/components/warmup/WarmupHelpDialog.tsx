import React from "react";
import { View, Text, StyleSheet } from "react-native";
import StageGlassDialog, { dialogColors } from "@/components/showtime/StageGlassDialog";
import { useTheme } from "@/context/ThemeContext";
import { useLang, pickLang } from "@/context/LangContext";

/**
 * "Как выполнять?" pop-ups of the Разогрев level — the app's one dialog card
 * (StageGlassDialog), like every other confirm / info window.
 */

/** Breathing help — longer copy, left-aligned, one «Понятно». */
export function BreathingHelpDialog({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { theme, themeMode } = useTheme();
  const { lang } = useLang();
  const msg = dialogColors(themeMode === "dark").msg;
  return (
    <StageGlassDialog
      visible={visible}
      title={pickLang(lang, { ru: "Как выполнять?", en: "How to do it?", kk: "Қалай орындау керек?" })}
      buttons={[{ label: pickLang(lang, { ru: "Понятно", en: "Got it", kk: "Түсінікті" }), onPress: onClose, variant: "primary" }]}
      onRequestClose={onClose}
    >
      <View style={styles.body}>
        <Text style={[styles.p, { color: msg }]}>
          {pickLang(lang, {
            ru: "Дышите вместе с кругом: расширяется - вдох, сжимается - выдох. Текст на круге подскажет ритм.",
            en: "Breathe with the circle: it grows - inhale, it shrinks - exhale. The text on the circle keeps the rhythm.",
            kk: "Шеңбермен бірге тыныс алыңыз: үлкейсе - дем алыңыз, кішірейсе - дем шығарыңыз. Шеңбердегі мәтін ырғақты айтып тұрады.",
          })}
        </Text>
        <Text style={[styles.p, { color: msg }]}>
          {pickLang(lang, {
            ru: "Дыхательная разминка - базовое упражнение перед выступлением. Успокаивает дыхание, снимает напряжение и готовит связки к работе.",
            en: "Breathing warm-up is the basic exercise before a speech. It calms your breath, releases tension and gets your vocal cords ready.",
            kk: "Тыныс жаттығуы - сөз сөйлеу алдындағы негізгі жаттығу. Тынысты тыныштандырады, кернеуді басады және дауыс байламдарын жұмысқа дайындайды.",
          })}
        </Text>
        <Text style={[styles.sub, { color: theme.text }]}>{pickLang(lang, { ru: "Разминка рта", en: "Mouth warm-up", kk: "Ауыз жаттығуы" })}</Text>
        <Text style={[styles.p, { color: msg }]}>
          {pickLang(lang, {
            ru: "Простые упражнения для мышц языка, губ и голосовых связок. Подсказки по выполнению задания появятся на экране.",
            en: "Simple exercises for your tongue, lips and vocal cords. Hints on how to do each task will appear on screen.",
            kk: "Тіл, ерін және дауыс байламдарына арналған қарапайым жаттығулар. Тапсырманы орындау бойынша кеңестер экранда шығады.",
          })}
        </Text>
        <Text style={[styles.foot, { color: msg }]}>
          {pickLang(lang, {
            ru: "Уровень не требует микрофона. За выполнение задания начисляется 10 баллов. При желании уровень можно пройти повторно.",
            en: "This level doesn't need a microphone. You get 10 points for completing the task. You can replay the level any time.",
            kk: "Бұл деңгейге микрофон қажет емес. Тапсырманы орындағаныңыз үшін 10 ұпай беріледі. Қаласаңыз, деңгейді қайта өтуге болады.",
          })}
        </Text>
      </View>
    </StageGlassDialog>
  );
}

/** Mouth help — title, short message, one «Понятно». */
export function MouthHelpDialog({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { lang } = useLang();
  return (
    <StageGlassDialog
      visible={visible}
      title={pickLang(lang, { ru: "Как выполнять?", en: "How to do it?", kk: "Қалай орындау керек?" })}
      message={pickLang(lang, {
        ru: "Сначала появится название упражнения и короткое описание. Затем - задание и подсказка, как его выполнять. Повторяй движение вместе с таймером, спокойно и без напряжения.",
        en: "First you'll see the exercise name and a short description. Then the task and a hint on how to do it. Repeat the movement with the timer, calmly and without strain.",
        kk: "Алдымен жаттығудың атауы мен қысқаша сипаттамасы шығады. Содан кейін - тапсырма және оны қалай орындау керектігі туралы кеңес. Қимылды таймермен бірге, асықпай әрі күшенбей қайталаңыз.",
      })}
      buttons={[{ label: pickLang(lang, { ru: "Понятно", en: "Got it", kk: "Түсінікті" }), onPress: onClose, variant: "primary" }]}
      onRequestClose={onClose}
    />
  );
}

const styles = StyleSheet.create({
  body: { alignSelf: "stretch", gap: 8, paddingHorizontal: 6, paddingTop: 2 },
  p: { fontFamily: "Geologica_500Medium", fontSize: 14, lineHeight: 20 },
  sub: { fontFamily: "Geologica_700Bold", fontSize: 15, marginTop: 4 },
  foot: { fontFamily: "Geologica_400Regular", fontSize: 13, lineHeight: 18, marginTop: 4 },
});
