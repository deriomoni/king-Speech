// One toast (Show Time → Тосты → occasion). Shows a ready toast; «Заменить»
// cycles to another variant of the same occasion, «Редактировать» turns the
// text into a field so the player can change names and details (saved per
// occasion & language). «Выйти на сцену» reads it on the Show Time stage —
// the same hand-off as My Studio (app/author.tsx).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  TextInput,
  KeyboardAvoidingView,
  Keyboard,
  BackHandler,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Animated, { Easing, FadeIn, FadeInDown, FadeOut } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "@/lib/haptics";
import { appAlert } from "@/lib/appAlert";
import { useLang, pickLang, type Lang } from "@/context/LangContext";
import { useTheme } from "@/context/ThemeContext";
import { PlayTriangleIcon } from "@/components/showtime/ShowTimeIcons";
import { rs } from "@/lib/responsive";
import { FREE_STUDIO_RUNS, useStudioTrials } from "@/lib/studioTrials";
import { getToastScenario, toastStorageKey, type ToastSaved } from "@/constants/toasts";

const GOLD = "#FFD857";

function countWords(text: string) {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => /[0-9A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(w)).length;
}

function fmtApprox(sec: number, lang: Lang) {
  const en = lang === "en";
  if (sec < 60) return en ? `≈ ${sec} sec` : `≈ ${sec} сек`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (!s) return en ? `≈ ${m} min` : `≈ ${m} мин`;
  return en ? `≈ ${m} min ${s} sec` : `≈ ${m} мин ${s} сек`;
}

function wordsLabel(n: number, lang: Lang) {
  if (lang === "en") return `${n} ${n === 1 ? "word" : "words"}`;
  if (lang === "kk") return `${n} сөз`;
  const m10 = n % 10;
  const m100 = n % 100;
  const w = m10 === 1 && m100 !== 11 ? "слово" : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? "слова" : "слов";
  return `${n} ${w}`;
}

export default function ToastScreen() {
  const insets = useSafeAreaInsets();
  const { lang } = useLang();
  const tr = (ru: string, en: string, kk: string) => pickLang(lang, { ru, en, kk });
  const { theme: c } = useTheme();
  const isDark = c.mode === "dark";
  const { id } = useLocalSearchParams<{ id?: string }>();
  const scenario = getToastScenario(id);
  const variants = scenario ? pickLang(lang, scenario.variants) : null;

  const [saved, setSaved] = useState<ToastSaved>({ variant: 0 });
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [kbOpen, setKbOpen] = useState(false);
  const inputRef = useRef<any>(null);

  const storageKey = scenario ? toastStorageKey(scenario.id, lang) : "";

  useEffect(() => {
    if (!storageKey) return;
    let alive = true;
    setLoaded(false);
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (!alive) return;
        try {
          const v = raw ? (JSON.parse(raw) as ToastSaved) : null;
          setSaved(v && typeof v.variant === "number" ? v : { variant: 0 });
        } catch {
          setSaved({ variant: 0 });
        }
      })
      .catch(() => {})
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [storageKey]);

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setKbOpen(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setKbOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const variantIdx = variants ? ((saved.variant % variants.length) + variants.length) % variants.length : 0;
  const original = variants ? variants[variantIdx] : "";
  const shown = saved.custom ?? original;
  const text = editing ? draft : shown;

  const words = useMemo(() => countWords(text), [text]);
  const seconds = Math.round(words / 1.7);

  const persist = (next: ToastSaved) => {
    setSaved(next);
    if (storageKey) AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {});
  };

  const stroke = isDark ? "rgba(240,238,233,0.06)" : "rgba(38,38,40,0.08)";
  const topPad = Platform.OS === "web" ? rs(54) : insets.top;
  const bottomPad = Platform.OS === "web" ? rs(34) : insets.bottom;

  // ── Actions ────────────────────────────────────────────────────────────────
  const doReplace = () => {
    if (!variants) return;
    Haptics.selectionAsync().catch(() => {});
    persist({ variant: (variantIdx + 1) % variants.length });
  };

  const onReplace = () => {
    if (saved.custom) {
      appAlert(
        tr("Заменить тост?", "Replace the toast?", "Тостты ауыстыру керек пе?"),
        tr("Твои правки в этом тосте пропадут.", "Your edits to this toast will be lost.", "Осы тосттағы өзгерістеріңіз жойылады."),
        [
          { text: tr("Отмена", "Cancel", "Болдырмау"), style: "cancel" },
          { text: tr("Заменить", "Replace", "Ауыстыру"), style: "destructive", onPress: doReplace },
        ],
      );
      return;
    }
    doReplace();
  };

  const startEdit = () => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    setDraft(shown);
    setEditing(true);
    setTimeout(() => inputRef.current?.focus(), 250);
  };

  /** Save the field: an edit that matches the ready text clears the override. */
  const commitEdit = (): string => {
    const clean = draft.replace(/\s+$/, "");
    const custom = clean.trim() && clean.trim() !== original.trim() ? clean : undefined;
    persist({ variant: variantIdx, ...(custom ? { custom, savedAt: Date.now() } : {}) });
    setEditing(false);
    Keyboard.dismiss();
    return custom ?? original;
  };

  const onDone = () => {
    commitEdit();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const resetToOriginal = () => {
    appAlert(
      tr("Вернуть исходный текст?", "Restore the original text?", "Бастапқы мәтінді қайтару керек пе?"),
      tr("Твои правки пропадут.", "Your edits will be lost.", "Өзгерістеріңіз жойылады."),
      [
        { text: tr("Отмена", "Cancel", "Болдырмау"), style: "cancel" },
        { text: tr("Вернуть", "Restore", "Қайтару"), style: "destructive", onPress: () => persist({ variant: variantIdx }) },
      ],
    );
  };

  const goBack = () => {
    if (editing) {
      commitEdit();
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/toasts");
  };

  // Android back leaves the editor first (keeping the edit).
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (!editing) return false;
        commitEdit();
        return true;
      });
      return () => sub.remove();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editing, draft, original]),
  );

  // Free plan: the same trial runs as My Studio, then the subscription.
  const trials = useStudioTrials();

  // Same stage hand-off as My Studio (app/author.tsx → goOnStage).
  const goOnStage = () => {
    if (!scenario) return;
    const stageText = editing ? commitEdit() : shown;
    if (!stageText.trim()) return;
    if (!trials.canRun) {
      appAlert(
        tr("Пробные выходы закончились", "Trial runs used up", "Сынақ шығулар бітті"),
        tr(
          `Бесплатно доступно ${FREE_STUDIO_RUNS} выхода на сцену со своим текстом. С Королевской или Императорской подпиской — без ограничений.`,
          `The free plan includes ${FREE_STUDIO_RUNS} stage runs with your own text. Royal and Emperor are unlimited.`,
          `Тегін нұсқада өз мәтініңізбен сахнаға ${FREE_STUDIO_RUNS} рет шығуға болады. Патша немесе Император жазылымымен — шектеусіз.`,
        ),
        [
          { text: tr("Не сейчас", "Not now", "Қазір емес"), style: "cancel" },
          { text: tr("Оформить подписку", "Get a plan", "Жазылымды рәсімдеу"), onPress: () => router.push("/subscription") },
        ],
      );
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    router.push({
      pathname: "/showtime-stage",
      params: {
        source: "author",
        title: `${tr("Тост", "Toast", "Тост")} · ${pickLang(lang, scenario.title)}`,
        text: stageText,
        category: "",
        // `toast:` — the score screen returns here instead of My Studio.
        draftId: `toast:${scenario.id}`,
      },
    });
  };

  if (!scenario || !variants) {
    return (
      <View style={[s.container, { backgroundColor: c.bg, paddingTop: topPad + rs(8) }]}>
        <View style={[s.content, s.topRow]}>
          <Pressable onPress={() => router.replace("/toasts")} hitSlop={12} style={s.back} accessibilityRole="button">
            <Ionicons name="chevron-back" size={rs(26)} color={c.text} />
          </Pressable>
        </View>
      </View>
    );
  }

  const status = saved.custom
    ? tr("Твоя версия", "Your version", "Сіздің нұсқаңыз")
    : tr(`Вариант ${variantIdx + 1} из ${variants.length}`, `Version ${variantIdx + 1} of ${variants.length}`, `${variants.length} нұсқаның ${variantIdx + 1}-сі`);

  const pill = (opts: { icon: React.ComponentProps<typeof Ionicons>["name"]; label: string; onPress: () => void; primary?: boolean }) => (
    <Pressable
      onPress={opts.onPress}
      hitSlop={6}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.pill,
        opts.primary ? { backgroundColor: GOLD, borderColor: GOLD } : { backgroundColor: c.card, borderColor: stroke },
        { opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <Ionicons name={opts.icon} size={rs(15)} color={opts.primary ? "#262628" : c.text} />
      <Text style={[s.pillText, { color: opts.primary ? "#262628" : c.text }]} numberOfLines={1}>
        {opts.label}
      </Text>
    </Pressable>
  );

  return (
    <View style={[s.container, { backgroundColor: c.bg }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Animated.View entering={FadeInDown.duration(420).easing(Easing.out(Easing.cubic))} style={{ flex: 1 }}>
          <View style={[s.content, s.wrap, { paddingTop: topPad + rs(8), paddingBottom: bottomPad + rs(16) }]}>
            <View style={s.topRow}>
              <Pressable onPress={goBack} hitSlop={12} style={s.back} accessibilityRole="button">
                <Ionicons name="chevron-back" size={rs(26)} color={c.text} />
              </Pressable>
              {editing ? (
                <Animated.View key="edit" entering={FadeIn.duration(200)} style={s.pills}>
                  {pill({ icon: "bookmark", label: tr("Сохранить", "Save", "Сақтау"), onPress: onDone, primary: true })}
                </Animated.View>
              ) : (
                <Animated.View key="read" entering={FadeIn.duration(200)} style={s.pills}>
                  {pill({ icon: "shuffle", label: tr("Заменить", "Replace", "Ауыстыру"), onPress: onReplace })}
                  {pill({ icon: "create-outline", label: tr("Редактировать", "Edit", "Өңдеу"), onPress: startEdit })}
                </Animated.View>
              )}
            </View>

            <Text style={[s.title, { color: c.text }]} numberOfLines={2}>
              {pickLang(lang, scenario.title)}
            </Text>
            <View style={s.statusRow}>
              <Text style={[s.subtitle, { color: c.textMuted }]}>{editing ? tr("Редактирование", "Editing", "Өңдеу") : status}</Text>
              {saved.custom && !editing ? (
                <Pressable onPress={resetToOriginal} hitSlop={8} accessibilityRole="button">
                  <Text style={[s.resetText, { color: c.textMuted }]}>{tr("Вернуть исходный", "Restore original", "Бастапқысын қайтару")}</Text>
                </Pressable>
              ) : null}
            </View>

            <View style={[s.textCard, { backgroundColor: c.card, borderColor: editing ? GOLD : stroke }]}>
              <Text style={[s.fieldLabel, { color: c.textMuted }]}>{tr("ТЕКСТ ТОСТА", "TOAST TEXT", "ТОСТ МӘТІНІ")}</Text>
              {editing ? (
                <TextInput
                  ref={inputRef}
                  value={draft}
                  onChangeText={setDraft}
                  multiline
                  textAlignVertical="top"
                  selectionColor={GOLD}
                  cursorColor={GOLD}
                  placeholder={tr("Друзья, давайте поднимем бокалы…", "Friends, let's raise our glasses…", "Достар, тостымызды көтерейік…")}
                  placeholderTextColor={c.textMuted}
                  style={[s.textInput, { color: c.text }, Platform.OS === "web" && ({ outlineStyle: "none" } as any)]}
                />
              ) : (
                <ScrollView style={{ flex: 1, marginTop: 8 }} showsVerticalScrollIndicator={false}>
                  {loaded ? (
                    <Animated.Text
                      key={`${variantIdx}:${saved.custom ? "c" : "v"}`}
                      entering={FadeIn.duration(320)}
                      style={[s.textRead, { color: c.text }]}
                    >
                      {shown}
                    </Animated.Text>
                  ) : null}
                </ScrollView>
              )}
              <View style={s.statsRow}>
                <Text style={[s.stat, { color: c.textMuted }]}>{wordsLabel(words, lang)}</Text>
                <Text style={[s.stat, { color: c.textMuted, marginLeft: rs(12) }]}>{fmtApprox(seconds, lang)}</Text>
              </View>
            </View>

            {!(editing && kbOpen) && (
              <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)}>
                <Pressable
                  onPress={goOnStage}
                  disabled={!text.trim()}
                  style={({ pressed }) => [s.stageBtn, { opacity: !text.trim() ? 0.45 : pressed ? 0.85 : 1 }]}
                  accessibilityRole="button"
                >
                  <PlayTriangleIcon color="#262628" scale={0.85} />
                  <Text style={s.stageText} numberOfLines={1}>
                    {tr("Выйти на сцену", "Go on stage", "Сахнаға шығу")}
                  </Text>
                </Pressable>
                {trials.loaded && !trials.unlimited ? (
                  <Text style={[s.hint, { color: c.textMuted }]}>
                    {tr(
                      `Пробных выходов: ${trials.left} из ${FREE_STUDIO_RUNS}`,
                      `Trial runs left: ${trials.left} of ${FREE_STUDIO_RUNS}`,
                      `Сынақ шығулар: ${trials.left} / ${FREE_STUDIO_RUNS}`,
                    )}
                  </Text>
                ) : (
                  <Text style={[s.hint, { color: c.textMuted }]}>
                    {tr("Зачитай тост перед залом", "Read the toast to the audience", "Тостты зал алдында оқыңыз")}
                  </Text>
                )}
              </Animated.View>
            )}
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, width: "100%", maxWidth: 480, alignSelf: "center" },
  wrap: { flex: 1 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 44 },
  back: { width: 44, height: 44, justifyContent: "center", marginLeft: -4 },
  pills: { flexDirection: "row", gap: 8 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 2,
  },
  pillText: { fontSize: 13, fontFamily: "Geologica_700Bold" },
  title: { fontSize: 32, lineHeight: 38, letterSpacing: -0.5, fontFamily: "Geologica_800ExtraBold", marginTop: 12 },
  statusRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2 },
  subtitle: { fontSize: 14, fontFamily: "Geologica_500Medium" },
  resetText: { fontSize: 13, fontFamily: "Geologica_600SemiBold", textDecorationLine: "underline" },

  textCard: { flex: 1, minHeight: 220, borderRadius: 22, borderWidth: 2, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, marginTop: 18 },
  fieldLabel: { fontSize: 10, letterSpacing: 1, fontFamily: "Geologica_800ExtraBold" },
  textRead: { fontSize: 16, lineHeight: 24, fontFamily: "Geologica_500Medium" },
  textInput: { flex: 1, fontSize: 16, lineHeight: 24, fontFamily: "Geologica_500Medium", marginTop: 8, padding: 0 },
  statsRow: { flexDirection: "row", alignItems: "center", marginTop: 10 },
  stat: { fontSize: 12, fontFamily: "Geologica_600SemiBold" },

  stageBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 52,
    borderRadius: 32,
    backgroundColor: GOLD,
    marginTop: 18,
  },
  stageText: { fontSize: 15, fontFamily: "Geologica_800ExtraBold", color: "#262628" },
  hint: { fontSize: 12, fontFamily: "Geologica_500Medium", textAlign: "center", marginTop: 10 },
});
