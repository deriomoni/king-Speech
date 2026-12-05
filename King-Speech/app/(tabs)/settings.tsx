import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform, Linking } from "react-native";
import OverscrollFill from "@/components/OverscrollFill";
import { EdgeScale, EdgeScaleProvider, useEdgeScroll } from "@/components/EdgeScale";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  FadeInDown,
  FadeInUp,
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { useLang, LANGS, LANG_NAMES, pickLang } from "@/context/LangContext";
import { useAuth } from "@/context/AuthContext";
import { useDevTools } from "@/context/DevToolsContext";
import { useSettings } from "@/context/SettingsContext";
import { useRouter } from "expo-router";
import { useTheme, type Theme, type ThemeMode } from "@/context/ThemeContext";
import {
  Card,
  Chevron,
  GoldSwitch,
  ListRow,
  PressScale,
  SectionLabel,
  ThemedSvg,
  tapHaptic,
} from "@/components/settings/SettingsParts";
import { kingSpeechLogoXml } from "@/assets/figma/settings/logo";
import { bekWaveLogoXml } from "@/assets/figma/settings/bekwave";
import RoundStar from "@/components/RoundStar";
import { rs } from "@/lib/responsive";
import { ageSummary } from "@/lib/ageLabels";
import { useRoyalAccess } from "@/lib/subscription";
import { CROWN_ICON_SVG } from "@/assets/figma/new/svgs";
import {
  NOTIFY_TIMES,
  clockLabel,
  notificationPermission,
  openSystemNotificationSettings,
  requestNotificationPermission,
  type NotifyTime,
} from "@/lib/notifications";

// The subscription crown — the paywall's hand-built logo, in the theme ink
// (__FG__ is swapped for theme.text).
const CROWN_ICON = CROWN_ICON_SVG.split("url(#crownIconG)").join("__FG__");

// Muted segmented control: neutral track, the selected segment is just a
// slightly lighter chip — no accent colour, no outline.
const SEG = {
  dark: { track: "rgba(240,238,233,0.06)", chip: "rgba(240,238,233,0.14)" },
  light: { track: "rgba(38,38,40,0.06)", chip: "#FFFFFF" },
};

function ThemeSegment({
  theme,
  themeMode,
  labels,
  onSelect,
}: {
  theme: Theme;
  themeMode: ThemeMode;
  labels: { light: string; dark: string };
  onSelect: (m: ThemeMode) => void;
}) {
  const s = SEG[themeMode];
  return (
    <View style={[styles.segTrack, { backgroundColor: s.track }]}>
      {(["light", "dark"] as const).map((mode) => {
        const selected = themeMode === mode;
        return (
          <Pressable
            key={mode}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              tapHaptic();
              onSelect(mode);
            }}
            style={[styles.seg, selected && { backgroundColor: s.chip }]}
          >
            <Ionicons
              name={mode === "dark" ? "moon-outline" : "sunny-outline"}
              size={rs(15)}
              color={selected ? theme.text : theme.textMuted}
            />
            <Text style={[styles.segLabel, { color: selected ? theme.text : theme.textMuted }]}>
              {labels[mode]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Утро / День / Вечер — same muted chips as the theme switch. */
function TimeSegment({
  theme,
  themeMode,
  value,
  labels,
  onSelect,
}: {
  theme: Theme;
  themeMode: ThemeMode;
  value: NotifyTime;
  labels: Record<NotifyTime, string>;
  onSelect: (t: NotifyTime) => void;
}) {
  const s = SEG[themeMode];
  return (
    <View style={[styles.segTrack, { backgroundColor: s.track }]}>
      {NOTIFY_TIMES.map((t) => {
        const selected = value === t;
        return (
          <Pressable
            key={t}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              tapHaptic();
              onSelect(t);
            }}
            style={[styles.seg, selected && { backgroundColor: s.chip }]}
          >
            <Text style={[styles.segLabel, { color: selected ? theme.text : theme.textMuted }]}>{labels[t]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { theme, themeMode, setTheme } = useTheme();
  const { lang: appLang, setLang: setAppLang, t } = useLang();
  const { user, setGender } = useAuth();
  const [showGender, setShowGender] = useState(false);
  const GENDER_OPTS = [
    { id: "female" as const, label: pickLang(appLang, { ru: "Женский", en: "Female", kk: "Әйел" }) },
    { id: "male" as const, label: pickLang(appLang, { ru: "Мужской", en: "Male", kk: "Ер" }) },
    { id: "unspecified" as const, label: pickLang(appLang, { ru: "Не указывать", en: "Prefer not to say", kk: "Көрсетпеймін" }) },
  ];
  const genderNow = GENDER_OPTS.find((g) => g.id === (user?.gender ?? "unspecified")) ?? GENDER_OPTS[2];
  const { isOpenTestingEnabled, setOpenTestingEnabled, isDevSkipEnabled, setDevSkipEnabled } =
    useDevTools();
  const router = useRouter();

  // Persisted toggles (SettingsContext): vibration gates lib/haptics, sound
  // effects gate lib/sfx app-wide.
  const { settings, setSetting } = useSettings();
  // Royal / Emperor can switch off the quote corridors before levels.
  const { hasRoyal } = useRoyalAccess();
  const [showLangs, setShowLangs] = useState(false);

  // Turning reminders on asks for the system permission; if the player said
  // no before, only the iOS/Android settings can change that.
  const toggleNotifications = async (on: boolean) => {
    if (!on) return setSetting("notifications", false);
    const perm = await notificationPermission();
    if (perm === "denied") {
      openSystemNotificationSettings();
      return;
    }
    if (perm === "undetermined" && !(await requestNotificationPermission())) return;
    setSetting("notifications", true);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const userName = user?.name || t("profile");
  const initial = (userName.trim()[0] || "K").toUpperCase();
  const icon = (name: keyof typeof Ionicons.glyphMap) => (
    <Ionicons name={name} size={rs(20)} color={theme.text} />
  );
  const sw = (value: boolean, onChange: (v: boolean) => void) => (
    <GoldSwitch value={value} onValueChange={onChange} theme={theme} themeMode={themeMode} />
  );

  const { scrollY, onScroll } = useEdgeScroll();
  const TOP_EDGE = topPad + rs(8);
  const BOTTOM_EDGE = bottomPad + rs(84); // floating tab bar

  return (
    <EdgeScaleProvider scrollY={scrollY} topEdge={TOP_EDGE} bottomEdge={BOTTOM_EDGE}>
    <View style={[styles.container, { backgroundColor: theme.bezel }]}>
      <Animated.ScrollView
        contentContainerStyle={styles.scrollOuter}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <OverscrollFill top={theme.bg} bottom={theme.bg} />
        {/* Figma 05b: logo on its own top plate (rounded bottom), bezel band, then the sheet */}
        <View
          style={[
            styles.headerPanel,
            { backgroundColor: theme.bg, borderColor: theme.panelStroke, paddingTop: topPad + rs(20) },
          ]}
        >
          <EdgeScale entering={FadeInUp.duration(400)} minOpacity={0.8} minScale={0.86}>
            <ThemedSvg xml={kingSpeechLogoXml} width={rs(159)} height={rs(53)} fg={theme.text} />
          </EdgeScale>
        </View>
        <View
          style={[
            styles.sheet,
            styles.scroll,
            {
              backgroundColor: theme.bg,
              borderColor: theme.panelStroke,
              paddingBottom: bottomPad + rs(120),
            },
          ]}
        >
          <EdgeScale entering={FadeInDown.duration(400)}>
            <Text style={[styles.pageTitle, { color: theme.text }]}>{t("settings")}</Text>
            <SectionLabel theme={theme}>{pickLang(appLang, { ru: "Аккаунт", en: "Account", kk: "Аккаунт" })}</SectionLabel>
            <Card theme={theme} themeMode={themeMode}>
              <Pressable
                onPress={() => {
                  tapHaptic();
                  // Account screen hosts sign-out / account management.
                  router.push("/account" as any);
                }}
                style={({ pressed }) => [
                  styles.accountRow,
                  pressed && { backgroundColor: theme.rowPressed },
                ]}
              >
                <View style={[styles.avatar, { backgroundColor: theme.accent }]}>
                  <Text style={[styles.avatarInitial, { color: theme.accentText }]}>{initial}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: rs(12) }}>
                  <Text style={[styles.accountName, { color: theme.text }]} numberOfLines={1}>
                    {userName}
                  </Text>
                  {user?.email ? (
                    <Text style={[styles.accountSub, { color: theme.textMuted }]} numberOfLines={1}>
                      {user.email}
                    </Text>
                  ) : null}
                </View>
                <Chevron theme={theme} />
                <View
                  pointerEvents="none"
                  style={[styles.inset, { left: rs(16), backgroundColor: theme.divider }]}
                />
              </Pressable>
              <ListRow
                theme={theme}
                icon={icon("calendar-outline")}
                label={pickLang(appLang, { ru: "Возраст", en: "Age", kk: "Жас" })}
                value={ageSummary(user, appLang)}
                divider
                onPress={() => router.push("/age" as any)}
                right={<Chevron theme={theme} />}
              />
              <ListRow
                theme={theme}
                icon={icon("person-outline")}
                label={pickLang(appLang, { ru: "Обращение", en: "Address me as", kk: "Жүгіну" })}
                value={genderNow.label}
                divider
                onPress={() => setShowGender(!showGender)}
                right={
                  <Ionicons name={showGender ? "chevron-down" : "chevron-forward"} size={rs(16)} color={theme.textMuted} />
                }
              />
              {showGender &&
                GENDER_OPTS.map((g) => (
                  <ListRow
                    key={g.id}
                    theme={theme}
                    icon={null}
                    label={g.label}
                    divider
                    onPress={() => {
                      setShowGender(false);
                      if (g.id !== user?.gender) setGender(g.id);
                    }}
                    right={user?.gender === g.id || (!user?.gender && g.id === "unspecified") ? (
                      <Ionicons name="checkmark" size={rs(18)} color={theme.text} />
                    ) : (
                      <View />
                    )}
                  />
                ))}
              <ListRow
                theme={theme}
                icon={<ThemedSvg xml={CROWN_ICON} width={rs(24)} height={rs(18.5)} fg={theme.text} />}
                label={pickLang(appLang, { ru: "Бесплатный план", en: "Free plan", kk: "Тегін жоспар" })}
                // Only the «Улучшить» pill opens the paywall — the row itself is inert.
                right={
                  <PressScale
                    accessibilityRole="button"
                    onPress={() => router.push("/subscription" as any)}
                    style={[styles.upgradePill, { backgroundColor: theme.cta }]}
                  >
                    <Text style={[styles.upgradeLabel, { color: theme.ctaText }]}>
                      {pickLang(appLang, { ru: "Улучшить", en: "Upgrade", kk: "Жаңарту" })}
                    </Text>
                  </PressScale>
                }
              />
            </Card>
          </EdgeScale>

          {/* Sound & notifications — one grouped card */}
          <EdgeScale entering={FadeInDown.delay(80).duration(400)}>
            <SectionLabel theme={theme}>
              {pickLang(appLang, { ru: "Звук и уведомления", en: "Sound & notifications", kk: "Дыбыс және хабарландырулар" })}
            </SectionLabel>
            <Card theme={theme} themeMode={themeMode}>
              <ListRow
                theme={theme}
                icon={icon("volume-high-outline")}
                label={t("soundEffects")}
                divider
                right={sw(settings.soundEffects, (v) => setSetting("soundEffects", v))}
              />
              <ListRow
                theme={theme}
                icon={icon("phone-portrait-outline")}
                label={t("vibration")}
                divider
                right={sw(settings.vibration, (v) => setSetting("vibration", v))}
              />
              <ListRow
                theme={theme}
                icon={icon("notifications-outline")}
                label={t("pushNotifications")}
                divider={settings.notifications}
                right={sw(settings.notifications, toggleNotifications)}
              />
              {settings.notifications && (
                <ListRow
                  theme={theme}
                  icon={icon("alarm-outline")}
                  label={clockLabel(settings.notifyTime)}
                  right={
                    <TimeSegment
                      theme={theme}
                      themeMode={themeMode}
                      value={settings.notifyTime}
                      labels={{
                        morning: pickLang(appLang, { ru: "Утро", en: "Morning", kk: "Таң" }),
                        day: pickLang(appLang, { ru: "День", en: "Day", kk: "Күндіз" }),
                        evening: pickLang(appLang, { ru: "Вечер", en: "Evening", kk: "Кеш" }),
                      }}
                      onSelect={(v) => setSetting("notifyTime", v)}
                    />
                  }
                />
              )}
            </Card>
          </EdgeScale>

          {/* Appearance: theme + language in one card */}
          <EdgeScale entering={FadeInDown.delay(120).duration(400)}>
            <SectionLabel theme={theme}>{pickLang(appLang, { ru: "Оформление", en: "Appearance", kk: "Сыртқы түрі" })}</SectionLabel>
            <Card theme={theme} themeMode={themeMode}>
              <ListRow
                theme={theme}
                icon={icon("contrast-outline")}
                label={pickLang(appLang, { ru: "Тема", en: "Theme", kk: "Көрініс" })}
                divider
                right={
                  <ThemeSegment
                    theme={theme}
                    themeMode={themeMode}
                    labels={{ light: t("light"), dark: t("dark") }}
                    onSelect={setTheme}
                  />
                }
              />
              {hasRoyal && (
                <ListRow
                  theme={theme}
                  icon={icon("albums-outline")}
                  label={pickLang(appLang, { ru: "Коридоры с цитатами", en: "Quote screens", kk: "Дәйексөз экрандары" })}
                  divider
                  right={sw(!settings.hideCorridors, (v) => setSetting("hideCorridors", !v))}
                />
              )}
              <ListRow
                theme={theme}
                icon={icon("globe-outline")}
                label={t("language")}
                value={LANG_NAMES[appLang]}
                divider={showLangs}
                onPress={() => setShowLangs(!showLangs)}
                right={
                  <Ionicons
                    name={showLangs ? "chevron-down" : "chevron-forward"}
                    size={rs(16)}
                    color={theme.textMuted}
                  />
                }
              />
              {showLangs &&
                LANGS.map((code, i) => (
                  <ListRow
                    key={code}
                    theme={theme}
                    icon={null}
                    label={LANG_NAMES[code]}
                    divider={i < LANGS.length - 1}
                    onPress={() => {
                      setAppLang(code);
                      setShowLangs(false);
                    }}
                    right={
                      appLang === code ? (
                        <Ionicons name="checkmark" size={rs(18)} color={theme.text} />
                      ) : (
                        <View />
                      )
                    }
                  />
                ))}
            </Card>
          </EdgeScale>

          {/* Support */}
          <EdgeScale entering={FadeInDown.delay(160).duration(400)}>
            <SectionLabel theme={theme}>{pickLang(appLang, { ru: "Поддержка", en: "Support", kk: "Қолдау" })}</SectionLabel>
            <Card theme={theme} themeMode={themeMode}>
              <ListRow
                theme={theme}
                icon={icon("logo-instagram")}
                label="Instagram"
                divider
                onPress={() => {
                  // TODO(design): Instagram profile URL not defined yet.
                }}
              />
              <ListRow
                theme={theme}
                icon={<RoundStar size={rs(21)} color={theme.text} />}
                label={pickLang(appLang, { ru: "Оценить приложение", en: "Rate the app", kk: "Қосымшаны бағалау" })}
                divider
                onPress={async () => {
                  // The system rating sheet; if iOS won't show it (quota),
                  // fall back to the App Store page.
                  try {
                    // Native module: loaded lazily so an older dev client without it doesn't crash.
                    const StoreReview = require("expo-store-review") as typeof import("expo-store-review");
                    if (await StoreReview.hasAction()) await StoreReview.requestReview();
                    else {
                      const url = StoreReview.storeUrl();
                      if (url) Linking.openURL(url).catch(() => {});
                    }
                  } catch {}
                }}
              />
              <ListRow
                theme={theme}
                icon={icon("lock-closed-outline")}
                label={pickLang(appLang, { ru: "Политика конфиденциальности", en: "Privacy policy", kk: "Құпиялылық саясаты" })}
                onPress={() => router.push("/privacy")}
              />
            </Card>
          </EdgeScale>

          {/* Developer */}
          <EdgeScale entering={FadeInDown.delay(200).duration(400)}>
            <SectionLabel theme={theme}>{t("devTools")}</SectionLabel>
            <Card theme={theme} themeMode={themeMode}>
              <ListRow
                theme={theme}
                icon={icon("construct-outline")}
                label={t("openTesting")}
                divider={__DEV__}
                right={sw(isOpenTestingEnabled, setOpenTestingEnabled)}
              />
              {/* Dev-only Skip mode. Gated behind __DEV__ so it never ships to players. */}
              {__DEV__ && (
                <ListRow
                  theme={theme}
                  icon={icon("play-skip-forward-outline")}
                  label="Skip уровней (dev)"
                  right={sw(isDevSkipEnabled, setDevSkipEnabled)}
                />
              )}
            </Card>
          </EdgeScale>


          {/* Credits — quiet footer, outside the cards */}
          <EdgeScale>
          <View style={styles.credits}>
            <Text style={[styles.creditsLabel, { color: theme.textMuted }]}>
              DEVELOPED BY
            </Text>
            <View style={styles.creditsRow}>
              <ThemedSvg xml={bekWaveLogoXml} width={rs(127)} height={rs(17)} fg={theme.text} />
              <Text style={[styles.creditsAmp, { color: theme.textMuted }]}>&</Text>
              <Text style={[styles.creditsName, { color: theme.text }]}>Allkey service</Text>
            </View>
          </View>
          </EdgeScale>
        </View>
      </Animated.ScrollView>
    </View>
    </EdgeScaleProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollOuter: { flexGrow: 1 },
  scroll: { paddingHorizontal: 20, gap: 24 },
  headerPanel: {
    paddingHorizontal: 20,
    paddingBottom: 25,
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    marginHorizontal: -1.5,
  },
  sheet: {
    flexGrow: 1,
    marginTop: 12,
    marginHorizontal: -1.5,
    paddingTop: 24,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  },
  pageTitle: {
    fontSize: 20,
    fontFamily: "Geologica_700Bold",
    letterSpacing: -0.1,
  },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  inset: { position: "absolute", right: 0, bottom: 0, height: StyleSheet.hairlineWidth },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { fontSize: 19, fontFamily: "Geologica_700Bold" },
  accountName: { fontSize: 16, fontFamily: "Geologica_600SemiBold" },
  accountSub: { fontSize: 13, fontFamily: "Geologica_400Regular", marginTop: 2 },
  upgradePill: {
    height: 34,
    paddingHorizontal: 16,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  upgradeLabel: { fontSize: 13, fontFamily: "Geologica_700Bold" },
  segTrack: { flexDirection: "row", borderRadius: 10, padding: 2 },
  seg: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 8,
  },
  segLabel: { fontSize: 13, fontFamily: "Geologica_500Medium" },
  credits: { alignItems: "center", paddingTop: 8, gap: 8 },
  creditsLabel: { fontSize: 10, fontFamily: "Geologica_600SemiBold", letterSpacing: 0.8 },
  creditsRow: { flexDirection: "row", alignItems: "center", gap: 10, opacity: 0.7 },
  creditsAmp: { fontSize: 14, fontFamily: "Geologica_500Medium" },
  creditsName: { fontSize: 17, lineHeight: 20, fontFamily: "Geologica_800ExtraBold", letterSpacing: -0.2 },
});
