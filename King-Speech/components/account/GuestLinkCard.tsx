// Guest → real account. A guest plays with everything kept on this phone;
// linking Apple or Google here moves their name, answers and progress into a
// proper account (AuthContext carries the profile over, GameContext merges
// the progress), so nothing is lost and it survives a new phone.
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { appAlert } from "@/lib/appAlert";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { useLang, pickLang } from "@/context/LangContext";

export default function GuestLinkCard() {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const { lang } = useLang();
  const { user, signInWithApple, signInWithGoogle, authError, authCancelToken, clearAuthError } = useAuth();
  const ink = (a: number) => (isDark ? `rgba(240,238,233,${a})` : `rgba(38,38,40,${a})`);
  const [busy, setBusy] = useState<"apple" | "google" | null>(null);
  const linking = useRef(false);
  const [tried, setTried] = useState(false);

  // the provider sheet was closed, or sign-in failed: stop the spinner
  const firstToken = useRef(authCancelToken);
  useEffect(() => {
    if (authCancelToken !== firstToken.current) setBusy(null);
  }, [authCancelToken]);
  useEffect(() => {
    if (authError) setBusy(null);
  }, [authError]);

  // linked: the profile is no longer a guest one
  useEffect(() => {
    if (linking.current && user && !user.isOffline) {
      linking.current = false;
      setBusy(null);
      appAlert(
        pickLang(lang, { ru: "Аккаунт привязан", en: "Account linked", kk: "Аккаунт байланыстырылды" }),
        pickLang(lang, {
          ru: "Прогресс сохранён в аккаунте. Теперь вы можете войти на любом телефоне.",
          en: "Your progress is saved to the account. You can now sign in on any phone.",
          kk: "Прогресс аккаунтта сақталды. Енді кез келген телефоннан кіре аласыз.",
        }),
      );
    }
  }, [user, lang]);

  const link = async (how: "apple" | "google") => {
    clearAuthError();
    linking.current = true;
    setTried(true);
    setBusy(how);
    if (how === "apple") await signInWithApple();
    else await signInWithGoogle();
  };

  const btn = (how: "apple" | "google", label: string, icon: keyof typeof Ionicons.glyphMap) => (
    <Pressable
      key={how}
      onPress={() => link(how)}
      disabled={busy !== null}
      style={({ pressed }) => [st.btn, { backgroundColor: theme.text, opacity: busy && busy !== how ? 0.5 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
      accessibilityRole="button"
    >
      {busy === how ? <ActivityIndicator color={theme.bg} /> : <Ionicons name={icon} size={19} color={theme.bg} />}
      <Text style={[st.btnText, { color: theme.bg }]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={[st.card, { backgroundColor: ink(0.05), borderColor: ink(0.12) }]}>
      <Text style={[st.title, { color: theme.text }]}>{pickLang(lang, { ru: "Вы играете как гость", en: "You're playing as a guest", kk: "Сіз қонақ ретінде ойнап жүрсіз" })}</Text>
      <Text style={[st.text, { color: ink(0.65) }]}>
        {pickLang(lang, {
          ru: "Прогресс хранится только на этом телефоне. Привяжите Apple или Google, чтобы сохранить его и не потерять.",
          en: "Your progress is kept only on this phone. Link Apple or Google to save it so it's never lost.",
          kk: "Прогресс тек осы телефонда сақталады. Оны жоғалтпау үшін Apple немесе Google байланыстырыңыз.",
        })}
      </Text>
      {Platform.OS === "ios" ? btn("apple", pickLang(lang, { ru: "Привязать Apple", en: "Link Apple", kk: "Apple байланыстыру" }), "logo-apple") : null}
      {btn("google", pickLang(lang, { ru: "Привязать Google", en: "Link Google", kk: "Google байланыстыру" }), "logo-google")}
      {authError && tried ? <Text style={st.error}>{authError}</Text> : null}
    </View>
  );
}

const st = StyleSheet.create({
  card: { marginHorizontal: 20, marginTop: 22, borderRadius: 22, borderWidth: 1.5, padding: 18, gap: 10 },
  title: { fontFamily: "Geologica_700Bold", fontSize: 17 },
  text: { fontFamily: "Geologica_500Medium", fontSize: 14, lineHeight: 20, marginBottom: 4 },
  btn: { height: 50, borderRadius: 25, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  btnText: { fontFamily: "Geologica_700Bold", fontSize: 16 },
  error: { color: "#FF6B5E", fontFamily: "Geologica_600SemiBold", fontSize: 13, lineHeight: 18 },
});
