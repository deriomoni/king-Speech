// «Коридор» — the story-style quote curtain before a level (Figma 37:5228):
// a bar fills over the duration, a cream card with Oscar and a quote, and
// holding anywhere pauses the countdown.
//
// Shown before interview and tongue-twister levels, and on the way from the
// tongue twisters into Show Time. Plan rules (TestFlight report, Dec 2026):
//   • free — full length; this is where the corridor ad will go (TODO(ads));
//   • Royal / Emperor — twice as fast, and Settings can switch corridors off.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import Animated, { FadeOut } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import OscarMascot from "@/components/OscarMascot";
import { useTheme } from "@/context/ThemeContext";
import { pickLang, type Lang } from "@/context/LangContext";
import { useSettings } from "@/context/SettingsContext";
import { usePlan } from "@/lib/subscription";
import { rs } from "@/lib/responsive";

export type CorridorKind = "interview" | "tongue" | "showtime";

const BASE_MS = 3500;

const QUOTES: Record<CorridorKind, Record<Lang, [string, string]>> = {
  interview: {
    ru: ["Заговори, чтобы я тебя увидел.", "Сократ"],
    en: ["Speak, so that I may see you.", "Socrates"],
    kk: ["Сөйле, сені көрейін.", "Сократ"],
  },
  tongue: {
    ru: ["Кто ясно мыслит, тот ясно излагает.", "Никола Буало"],
    en: ["What is well conceived is clearly said.", "Nicolas Boileau"],
    kk: ["Анық ойлаған адам анық жеткізеді.", "Никола Буало"],
  },
  showtime: {
    ru: ["Все великие ораторы сначала были плохими ораторами.", "Ральф Уолдо Эмерсон"],
    en: ["All the great speakers were bad speakers at first.", "Ralph Waldo Emerson"],
    kk: ["Барлық ұлы шешендер алғашында нашар сөйлеген.", "Ральф Уолдо Эмерсон"],
  },
};

const OSCAR: Record<CorridorKind, "hi" | "happy"> = { interview: "hi", tongue: "happy", showtime: "happy" };

/**
 * Whether to show the corridor and for how long, from the plan and Settings.
 * `ready` is false while the plan is still loading from storage.
 */
export function useCorridor(): { ready: boolean; show: boolean; durationMs: number; paid: boolean } {
  const plan = usePlan();
  const { settings, isLoaded } = useSettings();
  const paid = plan === "royal" || plan === "emperor";
  return {
    ready: plan !== null && isLoaded,
    paid,
    show: !(paid && settings.hideCorridors),
    durationMs: paid ? BASE_MS / 2 : BASE_MS,
  };
}

export default function LevelCorridor({
  kind,
  lang,
  topPad,
  bottomPad,
  durationMs,
  onDone,
  onExit,
}: {
  kind: CorridorKind;
  lang: Lang;
  topPad: number;
  bottomPad: number;
  durationMs: number;
  onDone: () => void;
  onExit: () => void;
}) {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const [elapsed, setElapsed] = useState(0);
  const pausedRef = useRef(false);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const STEP = 50;
    const id = setInterval(() => {
      if (pausedRef.current) return;
      setElapsed((e) => {
        const next = e + STEP;
        if (next >= durationMs && !doneRef.current) {
          doneRef.current = true;
          setTimeout(() => onDoneRef.current(), 0);
        }
        return Math.min(next, durationMs);
      });
    }, STEP);
    return () => clearInterval(id);
  }, [durationMs]);

  const [quote, author] = QUOTES[kind][lang] ?? QUOTES[kind].ru;
  const progress = elapsed / durationMs;

  return (
    <View style={[st.corridor, { backgroundColor: theme.bg }]}>
      <Pressable
        style={st.corridorPress}
        onPressIn={() => { pausedRef.current = true; }}
        onPressOut={() => { pausedRef.current = false; }}
        accessibilityLabel={pickLang(lang, { ru: "Удерживай, чтобы поставить на паузу", en: "Hold to pause", kk: "Кідірту үшін басып тұрыңыз" })}
      >
        <View style={[st.storyTrack, { top: topPad - rs(9), backgroundColor: isDark ? "rgba(240,238,233,0.25)" : "rgba(38,38,40,0.15)" }]}>
          <View style={[st.storyFill, { width: `${progress * 100}%`, backgroundColor: theme.text }]} />
        </View>

        <Animated.View exiting={FadeOut.duration(420)} style={st.corridorCard}>
          <View style={st.corridorArt}>
            <OscarMascot emotion={OSCAR[kind]} size={rs(220)} tight />
          </View>
          <Text style={st.corridorQuote}>{quote}</Text>
          <Text style={st.corridorAuthor}>{`- ${author}`}</Text>
        </Animated.View>

        <Text style={[st.corridorHint, { bottom: bottomPad + rs(33), color: isDark ? "rgba(240,238,233,0.35)" : theme.textMuted }]}>
          {pickLang(lang, { ru: "Удерживай экран, чтобы поставить на паузу", en: "Hold the screen to pause", kk: "Кідірту үшін экранды басып тұрыңыз" })}
        </Text>
      </Pressable>

      <Pressable
        onPress={onExit}
        hitSlop={14}
        style={({ pressed }) => [st.corridorClose, { top: topPad + rs(10), opacity: pressed ? 0.6 : 1 }]}
        accessibilityRole="button"
        accessibilityLabel={pickLang(lang, { ru: "Выйти", en: "Exit", kk: "Шығу" })}
      >
        <Ionicons name="close" size={rs(22)} color={theme.text} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  // Outer plain View carries absolute fill + zIndex; layout animations live on
  // inner views only.
  corridor: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 200,
    elevation: 200,
  },
  corridorPress: { flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 80 },
  storyTrack: { position: "absolute", left: 16, right: 16, height: 3, borderRadius: 1.5, overflow: "hidden" },
  storyFill: { height: 3, borderRadius: 1.5 },
  corridorClose: { position: "absolute", right: 22, width: 24, height: 24, alignItems: "center", justifyContent: "center" },
  corridorCard: {
    width: 322,
    backgroundColor: "#F0EEE9",
    borderWidth: 2,
    borderColor: "#262628",
    borderRadius: 22,
    padding: 15,
    paddingBottom: 24,
  },
  corridorArt: { width: 288, height: 288, borderRadius: 22, backgroundColor: "#262628", alignItems: "center", justifyContent: "center" },
  corridorQuote: {
    fontFamily: "Geologica_900Black",
    fontSize: 24,
    lineHeight: 28.8,
    letterSpacing: -0.12,
    color: "#262628",
    marginTop: 18,
    paddingHorizontal: 4,
  },
  corridorAuthor: {
    fontFamily: "Geologica_700Bold",
    fontSize: 14,
    color: "rgba(38,38,40,0.55)",
    marginTop: 16,
    paddingHorizontal: 4,
  },
  corridorHint: { position: "absolute", left: 0, right: 0, textAlign: "center", fontFamily: "Geologica_600SemiBold", fontSize: 12 },
});
