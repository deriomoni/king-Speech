// «Настройки → Уведомления»: reminders on/off and the time of day they come.
// The reminders themselves are local (lib/notifications); turning them on asks
// for the system permission, and if the player said no before, only the
// iOS/Android settings can change that.
import React, { useRef, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform, TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useTheme } from "@/context/ThemeContext";
import { useLang, pickLang } from "@/context/LangContext";
import { useSettings } from "@/context/SettingsContext";
import { Card, GoldSwitch, ListRow, SectionLabel } from "@/components/settings/SettingsParts";
import {
  NOTIFY_NAMES,
  NOTIFY_TIMES,
  clockLabel,
  parseClock,
  notificationPermission,
  openSystemNotificationSettings,
  requestNotificationPermission,
} from "@/lib/notifications";
import { rs } from "@/lib/responsive";

export default function NotificationsScreen() {
  const { theme, themeMode } = useTheme();
  const { lang } = useLang();
  const insets = useSafeAreaInsets();
  const { settings, setSetting } = useSettings();
  const topPad = Platform.OS === "web" ? 54 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/settings" as any);
  };

  // «Своё время»: two fields, saved as soon as the time is real
  const [hh, setHh] = useState(settings.notifyCustom.split(":")[0] ?? "");
  const [mm, setMm] = useState(settings.notifyCustom.split(":")[1] ?? "");
  const mmRef = useRef<any>(null);
  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 2);
  const commit = (h: string, m: string) => {
    const v = `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
    if (h !== "" && m !== "" && parseClock(v)) {
      setSetting("notifyCustom", v);
      setSetting("notifyTime", "custom");
    }
  };
  const bad = (hh !== "" && +hh > 23) || (mm.length === 2 && +mm > 59);
  const custom = settings.notifyTime === "custom";
  const check = (on: boolean) =>
    on ? <Ionicons name="checkmark" size={rs(20)} color={theme.text} style={{ marginLeft: rs(10) }} /> : <View style={{ width: rs(30) }} />;

  const toggle = async (on: boolean) => {
    if (!on) return setSetting("notifications", false);
    const perm = await notificationPermission();
    if (perm === "denied") {
      openSystemNotificationSettings();
      return;
    }
    if (perm === "undetermined" && !(await requestNotificationPermission())) return;
    setSetting("notifications", true);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={{ paddingTop: topPad, paddingBottom: bottomPad + rs(40) }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable onPress={back} hitSlop={12} style={styles.backBtn} accessibilityLabel={pickLang(lang, { ru: "Назад", en: "Back", kk: "Артқа" })}>
            <Ionicons name="chevron-back" size={rs(24)} color={theme.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{pickLang(lang, { ru: "Уведомления", en: "Notifications", kk: "Хабарландырулар" })}</Text>
        </View>

        <Animated.View entering={FadeInDown.duration(380)} style={styles.body}>
          <Text style={[styles.lead, { color: theme.textMuted }]}>
            {pickLang(lang, {
              ru: "Оскар напомнит о занятии и ежедневной награде раз в день, в выбранное время.",
              en: "Oscar will remind you about practice and the daily reward once a day, at the time you choose.",
              kk: "Оскар күніне бір рет, таңдаған уақытта сабақ пен күнделікті сыйлық туралы еске салады.",
            })}
          </Text>

          <Card theme={theme} themeMode={themeMode}>
            <ListRow
              theme={theme}
              icon={<Ionicons name="notifications-outline" size={rs(20)} color={theme.text} />}
              label={pickLang(lang, { ru: "Напоминания", en: "Reminders", kk: "Еске салғыштар" })}
              right={<GoldSwitch value={settings.notifications} onValueChange={toggle} theme={theme} themeMode={themeMode} />}
            />
          </Card>

          {settings.notifications ? (
            <Animated.View entering={FadeInDown.duration(300)} style={{ marginTop: rs(28) }}>
              <SectionLabel theme={theme}>{pickLang(lang, { ru: "Время", en: "Time", kk: "Уақыты" })}</SectionLabel>
              <Card theme={theme} themeMode={themeMode}>
                {NOTIFY_TIMES.map((t, i) => (
                  <ListRow
                    key={t}
                    theme={theme}
                    icon={<Ionicons name={t === "morning" ? "sunny-outline" : t === "day" ? "partly-sunny-outline" : "moon-outline"} size={rs(20)} color={theme.text} />}
                    label={pickLang(lang, NOTIFY_NAMES[t])}
                    value={clockLabel(t)}
                    divider
                    onPress={() => setSetting("notifyTime", t)}
                    right={check(settings.notifyTime === t)}
                  />
                ))}
                <ListRow
                  theme={theme}
                  icon={<Ionicons name="create-outline" size={rs(20)} color={theme.text} />}
                  label={pickLang(lang, NOTIFY_NAMES.custom)}
                  value={custom ? clockLabel("custom", settings.notifyCustom) : undefined}
                  onPress={() => setSetting("notifyTime", "custom")}
                  right={check(custom)}
                />
                {custom ? (
                  <Animated.View entering={FadeInDown.duration(260)} style={styles.customBox}>
                    <View style={styles.clockRow}>
                      <TextInput
                        value={hh}
                        onChangeText={(v) => {
                          const d = digits(v);
                          setHh(d);
                          if (d.length === 2) { commit(d, mm); mmRef.current?.focus(); }
                        }}
                        onBlur={() => commit(hh, mm)}
                        placeholder={pickLang(lang, { ru: "ЧЧ", en: "HH", kk: "СС" })}
                        placeholderTextColor={theme.textMuted}
                        keyboardType="number-pad"
                        maxLength={2}
                        selectTextOnFocus
                        style={[styles.clockField, { color: theme.text, backgroundColor: theme.bg, borderColor: bad ? "#FF6B5E" : theme.divider }]}
                      />
                      <Text style={[styles.colon, { color: theme.text }]}>:</Text>
                      <TextInput
                        ref={mmRef}
                        value={mm}
                        onChangeText={(v) => {
                          const d = digits(v);
                          setMm(d);
                          if (d.length === 2) commit(hh, d);
                        }}
                        onBlur={() => commit(hh, mm)}
                        placeholder={pickLang(lang, { ru: "ММ", en: "MM", kk: "ММ" })}
                        placeholderTextColor={theme.textMuted}
                        keyboardType="number-pad"
                        maxLength={2}
                        selectTextOnFocus
                        style={[styles.clockField, { color: theme.text, backgroundColor: theme.bg, borderColor: bad ? "#FF6B5E" : theme.divider }]}
                      />
                    </View>
                    <Text style={[styles.hint, { color: bad ? "#FF6B5E" : theme.textMuted }]}>
                      {bad
                        ? pickLang(lang, { ru: "Такого времени нет: часы от 00 до 23, минуты от 00 до 59", en: "Not a real time: hours 00–23, minutes 00–59", kk: "Мұндай уақыт жоқ: сағат 00–23, минут 00–59" })
                        : pickLang(lang, { ru: "Напоминание будет приходить каждый день в это время", en: "The reminder will come every day at this time", kk: "Еске салғыш күн сайын осы уақытта келеді" })}
                    </Text>
                  </Animated.View>
                ) : null}
              </Card>
            </Animated.View>
          ) : null}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { height: 44, justifyContent: "center", alignItems: "center" },
  backBtn: { position: "absolute", left: 14, top: 6, width: 32, height: 32, justifyContent: "center" },
  headerTitle: { fontSize: 17, fontFamily: "Geologica_700Bold" },
  body: { paddingHorizontal: 20, marginTop: rs(12) },
  customBox: { paddingHorizontal: 16, paddingBottom: 16, paddingTop: 4 },
  clockRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  clockField: { width: rs(76), height: rs(58), borderRadius: 16, borderWidth: 1.5, textAlign: "center", fontSize: rs(26), fontFamily: "Geologica_700Bold" },
  colon: { fontSize: rs(26), fontFamily: "Geologica_700Bold", marginTop: -rs(3) },
  hint: { fontSize: rs(12), lineHeight: rs(17), fontFamily: "Geologica_400Regular", textAlign: "center", marginTop: rs(10) },
  lead: { fontSize: rs(14), lineHeight: rs(20), fontFamily: "Geologica_400Regular", marginBottom: rs(20) },
});
