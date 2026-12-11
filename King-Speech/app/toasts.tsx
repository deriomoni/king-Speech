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
import { TOAST_SCENARIOS, toastStorageKey, type ToastSaved } from "@/constants/toasts";

export default function ToastsScreen() {
  const insets = useSafeAreaInsets();
  const { lang } = useLang();
  const tr = (ru: string, en: string, kk: string) => pickLang(lang, { ru, en, kk });
  const { theme: c } = useTheme();
  const isDark = c.mode === "dark";
  const stroke = isDark ? "rgba(240,238,233,0.06)" : "rgba(38,38,40,0.08)";
  const topPad = Platform.OS === "web" ? rs(54) : insets.top;
  const bottomPad = Platform.OS === "web" ? rs(34) : insets.bottom;

  // Scenarios the player has rewritten — marked «Твоя версия» in the list.
  const [edited, setEdited] = useState<Record<string, boolean>>({});
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      AsyncStorage.multiGet(TOAST_SCENARIOS.map((s) => toastStorageKey(s.id, lang)))
        .then((pairs) => {
          if (!alive) return;
          const next: Record<string, boolean> = {};
          pairs.forEach(([, raw], i) => {
            try {
              const v = raw ? (JSON.parse(raw) as ToastSaved) : null;
              if (v?.custom) next[TOAST_SCENARIOS[i].id] = true;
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

        <View style={[s.list, { backgroundColor: c.card, borderColor: stroke }]}>
          {TOAST_SCENARIOS.map((sc, i) => (
            <Animated.View key={sc.id} entering={FadeInDown.duration(260).delay(Math.min(i, 8) * 40)}>
              <Pressable
                onPress={() => {
                  if (Platform.OS !== "web") Haptics.selectionAsync();
                  router.push({ pathname: "/toast/[id]", params: { id: sc.id } });
                }}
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
              {i < TOAST_SCENARIOS.length - 1 && <View style={[s.sep, { backgroundColor: stroke }]} />}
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
});
