import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { useTheme } from "@/context/ThemeContext";
import type { Lang } from "@/context/LangContext";
import { warmupFonts } from "@/components/warmup/warmupTheme";
import { BEAT_MS } from "@/lib/beat";
import { syllableLabel, type SyllableSet } from "@/constants/voiceDrills";

/**
 * Rows of the current syllable set; while `running`, the item to say lights up
 * on the beat (one item per `beatsPerItem` beats). Sets play back to back and
 * loop. Shared by the warm-up level and Get Ready.
 */
export default function SyllableBeatGrid({
  sets,
  running,
  lang,
  onSetChange,
}: {
  sets: SyllableSet[];
  running: boolean;
  lang: Lang;
  onSetChange?: (index: number) => void;
}) {
  const { theme } = useTheme();
  const [setIdx, setSetIdx] = useState(0);
  const [item, setItem] = useState(0);
  const set = sets[setIdx];
  const flatLen = set.rows.reduce((n, r) => n + r.length, 0);

  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => {
      if (item < flatLen - 1) setItem(item + 1);
      else {
        const n = (setIdx + 1) % sets.length;
        setItem(0);
        setSetIdx(n);
        onSetChange?.(n);
      }
      Haptics.selectionAsync().catch(() => {});
    }, BEAT_MS * set.beatsPerItem);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, item, setIdx, flatLen, set.beatsPerItem, sets.length]);

  let k = -1;
  return (
    <View style={st.grid}>
      {set.rows.map((row, r) => (
        <View key={`${set.key}-${r}`} style={st.row}>
          {row.map((syl) => {
            k += 1;
            const lit = running && k === item;
            const past = running && k < item;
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
    </View>
  );
}

const st = StyleSheet.create({
  grid: { gap: 12, alignItems: "center" },
  row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 4 },
  chip: { paddingHorizontal: 9, paddingVertical: 7, borderRadius: 14 },
  syl: { fontFamily: warmupFonts.title, fontSize: 20 },
});
