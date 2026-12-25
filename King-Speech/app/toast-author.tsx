// «Авторский тост» (Show Time → Тосты → Авторский тост). The player names the
// occasion (or picks one from the catalogue), says whom the toast is for —
// one person, two or three (with names) or everyone — how long it may be and
// in what mood; Oscar (server/toastWriter.ts) writes it. The toast can be
// edited by hand, rewritten on request («сделай смешнее») or swapped for
// another version, and lands in the player's library (lib/authorToasts.ts).
// Royal is unlimited; the free plan gets FREE_AUTHOR_TOASTS written toasts.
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
  ActivityIndicator,
  BackHandler,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Animated, { Easing, FadeIn, FadeInDown, FadeOut } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "@/lib/haptics";
import { appAlert } from "@/lib/appAlert";
import { useLang, pickLang, type Lang } from "@/context/LangContext";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { playerYears } from "@/lib/audience";
import { playerGender } from "@/lib/gender";
import { PlayTriangleIcon } from "@/components/showtime/ShowTimeIcons";
import { rs } from "@/lib/responsive";
import { FREE_STUDIO_RUNS, useStudioTrials } from "@/lib/studioTrials";
import { toastsForAge } from "@/constants/toasts";
import {
  FREE_AUTHOR_TOASTS,
  consumeAuthorToast,
  getAuthorToast,
  newToastId,
  requestToast,
  saveAuthorToast,
  useAuthorToastQuota,
  type AuthorToast,
  type ToastAudience,
  type ToastMood,
} from "@/lib/authorToasts";

const GOLD = "#FFD857";
const INK = "#262628";
const MIN_MIN = 0.5;
const MAX_MIN = 5;

function minutesLabel(m: number, lang: Lang) {
  if (m < 1) return pickLang(lang, { ru: "30 сек", en: "30 sec", kk: "30 сек" });
  const n = Number.isInteger(m) ? String(m) : String(m).replace(".", lang === "en" ? "." : ",");
  return pickLang(lang, { ru: `${n} мин`, en: `${n} min`, kk: `${n} мин` });
}

/** Duration slider: 30 seconds to 5 minutes, half-minute steps. */
function DurationSlider({ value, onChange, color, track }: { value: number; onChange: (v: number) => void; color: string; track: string }) {
  const width = useRef(0);
  const steps = (MAX_MIN - MIN_MIN) / 0.5;
  const pick = (x: number) => {
    if (!width.current) return;
    const t = Math.min(1, Math.max(0, x / width.current));
    const v = MIN_MIN + Math.round(t * steps) * 0.5;
    if (v !== value) {
      Haptics.selectionAsync().catch(() => {});
      onChange(v);
    }
  };
  const t = (value - MIN_MIN) / (MAX_MIN - MIN_MIN);
  return (
    <View
      onLayout={(e) => (width.current = e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
      onResponderMove={(e) => pick(e.nativeEvent.locationX)}
      style={s.sliderHit}
      accessibilityRole="adjustable"
    >
      <View pointerEvents="none" style={[s.sliderTrack, { backgroundColor: track }]}>
        <View style={[s.sliderFill, { width: `${t * 100}%`, backgroundColor: color }]} />
      </View>
      <View pointerEvents="none" style={[s.sliderThumb, { left: `${t * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

type PillProps = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
  loading?: boolean;
  /** a round icon button; the label stays for screen readers */
  iconOnly?: boolean;
  card: string;
  stroke: string;
  text: string;
};

function Pill({ icon, label, onPress, primary, disabled, loading, iconOnly, card, stroke, text }: PillProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        s.pill,
        iconOnly && s.pillRound,
        primary ? { backgroundColor: GOLD, borderColor: GOLD } : { backgroundColor: card, borderColor: stroke },
        { opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={text} /> : <Ionicons name={icon} size={rs(15)} color={primary ? INK : text} />}
      {iconOnly ? null : (
        <Text style={[s.pillText, { color: primary ? INK : text }]} numberOfLines={1}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export default function ToastAuthorScreen() {
  const insets = useSafeAreaInsets();
  const { lang } = useLang();
  const tr = (ru: string, en: string, kk: string) => pickLang(lang, { ru, en, kk });
  const { theme: c } = useTheme();
  const isDark = c.mode === "dark";
  const { user } = useAuth();
  const years = playerYears(user);
  const { id: openId } = useLocalSearchParams<{ id?: string }>();

  const stroke = isDark ? "rgba(240,238,233,0.06)" : "rgba(38,38,40,0.08)";
  const soft = isDark ? "rgba(240,238,233,0.10)" : "rgba(38,38,40,0.08)";
  const topPad = Platform.OS === "web" ? rs(54) : insets.top;
  const bottomPad = Platform.OS === "web" ? rs(34) : insets.bottom;

  // ── the order ──
  const [occasion, setOccasion] = useState("");
  const [audience, setAudience] = useState<ToastAudience>("one");
  const [names, setNames] = useState<string[]>([""]);
  const [minutes, setMinutes] = useState(1);
  const [mood, setMood] = useState<ToastMood>("warm");

  // ── the toast ──
  const [toast, setToast] = useState<AuthorToast | null>(null);
  const [busy, setBusy] = useState<null | "write" | "fix" | "other">(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [ask, setAsk] = useState("");
  const [kbOpen, setKbOpen] = useState(false);
  const inputRef = useRef<any>(null);

  const quota = useAuthorToastQuota();
  const trials = useStudioTrials();

  // a saved toast opened from the library
  useEffect(() => {
    if (!openId) return;
    getAuthorToast(openId).then((t) => {
      if (!t) return;
      setToast(t);
      setOccasion(t.occasion);
      setAudience(t.audience);
      setNames(t.names.length ? t.names : [""]);
      setMinutes(t.minutes);
      setMood(t.mood);
    });
  }, [openId]);

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setKbOpen(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setKbOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const catalogue = useMemo(() => toastsForAge(years).map((sc) => pickLang(lang, sc.title)), [years, lang]);

  const MOODS: { id: ToastMood; icon: React.ComponentProps<typeof Ionicons>["name"]; label: string }[] = [
    { id: "playful", icon: "happy", label: tr("С юмором", "Funny", "Әзілмен") },
    { id: "warm", icon: "heart", label: tr("Тёплый", "Warm", "Жылы") },
    { id: "solemn", icon: "sparkles", label: tr("Торжественный", "Solemn", "Салтанатты") },
    { id: "reserved", icon: "briefcase", label: tr("Сдержанный", "Reserved", "Ұстамды") },
  ];
  const AUDIENCES: { id: ToastAudience; label: string }[] = [
    { id: "one", label: tr("Одному", "One person", "Бір адамға") },
    { id: "two", label: tr("2–3 людям", "2–3 people", "2–3 адамға") },
    { id: "many", label: tr("Всем гостям", "Everyone", "Барлығына") },
  ];

  const pickAudience = (a: ToastAudience) => {
    Haptics.selectionAsync().catch(() => {});
    setAudience(a);
    setNames((prev) => (a === "one" ? [prev[0] ?? ""] : a === "two" ? (prev.length >= 2 ? prev.slice(0, 3) : [prev[0] ?? "", ""]) : prev));
  };

  const outOfToasts = () =>
    appAlert(
      tr("Бесплатные тосты закончились", "Free toasts used up", "Тегін тосттар бітті"),
      tr(
        `Без подписки Оскар пишет ${FREE_AUTHOR_TOASTS} тостов. С Королевской подпиской — без ограничений.`,
        `Without a plan Oscar writes ${FREE_AUTHOR_TOASTS} toasts. Royal is unlimited.`,
        `Жазылымсыз Оскар ${FREE_AUTHOR_TOASTS} тост жазады. Патша жазылымымен — шектеусіз.`,
      ),
      [
        { text: tr("Не сейчас", "Not now", "Қазір емес"), style: "cancel" },
        { text: tr("Оформить подписку", "Get a plan", "Жазылымды рәсімдеу"), onPress: () => router.push("/subscription") },
      ],
    );

  /** write a new toast, rewrite the current one on request, or write another version */
  const write = async (kind: "write" | "fix" | "other") => {
    if (busy) return;
    if (!quota.canWrite) return outOfToasts();
    const occ = occasion.trim();
    if (occ.length < 2) return;
    const req = kind === "fix" ? ask.trim() : "";
    if (kind === "fix" && !req) return;
    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setBusy(kind);
    const cleanNames = audience === "many" ? [] : names.map((n) => n.trim()).filter(Boolean);
    const params = { occasion: occ, audience, names: cleanNames, minutes, mood };
    try {
      const current = editing ? draft : toast?.text;
      const out = await requestToast({
        ...params,
        lang,
        age: years,
        gender: playerGender(),
        ...(kind !== "write" && current ? { previous: current, request: req || undefined } : {}),
      });
      if (!quota.unlimited) await consumeAuthorToast();
      const now = Date.now();
      const next: AuthorToast = {
        ...params,
        id: kind === "write" || !toast ? newToastId() : toast.id,
        lang,
        title: out.title,
        text: out.text,
        createdAt: toast && kind !== "write" ? toast.createdAt : now,
        updatedAt: now,
      };
      await saveAuthorToast(next);
      setToast(next);
      setEditing(false);
      setAsk("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      console.warn("[toast] write failed:", e);
      appAlert(
        tr("Оскар не дописал тост", "Oscar couldn't finish the toast", "Оскар тостты жазып бітірмеді"),
        tr("Проверь интернет и попробуй ещё раз. Попытка не списана.", "Check your connection and try again. It wasn't counted.", "Интернетті тексеріп, қайталап көріңіз. Әрекет есептелмеді."),
      );
    } finally {
      setBusy(null);
    }
  };

  // ── manual edit ──
  const startEdit = () => {
    if (!toast) return;
    Haptics.selectionAsync().catch(() => {});
    setDraft(toast.text);
    setEditing(true);
    setTimeout(() => inputRef.current?.focus(), 250);
  };
  const commitEdit = (): string => {
    if (!toast) return "";
    const text = draft.trim();
    setEditing(false);
    Keyboard.dismiss();
    if (!text || text === toast.text) return toast.text;
    const next = { ...toast, text, updatedAt: Date.now() };
    setToast(next);
    saveAuthorToast(next);
    return text;
  };

  const onSaveEdit = () => {
    commitEdit();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const goBack = () => {
    if (editing) return void commitEdit();
    if (toast && !openId) {
      // back from a fresh toast → the order form, to tweak and write again
      setToast(null);
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/toasts");
  };

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (!editing) return false;
        commitEdit();
        return true;
      });
      return () => sub.remove();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editing, draft, toast]),
  );

  const goOnStage = () => {
    if (!toast) return;
    const stageText = editing ? commitEdit() : toast.text;
    if (!trials.canRun) {
      appAlert(
        tr("Пробные выходы закончились", "Trial runs used up", "Сынақ шығулар бітті"),
        tr(
          `Бесплатно доступно ${FREE_STUDIO_RUNS} выхода на сцену со своим текстом. С Королевской подпиской — без ограничений.`,
          `The free plan includes ${FREE_STUDIO_RUNS} stage runs with your own text. Royal is unlimited.`,
          `Тегін нұсқада өз мәтініңізбен сахнаға ${FREE_STUDIO_RUNS} рет шығуға болады. Патша жазылымымен — шектеусіз.`,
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
        title: `${tr("Тост", "Toast", "Тост")} · ${toast.title}`,
        text: stageText,
        category: "",
        // the score screen comes back to this toast (showtime-playback)
        draftId: `toast:author-${toast.id}`,
      },
    });
  };

  const quotaLine =
    quota.loaded && !quota.unlimited
      ? tr(
          `Бесплатных тостов: ${quota.left} из ${FREE_AUTHOR_TOASTS}`,
          `Free toasts left: ${quota.left} of ${FREE_AUTHOR_TOASTS}`,
          `Тегін тосттар: ${quota.left} / ${FREE_AUTHOR_TOASTS}`,
        )
      : null;

  const chip = (label: string, on: boolean, onPress: () => void, icon?: React.ComponentProps<typeof Ionicons>["name"]) => (
    <Pressable
      key={label}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={({ pressed }) => [
        s.chip,
        on ? { backgroundColor: c.text, borderColor: c.text } : { backgroundColor: c.card, borderColor: stroke },
        { transform: [{ scale: pressed ? 0.96 : 1 }] },
      ]}
    >
      {icon ? <Ionicons name={icon} size={rs(15)} color={on ? c.bg : c.text} /> : null}
      <Text style={[s.chipText, { color: on ? c.bg : c.text }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );

  // ═════════════════════════════ the order form ═════════════════════════════
  if (!toast) {
    const canWrite = occasion.trim().length >= 2 && !busy;
    return (
      <View style={[s.container, { backgroundColor: c.bg }]}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[s.content, { paddingTop: topPad + rs(8), paddingBottom: bottomPad + rs(32) }]}
          >
            <View style={s.topRow}>
              <Pressable onPress={goBack} hitSlop={12} style={s.back} accessibilityRole="button">
                <Ionicons name="chevron-back" size={rs(26)} color={c.text} />
              </Pressable>
            </View>

            <Animated.View entering={FadeInDown.duration(380).easing(Easing.out(Easing.cubic))}>
              <Text style={[s.title, { color: c.text }]}>{tr("Авторский тост", "Your own toast", "Авторлық тост")}</Text>
              <Text style={[s.subtitle, { color: c.textMuted }]}>
                {tr("Оскар напишет тост под твой праздник", "Oscar writes a toast for your occasion", "Оскар сіздің мерекеңізге тост жазады")}
              </Text>
            </Animated.View>

            {/* 1 · the occasion */}
            <Animated.View entering={FadeInDown.duration(380).delay(60)}>
              <Text style={[s.section, { color: c.textMuted }]}>{tr("ПРАЗДНИК", "OCCASION", "МЕРЕКЕ")}</Text>
              <View style={[s.field, { backgroundColor: c.card, borderColor: occasion.trim() ? GOLD : stroke }]}>
                <TextInput
                  value={occasion}
                  onChangeText={setOccasion}
                  maxLength={120}
                  placeholder={tr("Например: юбилей бабушки, 70 лет", "E.g. grandma's 70th birthday", "Мысалы: әжемнің 70 жасқа толуы")}
                  placeholderTextColor={c.textMuted}
                  selectionColor={GOLD}
                  cursorColor={GOLD}
                  style={[s.fieldInput, { color: c.text }, Platform.OS === "web" && ({ outlineStyle: "none" } as any)]}
                />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={s.chipsScroll} contentContainerStyle={s.chipsRow}>
                {catalogue.map((title) => chip(title, occasion.trim() === title, () => {
                  Haptics.selectionAsync().catch(() => {});
                  setOccasion(title);
                }))}
              </ScrollView>
            </Animated.View>

            {/* 2 · for whom */}
            <Animated.View entering={FadeInDown.duration(380).delay(120)}>
              <Text style={[s.section, { color: c.textMuted }]}>{tr("КОМУ", "FOR WHOM", "КІМГЕ")}</Text>
              <View style={[s.segment, { backgroundColor: c.card, borderColor: stroke }]}>
                {AUDIENCES.map((a) => {
                  const on = audience === a.id;
                  return (
                    <Pressable key={a.id} onPress={() => pickAudience(a.id)} style={[s.segItem, on && { backgroundColor: c.text }]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                      <Text style={[s.segText, { color: on ? c.bg : c.text }]} numberOfLines={1}>
                        {a.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {audience === "many" ? (
                <Text style={[s.note, { color: c.textMuted }]}>
                  {tr("Тост будет общим — без имён, для всех гостей.", "A general toast — no names, for everyone.", "Жалпы тост — есімсіз, барлық қонақтарға.")}
                </Text>
              ) : (
                <View style={{ gap: rs(8), marginTop: rs(10) }}>
                  {names.map((n, i) => (
                    <View key={i} style={[s.field, s.nameField, { backgroundColor: c.card, borderColor: stroke }]}>
                      <Ionicons name="person" size={rs(16)} color={c.textMuted} />
                      <TextInput
                        value={n}
                        onChangeText={(v) => setNames((prev) => prev.map((x, j) => (j === i ? v : x)))}
                        maxLength={40}
                        placeholder={audience === "one" ? tr("Имя (необязательно)", "Name (optional)", "Есімі (міндетті емес)") : tr(`Имя ${i + 1}`, `Name ${i + 1}`, `${i + 1}-есім`)}
                        placeholderTextColor={c.textMuted}
                        selectionColor={GOLD}
                        cursorColor={GOLD}
                        style={[s.fieldInput, { flex: 1, color: c.text }, Platform.OS === "web" && ({ outlineStyle: "none" } as any)]}
                      />
                      {audience === "two" && names.length > 2 && i === names.length - 1 ? (
                        <Pressable onPress={() => setNames((p) => p.slice(0, -1))} hitSlop={10} accessibilityLabel={tr("Убрать", "Remove", "Алып тастау")}>
                          <Ionicons name="close-circle" size={rs(18)} color={c.textMuted} />
                        </Pressable>
                      ) : null}
                    </View>
                  ))}
                  {audience === "two" && names.length < 3 ? (
                    <Pressable onPress={() => setNames((p) => [...p, ""])} hitSlop={8} style={s.addName} accessibilityRole="button">
                      <Ionicons name="add-circle" size={rs(18)} color={c.text} />
                      <Text style={[s.addNameText, { color: c.text }]}>{tr("Добавить третье имя", "Add a third name", "Үшінші есімді қосу")}</Text>
                    </Pressable>
                  ) : null}
                </View>
              )}
            </Animated.View>

            {/* 3 · how long */}
            <Animated.View entering={FadeInDown.duration(380).delay(180)}>
              <View style={s.sectionRow}>
                <Text style={[s.section, { color: c.textMuted }]}>{tr("ДЛИТЕЛЬНОСТЬ", "LENGTH", "ҰЗАҚТЫҒЫ")}</Text>
                <Text style={[s.sectionValue, { color: c.text }]}>{minutesLabel(minutes, lang)}</Text>
              </View>
              <View style={[s.sliderCard, { backgroundColor: c.card, borderColor: stroke }]}>
                <DurationSlider value={minutes} onChange={setMinutes} color={GOLD} track={soft} />
                <View style={s.sliderLabels}>
                  <Text style={[s.sliderLabel, { color: c.textMuted }]}>{tr("Коротко", "Short", "Қысқа")}</Text>
                  <Text style={[s.sliderLabel, { color: c.textMuted }]}>{tr("Целая речь", "A full speech", "Толық сөз")}</Text>
                </View>
              </View>
            </Animated.View>

            {/* 4 · mood */}
            <Animated.View entering={FadeInDown.duration(380).delay(240)}>
              <Text style={[s.section, { color: c.textMuted }]}>{tr("НАСТРОЕНИЕ", "MOOD", "КӨҢІЛ-КҮЙ")}</Text>
              <View style={s.moodGrid}>
                {MOODS.map((m) =>
                  chip(m.label, mood === m.id, () => {
                    Haptics.selectionAsync().catch(() => {});
                    setMood(m.id);
                  }, m.icon),
                )}
              </View>
            </Animated.View>

            <Animated.View entering={FadeInDown.duration(380).delay(300)}>
              <Pressable
                onPress={() => write("write")}
                disabled={!canWrite}
                style={({ pressed }) => [s.stageBtn, !canWrite && !busy && { backgroundColor: soft }, { transform: [{ translateY: pressed ? 2 : 0 }] }]}
                accessibilityRole="button"
              >
                {busy ? <ActivityIndicator color={INK} /> : <Ionicons name="sparkles" size={rs(18)} color={canWrite ? INK : c.textMuted} />}
                <Text style={[s.stageText, !canWrite && !busy && { color: c.textMuted }]}>{busy ? tr("Оскар пишет тост…", "Oscar is writing…", "Оскар тост жазып жатыр…") : tr("Написать тост", "Write the toast", "Тост жазу")}</Text>
              </Pressable>
              {quotaLine ? <Text style={[s.hint, { color: c.textMuted }]}>{quotaLine}</Text> : null}
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  // ═══════════════════════════════ the toast ════════════════════════════════
  const moodLabel = MOODS.find((m) => m.id === toast.mood)?.label ?? "";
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
                  <Pill icon="bookmark" label={tr("Сохранить", "Save", "Сақтау")} onPress={onSaveEdit} primary card={c.card} stroke={stroke} text={c.text} />
                </Animated.View>
              ) : (
                <Animated.View key="read" entering={FadeIn.duration(200)} style={s.pills}>
                  <Pill icon="shuffle" label={tr("Другой вариант", "Another one", "Басқа нұсқа")} onPress={() => write("other")} disabled={!!busy} loading={busy === "other"} card={c.card} stroke={stroke} text={c.text} />
                  <Pill icon="create-outline" iconOnly label={tr("Редактировать", "Edit", "Өңдеу")} onPress={startEdit} disabled={!!busy} card={c.card} stroke={stroke} text={c.text} />
                </Animated.View>
              )}
            </View>

            <Text style={[s.title, { color: c.text }]} numberOfLines={2}>
              {toast.title}
            </Text>
            <Text style={[s.subtitle, { color: c.textMuted }]} numberOfLines={1}>
              {[toast.occasion, moodLabel, minutesLabel(toast.minutes, lang)].join(" · ")}
            </Text>

            <View style={[s.textCard, { backgroundColor: c.card, borderColor: editing ? GOLD : stroke }]}>
              <View style={s.cardHead}>
                <Text style={[s.fieldLabel, { color: c.textMuted }]}>{tr("ТЕКСТ ТОСТА", "TOAST TEXT", "ТОСТ МӘТІНІ")}</Text>
                <View style={s.savedTag}>
                  <Ionicons name="bookmark" size={rs(11)} color={c.textMuted} />
                  <Text style={[s.fieldLabel, { color: c.textMuted }]}>{tr("В БИБЛИОТЕКЕ", "IN YOUR LIBRARY", "КІТАПХАНАДА")}</Text>
                </View>
              </View>
              {editing ? (
                <TextInput
                  ref={inputRef}
                  value={draft}
                  onChangeText={setDraft}
                  multiline
                  textAlignVertical="top"
                  selectionColor={GOLD}
                  cursorColor={GOLD}
                  style={[s.textInput, { color: c.text }, Platform.OS === "web" && ({ outlineStyle: "none" } as any)]}
                />
              ) : busy ? (
                <View style={s.writing}>
                  <ActivityIndicator color={c.text} />
                  <Text style={[s.note, { color: c.textMuted, marginTop: rs(10) }]}>{tr("Оскар переписывает тост…", "Oscar is rewriting the toast…", "Оскар тостты қайта жазып жатыр…")}</Text>
                </View>
              ) : (
                <ScrollView style={{ flex: 1, marginTop: 8 }} showsVerticalScrollIndicator={false}>
                  <Animated.Text key={toast.updatedAt} entering={FadeIn.duration(320)} style={[s.textRead, { color: c.text }]}>
                    {toast.text}
                  </Animated.Text>
                </ScrollView>
              )}
            </View>

            {!editing && (
              <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)}>
                {/* ask Oscar to change something specific */}
                <View style={[s.askRow, { backgroundColor: c.card, borderColor: ask.trim() ? GOLD : stroke }]}>
                  <TextInput
                    value={ask}
                    onChangeText={setAsk}
                    maxLength={400}
                    editable={!busy}
                    placeholder={tr("Что изменить? Например: добавь про нашу поездку", "What to change? E.g. mention our trip", "Не өзгерту керек? Мысалы: саяхатымызды қос")}
                    placeholderTextColor={c.textMuted}
                    selectionColor={GOLD}
                    cursorColor={GOLD}
                    returnKeyType="send"
                    onSubmitEditing={() => write("fix")}
                    style={[s.askInput, { color: c.text }, Platform.OS === "web" && ({ outlineStyle: "none" } as any)]}
                  />
                  <Pressable
                    onPress={() => write("fix")}
                    disabled={!ask.trim() || !!busy}
                    style={[s.askSend, { backgroundColor: ask.trim() ? GOLD : soft }]}
                    accessibilityRole="button"
                    accessibilityLabel={tr("Попросить Оскара", "Ask Oscar", "Оскардан сұрау")}
                  >
                    {busy === "fix" ? <ActivityIndicator size="small" color={INK} /> : <Ionicons name="arrow-up" size={rs(18)} color={ask.trim() ? INK : c.textMuted} />}
                  </Pressable>
                </View>

                {!kbOpen && (
                  <>
                    <Pressable onPress={goOnStage} disabled={!!busy} style={({ pressed }) => [s.stageBtn, { opacity: busy ? 0.45 : pressed ? 0.85 : 1 }]} accessibilityRole="button">
                      <PlayTriangleIcon color={INK} scale={0.85} />
                      <Text style={s.stageText} numberOfLines={1}>
                        {tr("Выйти на сцену", "Go on stage", "Сахнаға шығу")}
                      </Text>
                    </Pressable>
                    <Text style={[s.hint, { color: c.textMuted }]}>
                      {quotaLine ??
                        (trials.loaded && !trials.unlimited
                          ? tr(`Пробных выходов: ${trials.left} из ${FREE_STUDIO_RUNS}`, `Trial runs left: ${trials.left} of ${FREE_STUDIO_RUNS}`, `Сынақ шығулар: ${trials.left} / ${FREE_STUDIO_RUNS}`)
                          : tr("Зачитай тост перед залом", "Read the toast to the audience", "Тостты зал алдында оқыңыз"))}
                    </Text>
                  </>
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
  title: { fontSize: 32, lineHeight: 38, letterSpacing: -0.5, fontFamily: "Geologica_800ExtraBold", marginTop: 12 },
  subtitle: { fontSize: 14, fontFamily: "Geologica_500Medium", marginTop: 2 },

  section: { fontSize: 11, letterSpacing: 1, fontFamily: "Geologica_800ExtraBold", marginTop: 26, marginBottom: 10 },
  sectionRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  sectionValue: { fontSize: 15, fontFamily: "Geologica_800ExtraBold" },
  note: { fontSize: 13, fontFamily: "Geologica_500Medium", marginTop: 10, textAlign: "center" },

  field: { borderRadius: 18, borderWidth: 2, paddingHorizontal: 16, minHeight: 52, justifyContent: "center" },
  nameField: { flexDirection: "row", alignItems: "center", gap: 10 },
  fieldInput: { fontSize: 16, fontFamily: "Geologica_600SemiBold", paddingVertical: 12 },
  addName: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingVertical: 4 },
  addNameText: { fontSize: 14, fontFamily: "Geologica_700Bold" },

  chipsScroll: { marginTop: 10, marginHorizontal: -20 },
  chipsRow: { gap: 8, paddingHorizontal: 20 },
  chip: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 2 },
  chipText: { fontSize: 14, fontFamily: "Geologica_700Bold" },

  segment: { flexDirection: "row", borderRadius: 22, borderWidth: 2, padding: 4 },
  segItem: { flex: 1, height: 40, borderRadius: 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  segText: { fontSize: 14, fontFamily: "Geologica_700Bold" },

  sliderCard: { borderRadius: 22, borderWidth: 2, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 12 },
  sliderHit: { height: 40, justifyContent: "center" },
  sliderTrack: { height: 8, borderRadius: 4, overflow: "hidden" },
  sliderFill: { height: 8, borderRadius: 4 },
  sliderThumb: { position: "absolute", width: 26, height: 26, borderRadius: 13, marginLeft: -13, top: 7, borderWidth: 4, borderColor: "#FFFFFF" },
  sliderLabels: { flexDirection: "row", justifyContent: "space-between" },
  sliderLabel: { fontSize: 12, fontFamily: "Geologica_600SemiBold" },

  moodGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },

  pills: { flexDirection: "row", gap: 8 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 2 },
  pillRound: { width: 36, paddingHorizontal: 0, justifyContent: "center" },
  pillText: { fontSize: 13, fontFamily: "Geologica_700Bold" },

  textCard: { flex: 1, minHeight: 200, borderRadius: 22, borderWidth: 2, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, marginTop: 18 },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  savedTag: { flexDirection: "row", alignItems: "center", gap: 4 },
  fieldLabel: { fontSize: 10, letterSpacing: 1, fontFamily: "Geologica_800ExtraBold" },
  textRead: { fontSize: 16, lineHeight: 24, fontFamily: "Geologica_500Medium" },
  textInput: { flex: 1, fontSize: 16, lineHeight: 24, fontFamily: "Geologica_500Medium", marginTop: 8, padding: 0 },
  writing: { flex: 1, alignItems: "center", justifyContent: "center" },

  askRow: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 26, borderWidth: 2, paddingLeft: 16, paddingRight: 6, marginTop: 12, minHeight: 52 },
  askInput: { flex: 1, fontSize: 14, fontFamily: "Geologica_500Medium", paddingVertical: 10 },
  askSend: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },

  stageBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 52, borderRadius: 32, backgroundColor: GOLD, marginTop: 14 },
  stageText: { fontSize: 15, fontFamily: "Geologica_800ExtraBold", color: INK },
  hint: { fontSize: 12, fontFamily: "Geologica_500Medium", textAlign: "center", marginTop: 10 },
});
