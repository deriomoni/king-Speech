// «Тосты» — ready-made toasts by occasion (Show Time → Тосты). Laid out like
// My Studio (app/author.tsx): back chevron, big title, one rounded list card.
// A row opens app/toast/[id].tsx with the toast itself.
import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "@/lib/haptics";
import { useLang, pickLang } from "@/context/LangContext";
import { useTheme } from "@/context/ThemeContext";
import { rs } from "@/lib/responsive";
import { TOAST_SCENARIOS, toastStorageKey, toastsForAge, type ToastSaved } from "@/constants/toasts";
import { useAuth } from "@/context/AuthContext";
import { playerYears } from "@/lib/audience";
import { loadAuthorToasts, type AuthorToast } from "@/lib/authorToasts";

export default function ToastsScreen() {
  const insets = useSafeAreaInsets();
  const { lang } = useLang();
  const tr = (ru: string, en: string, kk: string) => pickLang(lang, { ru, en, kk });
  const { theme: c } = useTheme();
  const isDark = c.mode === "dark";
  const stroke = isDark ? "rgba(240,238,233,0.06)" : "rgba(38,38,40,0.08)";
  const topPad = Platform.OS === "web" ? rs(54) : insets.top;
  const bottomPad = Platform.OS === "web" ? rs(34) : insets.bottom;

  // only the occasions that fit the player's age (no graduation toast at 7)
  const { user } = useAuth();
  const scenarios = toastsForAge(playerYears(user));

  // Toasts Oscar wrote for the player (Авторский тост), newest first.
  const [authored, setAuthored] = useState<AuthorToast[]>([]);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadAuthorToasts().then((l) => alive && setAuthored(l));
      return () => {
        alive = false;
      };
    }, []),
  );

  // Scenarios the player has rewritten — marked «Твоя версия» in the list.
  const [edited, setEdited] = useState<Record<string, ToastSaved>>({});
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      AsyncStorage.multiGet(TOAST_SCENARIOS.map((s) => toastStorageKey(s.id, lang)))
        .then((pairs) => {
          if (!alive) return;
          const next: Record<string, ToastSaved> = {};
          pairs.forEach(([, raw], i) => {
            try {
              const v = raw ? (JSON.parse(raw) as ToastSaved) : null;
              if (v?.custom) next[TOAST_SCENARIOS[i].id] = v;
            } catch {}
          });
          setEdited(next);
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, [lang]),
  );

  // «Мои тосты» — the toasts the player rewrote and saved, newest first.
  const mine = scenarios.filter((sc) => edited[sc.id]?.custom).sort(
    (a, b) => (edited[b.id]?.savedAt ?? 0) - (edited[a.id]?.savedAt ?? 0),
  );
  const open = (id: string) => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    router.push({ pathname: "/toast/[id]", params: { id } });
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/showtime");
  };

  return (
    <Animated.View entering={FadeIn.duration(320)} style={[s.container, { backgroundColor: c.bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.content, { paddingTop: topPad + rs(8), paddingBottom: bottomPad + rs(40) }]}
      >
        <View style={s.topRow}>
          <Pressable onPress={goBack} hitSlop={12} style={s.back} accessibilityRole="button">
            <Ionicons name="chevron-back" size={rs(26)} color={c.text} />
          </Pressable>
        </View>

        <Text style={[s.title, { color: c.text }]}>{tr("Тосты", "Toasts", "Тосттар")}</Text>
        <Text style={[s.subtitle, { color: c.textMuted }]}>
          {tr("Готовые тосты на любой случай", "Ready toasts for any occasion", "Кез келген жағдайға дайын тосттар")}
        </Text>

        {/* Авторский тост: Oscar writes one for the player's own occasion */}
        <Animated.View entering={FadeInDown.duration(300)}>
          <Pressable
            onPress={() => {
              if (Platform.OS !== "web") Haptics.selectionAsync();
              router.push("/toast-author");
            }}
            style={({ pressed }) => [s.authorBtn, { transform: [{ translateY: pressed ? 2 : 0 }] }]}
            accessibilityRole="button"
          >
            <View style={s.authorIcon}>
              <Ionicons name="sparkles" size={rs(20)} color="#262628" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.authorTitle}>{tr("Авторский тост", "Your own toast", "Авторлық тост")}</Text>
              <Text style={s.authorSub} numberOfLines={2}>
                {tr("Любой праздник, твои имена и настроение — Оскар напишет", "Any occasion, your names and mood — Oscar writes it", "Кез келген мереке, есімдер мен көңіл-күй — Оскар жазады")}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={rs(20)} color="#262628" />
          </Pressable>
        </Animated.View>

        {authored.length > 0 && (
          <Animated.View entering={FadeInDown.duration(260)}>
            <Text style={[s.section, { color: c.textMuted }]}>{tr("МОИ АВТОРСКИЕ ТОСТЫ", "MY OWN TOASTS", "МЕНІҢ АВТОРЛЫҚ ТОСТТАРЫМ")}</Text>
            <View style={[s.list, s.listTight, { backgroundColor: c.card, borderColor: stroke }]}>
              {authored.map((t, i) => (
                <View key={t.id}>
                  <Pressable
                    onPress={() => {
                      if (Platform.OS !== "web") Haptics.selectionAsync();
                      router.push({ pathname: "/toast-author", params: { id: t.id } });
                    }}
                    style={({ pressed }) => [s.row, { opacity: pressed ? 0.6 : 1 }]}
                    accessibilityRole="button"
                  >
                    <Ionicons name="sparkles" size={rs(18)} color="#FFCF34" />
                    <View style={{ flex: 1 }}>
                      <Text style={[s.rowTitle, { color: c.text }]} numberOfLines={1}>
                        {t.title}
                      </Text>
                      <Text style={[s.rowSub, { color: c.textMuted }]} numberOfLines={2}>
                        {t.text}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={rs(18)} color={c.textMuted} />
                  </Pressable>
                  {i < authored.length - 1 && <View style={[s.sep, { backgroundColor: stroke }]} />}
                </View>
              ))}
            </View>
          </Animated.View>
        )}

        {mine.length > 0 && (
          <Animated.View entering={FadeInDown.duration(260)}>
            <Text style={[s.section, { color: c.textMuted }]}>{tr("МОИ ТОСТЫ", "MY TOASTS", "МЕНІҢ ТОСТТАРЫМ")}</Text>
            <View style={[s.list, s.listTight, { backgroundColor: c.card, borderColor: stroke }]}>
              {mine.map((sc, i) => (
                <View key={sc.id}>
                  <Pressable
                    onPress={() => open(sc.id)}
                    style={({ pressed }) => [s.row, { opacity: pressed ? 0.6 : 1 }]}
                    accessibilityRole="button"
                  >
                    <Ionicons name="bookmark" size={rs(18)} color="#FFCF34" />
                    <View style={{ flex: 1 }}>
                      <Text style={[s.rowTitle, { color: c.text }]} numberOfLines={1}>
                        {pickLang(lang, sc.title)}
                      </Text>
                      <Text style={[s.rowSub, { color: c.textMuted }]} numberOfLines={2}>
                        {edited[sc.id]?.custom}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={rs(18)} color={c.textMuted} />
                  </Pressable>
                  {i < mine.length - 1 && <View style={[s.sep, { backgroundColor: stroke }]} />}
                </View>
              ))}
            </View>
            <Text style={[s.section, { color: c.textMuted }]}>{tr("ВСЕ ПОВОДЫ", "ALL OCCASIONS", "БАРЛЫҚ ЖАҒДАЙЛАР")}</Text>
          </Animated.View>
        )}

        {mine.length === 0 && authored.length > 0 ? (
          <Text style={[s.section, { color: c.textMuted }]}>{tr("ВСЕ ПОВОДЫ", "ALL OCCASIONS", "БАРЛЫҚ ЖАҒДАЙЛАР")}</Text>
        ) : null}
        <View style={[s.list, (mine.length > 0 || authored.length > 0) && s.listTight, { backgroundColor: c.card, borderColor: stroke }]}>
          {scenarios.map((sc, i) => (
            <Animated.View key={sc.id} entering={FadeInDown.duration(260).delay(Math.min(i, 8) * 40)}>
              <Pressable
                onPress={() => open(sc.id)}
                style={({ pressed }) => [s.row, { opacity: pressed ? 0.6 : 1 }]}
                accessibilityRole="button"
              >
                <View style={{ flex: 1 }}>
                  <Text style={[s.rowTitle, { color: c.text }]} numberOfLines={1}>
                    {pickLang(lang, sc.title)}
                  </Text>
                  <Text style={[s.rowSub, { color: c.textMuted }]} numberOfLines={1}>
                    {edited[sc.id] ? tr("Твоя версия", "Your version", "Сіздің нұсқаңыз") : pickLang(lang, sc.hint)}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={rs(18)} color={c.textMuted} />
              </Pressable>
              {i < scenarios.length - 1 && <View style={[s.sep, { backgroundColor: stroke }]} />}
            </Animated.View>
          ))}
        </View>
      </ScrollView>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, width: "100%", maxWidth: 480, alignSelf: "center" },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 44 },
  back: { width: 44, height: 44, justifyContent: "center", marginLeft: -4 },
  title: { fontSize: 32, letterSpacing: -0.5, fontFamily: "Geologica_800ExtraBold", marginTop: 12 },
  subtitle: { fontSize: 14, fontFamily: "Geologica_500Medium", marginTop: 2 },
  list: { borderRadius: 22, borderWidth: 2, marginTop: 22, paddingHorizontal: 18 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 14 },
  rowTitle: { fontSize: 17, fontFamily: "Geologica_700Bold" },
  rowSub: { fontSize: 14, fontFamily: "Geologica_500Medium", marginTop: 3 },
  sep: { height: 1.5 },
  section: { fontSize: 11, letterSpacing: 1, fontFamily: "Geologica_800ExtraBold", marginTop: 26 },
  listTight: { marginTop: 10 },
  authorBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 22,
    backgroundColor: "#FFD857",
    borderBottomWidth: 4,
    borderBottomColor: "#E0A800",
  },
  authorIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.55)", alignItems: "center", justifyContent: "center" },
  authorTitle: { fontSize: 17, fontFamily: "Geologica_800ExtraBold", color: "#262628" },
  authorSub: { fontSize: 13, fontFamily: "Geologica_500Medium", color: "rgba(38,38,40,0.72)", marginTop: 2 },
});
