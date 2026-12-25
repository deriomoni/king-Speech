// Delete account — one calm screen that says exactly what goes, what doesn't
// (the App Store subscription), how the owner is confirmed (Apple / Google /
// password), then deletes for good. Opened from Account → «Удалить аккаунт».
import React, { useState } from "react";
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { appAlert } from "@/lib/appAlert";
import { MANAGE_SUBSCRIPTIONS_URL } from "@/lib/legal";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { useGame } from "@/context/GameContext";
import { useLang, pickLang } from "@/context/LangContext";
import PasswordConfirmDialog from "@/components/account/PasswordConfirmDialog";

const DANGER = "#FF6B5E";
type L = { ru: string; en: string; kk: string };

const GONE: { icon: keyof typeof Ionicons.glyphMap; text: L }[] = [
  { icon: "person-outline", text: { ru: "Профиль и вход в аккаунт", en: "Your profile and sign-in", kk: "Профиль және аккаунтқа кіру" } },
  { icon: "trophy-outline", text: { ru: "Прогресс, ранг, опыт и монеты", en: "Progress, rank, XP and coins", kk: "Прогресс, дәреже, тәжірибе және монеталар" } },
  { icon: "mic-outline", text: { ru: "Все записи и дневник на этом телефоне", en: "All recordings and the diary on this phone", kk: "Осы телефондағы барлық жазбалар мен күнделік" } },
  { icon: "cloud-outline", text: { ru: "Данные аккаунта на наших серверах", en: "Your account data on our servers", kk: "Біздің серверлердегі аккаунт деректері" } },
];

export default function DeleteAccountScreen() {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const { lang } = useLang();
  const { user, deleteAccount } = useAuth();
  const { resetProgress } = useGame();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 54 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const ink = (a: number) => (isDark ? `rgba(240,238,233,${a})` : `rgba(38,38,40,${a})`);
  const t = (v: L) => pickLang(lang, v);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pwdAsk, setPwdAsk] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);

  const method = user?.authMethod;
  const guest = !!user?.isOffline;
  const via = guest
    ? t({ ru: "Вы играете как гость", en: "You're playing as a guest", kk: "Сіз қонақ ретінде ойнап жүрсіз" })
    : method === "apple"
      ? t({ ru: "Вы вошли через Apple", en: "Signed in with Apple", kk: "Apple арқылы кірдіңіз" })
      : method === "google"
        ? t({ ru: "Вы вошли через Google", en: "Signed in with Google", kk: "Google арқылы кірдіңіз" })
        : t({ ru: "Вы вошли по email", en: "Signed in with email", kk: "Email арқылы кірдіңіз" });
  const confirmHow = guest
    ? t({ ru: "Гостевые данные хранятся только на этом телефоне — они удалятся сразу.", en: "Guest data lives only on this phone — it's deleted right away.", kk: "Қонақ деректері тек осы телефонда сақталады — олар бірден жойылады." })
    : method === "apple"
      ? t({ ru: "Apple попросит подтвердить, что это вы — через Face ID или пароль Apple ID.", en: "Apple will ask you to confirm it's you — with Face ID or your Apple ID password.", kk: "Apple сіз екеніңізді растауды сұрайды — Face ID немесе Apple ID құпиясөзі арқылы." })
      : method === "google"
        ? t({ ru: "Google попросит выбрать аккаунт, чтобы подтвердить, что это вы.", en: "Google will ask you to pick your account to confirm it's you.", kk: "Google сіз екеніңізді растау үшін аккаунтты таңдауды сұрайды." })
        : t({ ru: "Мы попросим ввести пароль, чтобы подтвердить, что это вы.", en: "We'll ask for your password to confirm it's you.", kk: "Сіз екеніңізді растау үшін құпиясөзді сұраймыз." });

  const back = () => {
    if (busy) return;
    if (router.canGoBack()) router.back();
    else router.replace("/account" as any);
  };

  const run = async (password?: string) => {
    setError(null);
    setBusy(true);
    const r = await deleteAccount(password);
    if (r === "password" || r === "wrongPassword") {
      setBusy(false);
      setPwdError(r === "wrongPassword" ? t({ ru: "Неверный пароль. Попробуйте ещё раз.", en: "Wrong password. Try again.", kk: "Құпиясөз қате. Қайталап көріңіз." }) : null);
      setPwdAsk(true);
      return;
    }
    setPwdAsk(false);
    if (r === "ok") {
      resetProgress();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      // the root auth gate moves to the welcome screen; the note waits there
      appAlert(
        t({ ru: "Аккаунт удалён", en: "Account deleted", kk: "Аккаунт жойылды" }),
        t({ ru: "Профиль, прогресс и записи стёрты. Вы можете создать новый аккаунт в любой момент.", en: "Your profile, progress and recordings are erased. You can create a new account at any time.", kk: "Профиль, прогресс және жазбалар өшірілді. Кез келген уақытта жаңа аккаунт аша аласыз." }),
        [{ text: t({ ru: "Понятно", en: "Got it", kk: "Түсінікті" }) }],
      );
      // the root auth gate drops the app screens and opens the welcome screen
      return;
    }
    setBusy(false);
    if (r === "cancelled") return;
    setError(
      r === "relogin"
        ? t({ ru: "Не удалось подтвердить, что это ваш аккаунт. Проверьте интернет и попробуйте ещё раз.", en: "We couldn't confirm it's your account. Check your connection and try again.", kk: "Бұл сіздің аккаунтыңыз екенін растау мүмкін болмады. Интернетті тексеріп, қайталап көріңіз." })
        : t({ ru: "Аккаунт не удалён. Проверьте интернет и попробуйте ещё раз.", en: "The account wasn't deleted. Check your connection and try again.", kk: "Аккаунт жойылмады. Интернетті тексеріп, қайталап көріңіз." }),
    );
  };

  return (
    <View style={[st.root, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={{ paddingTop: topPad, paddingBottom: rs16 }} showsVerticalScrollIndicator={false}>
        <View style={st.header}>
          <Pressable onPress={back} hitSlop={12} style={st.backBtn} accessibilityLabel={t({ ru: "Назад", en: "Back", kk: "Артқа" })}>
            <Ionicons name="chevron-back" size={24} color={theme.text} />
          </Pressable>
        </View>

        <Animated.View entering={FadeInDown.duration(380)} style={st.pad}>
          <View style={[st.badge, { backgroundColor: "rgba(255,107,94,0.14)" }]}>
            <Ionicons name="trash" size={26} color={DANGER} />
          </View>
          <Text style={[st.title, { color: theme.text }]}>{t({ ru: "Удалить аккаунт", en: "Delete account", kk: "Аккаунтты жою" })}</Text>
          <Text style={[st.sub, { color: ink(0.6) }]}>
            {via}
            {user?.email && !guest ? ` · ${user.email}` : ""}
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(90).duration(380)} style={[st.card, { backgroundColor: ink(0.05), borderColor: ink(0.1) }]}>
          <Text style={[st.cardLabel, { color: ink(0.55) }]}>{t({ ru: "УДАЛИТСЯ НАВСЕГДА", en: "DELETED FOR GOOD", kk: "БІРЖОЛА ЖОЙЫЛАДЫ" })}</Text>
          {GONE.map((g) => (
            <View key={g.icon} style={st.row}>
              <Ionicons name={g.icon} size={20} color={theme.text} />
              <Text style={[st.rowText, { color: theme.text }]}>{t(g.text)}</Text>
            </View>
          ))}
          <Text style={[st.note, { color: ink(0.55) }]}>
            {t({ ru: "Восстановить их будет нельзя.", en: "This can't be undone.", kk: "Оларды қалпына келтіру мүмкін болмайды." })}
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(160).duration(380)} style={[st.card, { backgroundColor: ink(0.05), borderColor: ink(0.1) }]}>
          <View style={st.row}>
            <Ionicons name="card-outline" size={20} color={theme.text} />
            <Text style={[st.rowText, { color: theme.text }]}>
              {t({ ru: "Подписка не отменится сама. Если она есть, отмените её в настройках App Store.", en: "A subscription isn't cancelled automatically. If you have one, cancel it in your App Store settings.", kk: "Жазылым өздігінен тоқтамайды. Егер ол болса, App Store баптауларынан тоқтатыңыз." })}
            </Text>
          </View>
          <Pressable onPress={() => Linking.openURL(MANAGE_SUBSCRIPTIONS_URL).catch(() => {})} hitSlop={8} style={st.link} accessibilityRole="link">
            <Text style={[st.linkText, { color: theme.text }]}>{t({ ru: "Управление подпиской", en: "Manage subscription", kk: "Жазылымды басқару" })}</Text>
            <Ionicons name="open-outline" size={15} color={theme.text} />
          </Pressable>
        </Animated.View>

        <Animated.Text entering={FadeInDown.delay(220).duration(380)} style={[st.how, { color: ink(0.6) }]}>
          {confirmHow}
        </Animated.Text>

        {error ? <Text style={[st.error, { color: DANGER }]}>{error}</Text> : null}
      </ScrollView>

      <View style={[st.footer, { paddingBottom: bottomPad + 12 }]}>
        <Pressable
          onPress={() => run()}
          disabled={busy}
          style={({ pressed }) => [st.btn, { backgroundColor: DANGER, opacity: busy ? 0.7 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          accessibilityRole="button"
        >
          {busy ? (
            <View style={st.busyRow}>
              <ActivityIndicator color="#FFFFFF" />
              <Text style={st.btnText}>{t({ ru: "Удаляем…", en: "Deleting…", kk: "Жойылуда…" })}</Text>
            </View>
          ) : (
            <Text style={st.btnText}>{t({ ru: "Удалить навсегда", en: "Delete for good", kk: "Біржола жою" })}</Text>
          )}
        </Pressable>
        <Pressable onPress={back} disabled={busy} style={st.cancel} accessibilityRole="button">
          <Text style={[st.cancelText, { color: theme.text, opacity: busy ? 0.4 : 1 }]}>{t({ ru: "Отмена", en: "Cancel", kk: "Болдырмау" })}</Text>
        </Pressable>
      </View>

      <PasswordConfirmDialog
        visible={pwdAsk}
        error={pwdError}
        onCancel={() => {
          setPwdAsk(false);
          setPwdError(null);
        }}
        onConfirm={(p) => run(p)}
      />
    </View>
  );
}

const rs16 = 16;

const st = StyleSheet.create({
  root: { flex: 1 },
  header: { height: 44, justifyContent: "center" },
  backBtn: { position: "absolute", left: 14, top: 6, width: 32, height: 32, justifyContent: "center" },
  pad: { paddingHorizontal: 24, marginTop: 8 },
  badge: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", marginBottom: 18 },
  title: { fontFamily: "Geologica_800ExtraBold", fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  sub: { fontFamily: "Geologica_500Medium", fontSize: 15, lineHeight: 21, marginTop: 6 },
  card: { marginHorizontal: 20, marginTop: 20, borderRadius: 22, borderWidth: 1.5, padding: 18, gap: 14 },
  cardLabel: { fontFamily: "Geologica_700Bold", fontSize: 11, letterSpacing: 0.8 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  rowText: { flex: 1, fontFamily: "Geologica_500Medium", fontSize: 15, lineHeight: 21 },
  note: { fontFamily: "Geologica_500Medium", fontSize: 13, lineHeight: 18 },
  link: { flexDirection: "row", alignItems: "center", gap: 6, marginLeft: 32 },
  linkText: { fontFamily: "Geologica_700Bold", fontSize: 14, textDecorationLine: "underline" },
  how: { marginHorizontal: 28, marginTop: 18, fontFamily: "Geologica_500Medium", fontSize: 14, lineHeight: 20 },
  error: { marginHorizontal: 28, marginTop: 14, fontFamily: "Geologica_600SemiBold", fontSize: 14, lineHeight: 20 },
  footer: { paddingHorizontal: 20, paddingTop: 10 },
  btn: { height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  busyRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  btnText: { color: "#FFFFFF", fontFamily: "Geologica_700Bold", fontSize: 17 },
  cancel: { height: 48, alignItems: "center", justifyContent: "center", marginTop: 4 },
  cancelText: { fontFamily: "Geologica_600SemiBold", fontSize: 16 },
});
