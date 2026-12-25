// «Настройки · Возраст» — the player can correct the age they gave at sign-up
// (or enter a birthday so it keeps itself up to date). Age picks the content
// set: kids' speeches, questions and Royal manners, and a gentler grading.
import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform, TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { rs } from "@/lib/responsive";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { useLang, pickLang } from "@/context/LangContext";
import { AGE_IDS, ageIdForYears, yearsFromBirthday } from "@/lib/audience";
import { AGE_LABEL } from "@/lib/ageLabels";

const digits = (s: string, n: number) => s.replace(/\D/g, "").slice(0, n);

export default function AgeScreen() {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const { lang } = useLang();
  const insets = useSafeAreaInsets();
  const { user, setAge } = useAuth();

  const b0 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(user?.birthday ?? "");
  const [day, setDay] = useState(b0 ? b0[3] : "");
  const [month, setMonth] = useState(b0 ? b0[2] : "");
  const [year, setYear] = useState(b0 ? b0[1] : "");
  const [picked, setPicked] = useState<string | null>(user?.age ?? null);
  const [saving, setSaving] = useState(false);

  const topPad = Platform.OS === "web" ? 54 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const ink = (a: number) => (isDark ? `rgba(240,238,233,${a})` : `rgba(38,38,40,${a})`);
  const stroke = isDark ? "rgba(240,238,233,0.06)" : "rgba(38,38,40,0.08)";

  const anyDate = day !== "" || month !== "" || year !== "";
  const iso = day && month && year.length === 4 ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}` : null;
  const years = useMemo(() => yearsFromBirthday(iso), [iso]);
  const dateBad = anyDate && years == null && (year.length === 4 || (!!day && !!month && !!year));
  // A valid birthday decides the range; otherwise the chip the player tapped.
  const effective = years != null ? ageIdForYears(years) : picked;
  const canSave = !!effective && !saving && !(anyDate && years == null);

  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/settings" as any);
  };

  const save = async () => {
    if (!canSave || !effective) return;
    setSaving(true);
    try {
      await setAge(effective, years != null ? iso : null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      back();
    } finally {
      setSaving(false);
    }
  };

  const field = (value: string, onChange: (v: string) => void, placeholder: string, max: number, flex: number) => (
    <TextInput
      value={value}
      onChangeText={(v) => onChange(digits(v, max))}
      placeholder={placeholder}
      placeholderTextColor={ink(0.3)}
      keyboardType="number-pad"
      maxLength={max}
      style={[styles.input, { flex, color: theme.text, backgroundColor: theme.card, borderColor: dateBad ? "#FF6B5E" : stroke }]}
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={{ paddingTop: topPad, paddingBottom: bottomPad + rs(120) }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Pressable onPress={back} hitSlop={12} style={styles.backBtn} accessibilityLabel={pickLang(lang, { ru: "Назад", en: "Back", kk: "Артқа" })}>
            <Ionicons name="chevron-back" size={rs(24)} color={theme.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{pickLang(lang, { ru: "Возраст", en: "Age", kk: "Жас" })}</Text>
        </View>

        <Animated.View entering={FadeInDown.duration(380)}>
          <Text style={[styles.lead, { color: ink(0.6) }]}>
            {pickLang(lang, {
              ru: "По возрасту мы подбираем темы выступлений, вопросы интервью и ситуации в «Королевских манерах». Если что-то кажется не про тебя — поправь здесь.",
              en: "Your age decides the speech topics, interview questions and Royal manners situations. If something doesn't feel like you, change it here.",
              kk: "Жасыңызға қарай сөз тақырыптарын, сұхбат сұрақтарын және «Корольдік әдептегі» жағдаяттарды таңдаймыз. Бірдеңе сізге сай келмесе, осында өзгертіңіз.",
            })}
          </Text>

          <Text style={[styles.sectionLabel, { color: ink(0.5) }]}>
            {pickLang(lang, { ru: "ДЕНЬ РОЖДЕНИЯ", en: "BIRTHDAY", kk: "ТУҒАН КҮН" })}
          </Text>
          <View style={styles.dateRow}>
            {field(day, setDay, pickLang(lang, { ru: "ДД", en: "DD", kk: "КК" }), 2, 1)}
            {field(month, setMonth, pickLang(lang, { ru: "ММ", en: "MM", kk: "АА" }), 2, 1)}
            {field(year, setYear, pickLang(lang, { ru: "ГГГГ", en: "YYYY", kk: "ЖЖЖЖ" }), 4, 1.6)}
          </View>
          <Text style={[styles.hint, { color: dateBad ? "#FF6B5E" : ink(0.45) }]}>
            {dateBad
              ? pickLang(lang, { ru: "Проверь дату", en: "Check the date", kk: "Күнді тексеріңіз" })
              : pickLang(lang, {
                  ru: "Необязательно. С датой возраст будет обновляться сам.",
                  en: "Optional. With a date, your age updates by itself.",
                  kk: "Міндетті емес. Күнін көрсетсеңіз, жасыңыз өзі жаңарып отырады.",
                })}
          </Text>

          <Text style={[styles.sectionLabel, { color: ink(0.5) }]}>
            {years != null
              ? pickLang(lang, { ru: "ТВОЙ ВОЗРАСТ", en: "YOUR AGE", kk: "СІЗДІҢ ЖАСЫҢЫЗ" })
              : pickLang(lang, { ru: "ИЛИ ВЫБЕРИ ВОЗРАСТ", en: "OR PICK YOUR AGE", kk: "НЕМЕСЕ ЖАСЫҢЫЗДЫ ТАҢДАҢЫЗ" })}
          </Text>
          <View style={styles.grid}>
            {AGE_IDS.map((id) => {
              const on = effective === id;
              const locked = years != null; // the birthday decides
              return (
                <Pressable
                  key={id}
                  disabled={locked}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setPicked(id);
                  }}
                  style={({ pressed }) => [
                    styles.chip,
                    { backgroundColor: on ? theme.text : theme.card, opacity: locked && !on ? 0.45 : 1 },
                    pressed && !on && { backgroundColor: theme.rowPressed },
                  ]}
                >
                  <Text style={[styles.chipText, { color: on ? theme.bg : theme.text }]}>{pickLang(lang, AGE_LABEL[id])}</Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: bottomPad + rs(16), backgroundColor: theme.bg }]}>
        <Pressable
          onPress={save}
          disabled={!canSave}
          style={({ pressed }) => [
            styles.cta,
            { backgroundColor: theme.cta, opacity: canSave ? (pressed ? 0.85 : 1) : 0.4 },
          ]}
        >
          <Text style={[styles.ctaText, { color: theme.ctaText }]}>{pickLang(lang, { ru: "Сохранить", en: "Save", kk: "Сақтау" })}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { height: 44, justifyContent: "center", alignItems: "center" },
  backBtn: { position: "absolute", left: 14, top: 6, width: 32, height: 32, justifyContent: "center" },
  headerTitle: { fontSize: 17, fontFamily: "Geologica_700Bold" },
  lead: { marginTop: 18, marginHorizontal: 24, fontSize: 14, lineHeight: 20, fontFamily: "Geologica_400Regular" },
  sectionLabel: { marginTop: 30, marginLeft: 24, marginBottom: 10, fontSize: 11, fontFamily: "Geologica_600SemiBold", letterSpacing: 0.55 },
  dateRow: { flexDirection: "row", gap: 10, marginHorizontal: 20 },
  input: {
    height: 54,
    borderRadius: 18,
    borderWidth: 2,
    textAlign: "center",
    fontSize: 18,
    fontFamily: "Geologica_600SemiBold",
  },
  hint: { marginTop: 8, marginHorizontal: 24, fontSize: 12, lineHeight: 16, fontFamily: "Geologica_400Regular" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginHorizontal: 20 },
  chip: { width: "22.6%", flexGrow: 1, height: 50, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  chipText: { fontSize: 15, fontFamily: "Geologica_600SemiBold" },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: 12, paddingHorizontal: 20 },
  cta: { height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  ctaText: { fontSize: 16, fontFamily: "Geologica_700Bold" },
});
