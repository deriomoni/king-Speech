import React, { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, { FadeIn, ZoomIn, ZoomOut } from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { useTheme } from "@/context/ThemeContext";
import type { Lang } from "@/context/LangContext";
import { warmupFonts } from "@/components/warmup/warmupTheme";
import { BEAT_MS } from "@/lib/beat";
import { syllableLabel, type SyllableSet } from "@/constants/voiceDrills";

const COUNT_FROM = 3;

/** «Рла-лра» / «У — И» → ["Рла", "лра"] / ["У", "И"]: one syllable per beat. */
const splitItem = (s: string) => s.split(/\s*[-—]\s*/).filter(Boolean);

/**
 * Rows of the current syllable set. Once `running`, a 3-2-1 countdown plays
 * over the beat, then the syllables appear and light up one at a time on the
 * beat. Pairs («Рла-лра») are shown together but lit syllable by syllable.
 * Sets play back to back and loop. Shared by the warm-up level and Get Ready.
 */
export default function SyllableBeatGrid({
  sets,
  running,
  lang,
  onSetChange,
  onGo,
}: {
  sets: SyllableSet[];
  running: boolean;
  lang: Lang;
  onSetChange?: (index: number) => void;
  /** the countdown is over and the syllables start */
  onGo?: () => void;
}) {
  const { theme } = useTheme();
  const [count, setCount] = useState(COUNT_FROM);
  const [setIdx, setSetIdx] = useState(0);
  const [step, setStep] = useState(0);
  const set = sets[setIdx];
  const go = running && count === 0;

  // Flat list of single syllables with their place in the grid.
  const steps = useMemo(() => {
    const out: { row: number; item: number; part: number }[] = [];
    set.rows.forEach((row, r) => row.forEach((it, i) => splitItem(it).forEach((_, p) => out.push({ row: r, item: i, part: p }))));
    return out;
  }, [set]);
  const cur = steps[step];
  const partsIn = cur ? splitItem(set.rows[cur.row][cur.item]).length : 1;
  const stepMs = BEAT_MS * Math.max(1, set.beatsPerItem / partsIn);

  // 3-2-1 before the syllables.
  useEffect(() => {
    if (!running || count === 0) return;
    const id = setTimeout(() => {
      const n = count - 1;
      setCount(n);
      if (n === 0) onGo?.();
      Haptics.selectionAsync().catch(() => {});
    }, 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, count]);

  // Syllable clock.
  useEffect(() => {
    if (!go) return;
    const id = setTimeout(() => {
      if (step < steps.length - 1) setStep(step + 1);
      else {
        const n = (setIdx + 1) % sets.length;
        setStep(0);
        setSetIdx(n);
        onSetChange?.(n);
      }
      Haptics.selectionAsync().catch(() => {});
    }, stepMs);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, step, setIdx, steps.length, stepMs, sets.length]);

  if (!running) return <View style={st.placeholder} />;

  if (!go) {
    return (
      <View style={st.placeholder}>
        <Animated.Text key={count} entering={ZoomIn.duration(260)} exiting={ZoomOut.duration(200)} style={[st.count, { color: theme.accent }]}>
          {count}
        </Animated.Text>
      </View>
    );
  }

  let k = -1;
  return (
    <Animated.View key={set.key} entering={FadeIn.duration(360)} style={st.grid}>
      {set.rows.map((row, r) => (
        <View key={`${set.key}-${r}`} style={st.row}>
          {row.map((it, i) => {
            const parts = splitItem(it);
            return (
              <View key={i} style={st.item}>
                {parts.map((syl, p) => {
                  k += 1;
                  const lit = k === step;
                  const past = k < step;
                  return (
                    <React.Fragment key={p}>
                      {p > 0 ? <Text style={[st.dash, { color: theme.text + "55" }]}>-</Text> : null}
                      {lit ? (
                        <Animated.View entering={ZoomIn.duration(160)} style={[st.chip, { backgroundColor: theme.accent }]}>
                          <Text style={[st.syl, { color: theme.accentText }]}>{syllableLabel(syl, lang)}</Text>
                        </Animated.View>
                      ) : (
                        <View style={st.chip}>
                          <Text style={[st.syl, { color: past ? theme.text + "55" : theme.text }]}>{syllableLabel(syl, lang)}</Text>
                        </View>
                      )}
                    </React.Fragment>
                  );
                })}
              </View>
            );
          })}
        </View>
      ))}
    </Animated.View>
  );
}

const st = StyleSheet.create({
  placeholder: { minHeight: 150, alignItems: "center", justifyContent: "center" },
  count: { fontFamily: warmupFonts.title, fontSize: 96, lineHeight: 110 },
  grid: { gap: 12, alignItems: "center" },
  row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: 8, rowGap: 6 },
  item: { flexDirection: "row", alignItems: "center" },
  dash: { fontFamily: warmupFonts.title, fontSize: 18, marginHorizontal: 1 },
  chip: { paddingHorizontal: 5, paddingVertical: 6, borderRadius: 12 },
  syl: { fontFamily: warmupFonts.title, fontSize: 18 },
});
