import React, { useCallback, useRef, useState } from "react";
import { View, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import BreathingExerciseView from "@/components/warmup/BreathingExerciseView";
import MouthExerciseView from "@/components/warmup/MouthExerciseView";
import VoiceDrillView from "@/components/warmup/VoiceDrillView";
import SyllableDrillView from "@/components/warmup/SyllableDrillView";
import { syllableTaskForModule, voiceDrillsForModule } from "@/constants/voiceDrills";
import { getNormalizedWarmup } from "@/constants/contentLoader";
import type { WarmupScoreResult } from "@/services/warmupScoring";
import { warmupFonts, warmupTheme } from "@/components/warmup/warmupTheme";
import { getPathColors } from "@/constants/pathPalette";
import { useAppColors } from "@/hooks/useAppColors";
import { useTheme } from "@/context/ThemeContext";
import { useLang, pickLang } from "@/context/LangContext";
import MannersQuiz from "@/components/manners/MannersQuiz";
import { mannersForModule } from "@/constants/mannersData";
import MannersMark from "@/components/manners/MannersMark";
import { rs } from "@/lib/responsive";

export interface WarmupCompletePayload {
  scores: number[];
  durationSec: number;
  pitchResult: WarmupScoreResult | null;
}

// Three tasks: (1) breathing warm-up, (2) mouth/articulation exercise,
// (3) «Королевские манеры» — MANNERS_PER_WARMUP etiquette situation questions
// (the etiquette mode woven into the Path). The old pitch game needed a native pitch-detection module
// (unavailable in Expo Go and flaky in general), so it was replaced by the
// breathing drill.
// Dec 2026: + (3) «Голос» (мычок + a curve drill: зевок / сирена / вздох) and
// (4) syllables on the beat (каша во рту / зоны артикуляции), manners is 5th.
type Step = "breathing" | "mouth" | "voice" | "syllables" | "manners";
const STEP_COUNT = 5;

const MANNERS_PER_WARMUP = 4;

interface Props {
  moduleId: number;
  topPad: number;
  onTaskComplete: (taskNumber: number, score: number) => void;
  onAllComplete: (payload: WarmupCompletePayload) => void;
}

export default function WarmupLevelView({
  moduleId,
  topPad,
  onTaskComplete,
  onAllComplete,
}: Props) {
  const { lang } = useLang();
  // Localized warm-up texts (kk via getLocalizedWarmup; EN currently falls back to RU).
  const data = getNormalizedWarmup(moduleId, lang);
  // RU exercise name — key for MouthExerciseView's per-exercise copy.
  const mouthInfoKey = lang === "ru" ? undefined : getNormalizedWarmup(moduleId)?.task2_mouth.name;
  const { colors } = useAppColors();
  const { theme } = useTheme();
  // Background follows the app theme (light in light mode, dark in dark mode);
  // the module hue is used only as a small accent.
  const pal = getPathColors(moduleId, true);
  const moduleColor = pal.brick;

  const [step, setStep] = useState<Step>("breathing");
  // «Задание N из 5» card shown for 450 ms between tasks.
  const [transitionTo, setTransitionTo] = useState<number | null>(null);
  const goTo = useCallback((next: Step, n: number) => {
    setTransitionTo(n);
    setTimeout(() => {
      setTransitionTo(null);
      setStep(next);
    }, 450);
  }, []);
  const voiceDrills = React.useMemo(() => voiceDrillsForModule(moduleId), [moduleId]);
  const syllableTask = React.useMemo(() => syllableTaskForModule(moduleId), [moduleId]);
  const levelStartRef = useRef(Date.now());
  const scoresRef = useRef<number[]>([]);

  const finishAll = useCallback(
    (extraScore?: number) => {
      const finalScores = extraScore != null ? [...scoresRef.current, extraScore] : scoresRef.current;
      onAllComplete({
        scores: finalScores,
        durationSec: Math.max(1, Math.floor((Date.now() - levelStartRef.current) / 1000)),
        pitchResult: null,
      });
    },
    [onAllComplete],
  );

  const handleBreathingDone = useCallback(() => {
    scoresRef.current = [10];
    onTaskComplete(1, 10);
    if (!data) {
      finishAll();
      return;
    }
    goTo("mouth", 2);
  }, [onTaskComplete, data, finishAll, goTo]);

  const handleMouthComplete = useCallback(() => {
    onTaskComplete(2, 10);
    scoresRef.current = [...scoresRef.current, 10];
    goTo("voice", 3);
  }, [onTaskComplete, goTo]);

  const insets = useSafeAreaInsets();
  // Four etiquette situations per warm-up (fixed per module, all different).
  const mannersRules = React.useMemo(() => mannersForModule(moduleId, MANNERS_PER_WARMUP), [moduleId]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {transitionTo === null && step === "breathing" && (
        <BreathingExerciseView
          topPad={topPad}
          moduleColor={moduleColor}
          onComplete={handleBreathingDone}
          onBack={() => router.back()}
        />
      )}

      {transitionTo !== null && (
        <View style={[styles.transition, { paddingTop: topPad, backgroundColor: colors.background }]}>
          <Text style={[styles.transitionText, { color: theme.accentInk }]}>
            {pickLang(lang, {
              ru: `Задание ${transitionTo} из ${STEP_COUNT}`,
              en: `Task ${transitionTo} of ${STEP_COUNT}`,
              kk: `Тапсырма ${transitionTo}/${STEP_COUNT}`,
            })}
          </Text>
        </View>
      )}

      {transitionTo === null && step === "mouth" && data && (
        <MouthExerciseView
          exercise={data.task2_mouth}
          infoKey={mouthInfoKey}
          topPad={topPad}
          onComplete={handleMouthComplete}
          onBack={() => setStep("breathing")}
        />
      )}

      {transitionTo === null && step === "voice" && (
        <VoiceDrillView
          drills={voiceDrills}
          topPad={topPad}
          onComplete={() => goTo("syllables", 4)}
          onBack={() => setStep("mouth")}
        />
      )}

      {transitionTo === null && step === "syllables" && (
        <SyllableDrillView
          task={syllableTask}
          topPad={topPad}
          onComplete={() => goTo("manners", 5)}
          onBack={() => setStep("voice")}
        />
      )}

      {transitionTo === null && step === "manners" && (
        <View style={{ flex: 1, paddingTop: topPad }}>
          <View style={styles.mannersHead}>
            <MannersMark height={rs(22)} color={theme.accentInk} />
            <Text style={[styles.mannersKicker, { color: theme.accentInk }]}>
              {pickLang(lang, { ru: "Королевские манеры", en: "Royal manners", kk: "Корольдік әдеп" })}
            </Text>
          </View>
          <MannersQuiz
            embedded
            rules={mannersRules}
            lang={lang}
            bottomPad={insets.bottom}
            finishLabel={pickLang(lang, { ru: "Завершить уровень", en: "Finish the level", kk: "Деңгейді аяқтау" })}
            onFinish={() => finishAll()}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: warmupTheme.bg },
  transition: {
    flex: 1,
    backgroundColor: warmupTheme.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  mannersHead: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 22, paddingTop: 14 },
  mannersKicker: { fontFamily: warmupFonts.title, fontSize: 15 },
  transitionText: {
    fontFamily: warmupFonts.title,
    fontSize: 24,
    letterSpacing: -0.12,
  },
});
