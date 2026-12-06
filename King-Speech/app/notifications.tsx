// «Настройки → Уведомления»: reminders on/off and the time of day they come.
// The reminders themselves are local (lib/notifications); turning them on asks
// for the system permission, and if the player said no before, only the
// iOS/Android settings can change that.
import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useTheme } from "@/context/ThemeContext";
import { useLang, pickLang } from "@/context/LangContext";
import { useSettings } from "@/context/SettingsContext";
import { Card, GoldSwitch, ListRow, SectionLabel } from "@/components/settings/SettingsParts";
import {
  NOTIFY_NAMES,
  NOTIFY_TIMES,
  clockLabel,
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
                    divider={i < NOTIFY_TIMES.length - 1}
                    onPress={() => setSetting("notifyTime", t)}
                    right={
                      settings.notifyTime === t ? (
                        <Ionicons name="checkmark" size={rs(20)} color={theme.text} style={{ marginLeft: rs(10) }} />
                      ) : (
                        <View style={{ width: rs(30) }} />
                      )
                    }
                  />
                ))}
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
  lead: { fontSize: rs(14), lineHeight: rs(20), fontFamily: "Geologica_400Regular", marginBottom: rs(20) },
});
