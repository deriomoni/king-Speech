import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from "react-native";
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withTiming, Easing } from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "@/lib/haptics";
import NextChevron from "@/components/NextChevron";
import { useTheme } from "@/context/ThemeContext";
import { useLang, pickLang } from "@/context/LangContext";
import { warmupFonts } from "@/components/warmup/warmupTheme";
import VoiceCurve from "@/components/warmup/VoiceCurve";
import { CYCLE_MS, type VoiceDrill } from "@/constants/voiceDrills";
import { rs } from "@/lib/responsive";

/**
 * Warm-up «Голос»: voice drills run in 3-second cycles — the cue on screen
 * changes every cycle; curve drills show the line the voice follows, a ball
 * travelling it once per pass (two cycles). Each drill is ≥ 25 s.
 */
interface Props {
  drills: VoiceDrill[];
  topPad: number;
  onComplete: () => void;
  onBack: () => void;
}

export default function VoiceDrillView({ drills, topPad, onComplete, onBack }: Props) {
  const { theme } = useTheme();
  const { lang } = useLang();
  const { width: winW } = useWindowDimensions();
  const [idx, setIdx] = useState(0);
  const [cycle, setCycle] = useState(0);
  const drill = drills[idx];
  const doneRef = useRef(onComplete);
  doneRef.current = onComplete;

  const nextDrill = () => {
    if (idx >= drills.length - 1) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      doneRef.current();
      return;
    }
    setIdx(idx + 1);
    setCycle(0);
  };

  // Cycle clock: a new cue every 3 s.
  useEffect(() => {
    const id = setTimeout(() => {
      if (cycle >= drill.cycles.length - 1) nextDrill();
      else {
        setCycle(cycle + 1);
        Haptics.selectionAsync().catch(() => {});
      }
    }, CYCLE_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cycle, idx]);

  // Drill progress bar.
  const prog = useSharedValue(0);
  useEffect(() => {
    prog.value = (cycle / drill.cycles.length);
    prog.value = withTiming((cycle + 1) / drill.cycles.length, { duration: CYCLE_MS, easing: Easing.linear });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cycle, idx]);
  const progStyle = useAnimatedStyle(() => ({ width: `${prog.value * 100}%` }));

  // Curve pass: launches on every second cycle within the pass range.
  const c = drill.curve;
  const inPass = !!c && cycle >= c.fromCycle && cycle < c.fromCycle + c.passes * 2;
  const passKey = c && inPass ? Math.floor((cycle - c.fromCycle) / 2) + 1 : 0;

  const curveW = Math.min(winW - rs(48), rs(360));

  return (
    <View style={[st.root, { backgroundColor: theme.bg, paddingTop: topPad + rs(8) }]}>
      <View style={st.header}>
        <Pressable onPress={onBack} hitSlop={12} style={st.iconBtn}>
          <Ionicons name="chevron-back" size={rs(24)} color={theme.textSecondary} />
        </Pressable>
        <View style={st.segs}>
          {drills.map((_, k) => (
            <View key={k} style={[st.seg, { backgroundColor: k < idx ? theme.text : k === idx ? theme.accent : theme.text + "1F" }]} />
          ))}
        </View>
        <Text style={[st.count, { color: theme.textMuted }]}>
          {idx + 1} / {drills.length}
        </Text>
      </View>

      <View style={st.center}>
        <Animated.View key={drill.key} entering={FadeIn.duration(320)} style={st.titleBox}>
          <Text style={[st.title, { color: theme.text }]}>{pickLang(lang, drill.title)}</Text>
        </Animated.View>

        {c ? (
          <View style={st.curveBox}>
            <VoiceCurve
              shape={c.shape}
              letters={c.letters}
              passKey={passKey}
              passMs={CYCLE_MS * 2}
              color={theme.accent}
              dimColor={theme.text + "1A"}
              inkColor={theme.text}
              width={curveW}
            />
          </View>
        ) : (
          // The «ммм» rings come in softly once the first two cycles are done.
          cycle >= 2 ? (
            <Animated.View key={`hum-${drill.key}`} entering={FadeIn.duration(900)}>
              <HumPulse color={theme.accent} cycle={cycle} label={pickLang(lang, { ru: "ммм", en: "mmm", kk: "ммм" })} />
            </Animated.View>
          ) : (
            <View style={st.humBox} />
          )
        )}

        <View style={st.cueBox}>
          <Animated.Text key={`${drill.key}-${cycle}`} entering={FadeInDown.duration(380)} style={[st.cue, { color: theme.text }]}>
            {pickLang(lang, drill.cycles[cycle])}
          </Animated.Text>
        </View>

        <View style={[st.track, { backgroundColor: theme.text + "14" }]}>
          <Animated.View style={[st.fill, { backgroundColor: theme.accent }, progStyle]} />
        </View>
        <Text style={[st.cycleNum, { color: theme.textMuted }]}>
          {pickLang(lang, { ru: "Цикл", en: "Cycle", kk: "Цикл" })} {cycle + 1} / {drill.cycles.length}
        </Text>
      </View>

      <View style={st.footer}>
        <Pressable onPress={nextDrill} hitSlop={8} style={st.skip}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: rs(6) }}>
            <Text style={[st.skipText, { color: theme.textMuted }]}>{pickLang(lang, { ru: "Пропустить", en: "Skip", kk: "Өткізіп жіберу" })}</Text>
            <NextChevron color={theme.textMuted} size={rs(12)} />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

/** Hum: concentric rings pulsing like the chest vibration. */
function HumPulse({ color, cycle, label }: { color: string; cycle: number; label: string }) {
  const s = useSharedValue(0);
  useEffect(() => {
    s.value = 0;
    s.value = withTiming(1, { duration: CYCLE_MS, easing: Easing.out(Easing.quad) });
  }, [cycle, s]);
  const ring = (k: number) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useAnimatedStyle(() => {
      const v = (s.value + k / 3) % 1;
      return { transform: [{ scale: 0.4 + v * 0.8 }], opacity: 0.55 * (1 - v) };
    });
  const r0 = ring(0);
  const r1 = ring(1);
  const r2 = ring(2);
  return (
    <View style={st.humBox}>
      {[r0, r1, r2].map((r, k) => (
        <Animated.View key={k} style={[st.humRing, { borderColor: color }, r]} />
      ))}
      <Text style={[st.humM, { color }]}>{label}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  segs: { flex: 1, flexDirection: "row", gap: 6 },
  seg: { flex: 1, height: 5, borderRadius: 3 },
  count: { fontFamily: warmupFonts.body, fontSize: 13, minWidth: 34, textAlign: "right" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  titleBox: { alignItems: "center", marginBottom: 18 },
  kicker: { fontFamily: warmupFonts.title, fontSize: 12.5, letterSpacing: 1 },
  title: { fontFamily: warmupFonts.title, fontSize: 30, lineHeight: 36, marginTop: 4, textAlign: "center" },
  curveBox: { marginVertical: 8 },
  cueBox: { minHeight: 84, justifyContent: "center", marginTop: 18 },
  cue: { fontFamily: warmupFonts.title, fontSize: 21, lineHeight: 28, textAlign: "center", maxWidth: 330 },
  track: { alignSelf: "stretch", height: 5, borderRadius: 3, overflow: "hidden", marginTop: 18 },
  fill: { height: 5, borderRadius: 3 },
  cycleNum: { fontFamily: warmupFonts.body, fontSize: 13, marginTop: 8 },
  humBox: { width: 180, height: 180, alignItems: "center", justifyContent: "center" },
  humRing: { position: "absolute", width: 180, height: 180, borderRadius: 90, borderWidth: 3 },
  humM: { fontFamily: warmupFonts.title, fontSize: 28 },
  footer: { paddingBottom: 24, alignItems: "center" },
  skip: { padding: 10 },
  skipText: { fontFamily: warmupFonts.body, fontSize: 14 },
});
