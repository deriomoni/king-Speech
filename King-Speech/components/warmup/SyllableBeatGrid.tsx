import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, { FadeIn, ZoomIn, ZoomOut } from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { useTheme } from "@/context/ThemeContext";
import { pickLang, type Lang } from "@/context/LangContext";
import { warmupFonts } from "@/components/warmup/warmupTheme";
import { BEAT_MS } from "@/lib/beat";
import { SPEED_STEP, syllableLabel, type SyllableSet } from "@/constants/voiceDrills";

const COUNT_FROM = 3;

/**
 * Rows of the current syllable set. Once `running`, a 3-2-1 countdown plays
 * over the beat, then the syllables appear and the item to say lights up on
 * the beat (one item per `beatsPerItem` beats). Sets play back to back and
 * loop; with `speedUp` the second and later passes go a little faster, and
 * `boost` (the «Ускорить» button) multiplies the tempo. `onRate` lets the
 * parent speed the beat audio up to match.
 * Shared by the warm-up level and Get Ready.
 */
export default function SyllableBeatGrid({
  sets,
  running,
  lang,
  speedUp = false,
  boost = 1,
  onSetChange,
  onGo,
  onRate,
}: {
  sets: SyllableSet[];
  running: boolean;
  lang: Lang;
  speedUp?: boolean;
  /** manual tempo multiplier («Ускорить») */
  boost?: number;
  onSetChange?: (index: number) => void;
  /** the countdown is over and the syllables start */
  onGo?: () => void;
  /** tempo multiplier changed (speed-up mode) */
  onRate?: (rate: number) => void;
}) {
  const { theme } = useTheme();
  const [count, setCount] = useState(COUNT_FROM);
  const [setIdx, setSetIdx] = useState(0);
  const [item, setItem] = useState(0);
  const [autoRate, setAutoRate] = useState(1);
  const rate = autoRate * boost;
  useEffect(() => {
    onRate?.(rate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rate]);
  const set = sets[setIdx];
  const flatLen = set.rows.reduce((n, r) => n + r.length, 0);
  const go = running && count === 0;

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

  // Item clock.
  useEffect(() => {
    if (!go) return;
    const id = setTimeout(() => {
      if (item < flatLen - 1) setItem(item + 1);
      else {
        const n = (setIdx + 1) % sets.length;
        setItem(0);
        setSetIdx(n);
        onSetChange?.(n);
        if (speedUp && autoRate === 1) setAutoRate(1 + SPEED_STEP);
      }
      Haptics.selectionAsync().catch(() => {});
    }, (BEAT_MS * set.beatsPerItem) / rate);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, item, setIdx, flatLen, set.beatsPerItem, sets.length, rate]);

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
      {speedUp || boost !== 1 ? (
        <Animated.Text key={`rate-${rate}`} entering={ZoomIn.duration(240)} style={[st.rate, { color: rate > 1 ? theme.accentInk : theme.textMuted }]}>
          {pickLang(lang, { ru: "Темп", en: "Tempo", kk: "Қарқын" })} ×{rate.toFixed(1)}
        </Animated.Text>
      ) : null}
      {set.rows.map((row, r) => (
        <View key={`${set.key}-${r}`} style={st.row}>
          {row.map((syl) => {
            k += 1;
            const lit = k === item;
            const past = k < item;
            return lit ? (
              <Animated.View key={k} entering={ZoomIn.duration(160)} style={[st.chip, { backgroundColor: theme.accent }]}>
                <Text style={[st.syl, { color: theme.accentText }]}>{syllableLabel(syl, lang)}</Text>
              </Animated.View>
            ) : (
              <View key={k} style={st.chip}>
                <Text style={[st.syl, { color: past ? theme.text + "55" : theme.text }]}>{syllableLabel(syl, lang)}</Text>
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
  rate: { fontFamily: warmupFonts.title, fontSize: 13, letterSpacing: 0.6, marginBottom: 2 },
  grid: { gap: 12, alignItems: "center" },
  row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 4 },
  chip: { paddingHorizontal: 9, paddingVertical: 7, borderRadius: 14 },
  syl: { fontFamily: warmupFonts.title, fontSize: 20 },
});
