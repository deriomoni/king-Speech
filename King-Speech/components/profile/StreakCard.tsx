import React, { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Theme } from "@/context/ThemeContext";
import { pickLang, type Lang } from "@/context/LangContext";
import { rs } from "@/lib/responsive";
import type { ActivityEntry } from "@/context/GameContext";

// Figma "Card · В ударе" (node 117:1091): "N дня подряд в ударе" + a Mon..Sun
// row of day rings, fed by GameContext.activityLog.
//
// A day is «в ударе» at DAILY_GOAL = 20 points, and only with a full Path
// module in it:
//   · Path level            — 2 points, counted up to PATH_LEVELS (6 = one module)
//   · Show Time run outside the Path, «Королевские манеры» question,
//     audio-diary entry     — 1 point, counted up to OTHER_POINTS (8)
// 6 × 2 + 8 = 20. Each side is capped, so extra Path levels can't stand in for
// the other practice (or the other way round): the ring stops just short of
// full — and never turns mint — until both are done.
// Ring colour: orange when low, yellow midway, glowing mint when the day counts.

const PATH_LEVELS = 6;
const PATH_POINTS_EACH = 2;
const OTHER_POINTS = 8;
const DAILY_GOAL = PATH_LEVELS * PATH_POINTS_EACH + OTHER_POINTS;
const DAY_MS = 24 * 60 * 60 * 1000;

function dayProgress(c: { path: number; other: number } | undefined) {
  if (!c) return 0;
  const pts = Math.min(c.path, PATH_LEVELS) * PATH_POINTS_EACH + Math.min(c.other, OTHER_POINTS);
  return pts / DAILY_GOAL;
}

const DAY_LABELS_RU = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const DAY_LABELS_EN = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const DAY_LABELS_KK = ["Дс", "Сс", "Ср", "Бс", "Жм", "Сб", "Жс"];

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function computeStreak(activity: ActivityEntry[], now = new Date()) {
  const counts = new Map<string, { path: number; other: number }>();
  for (const e of activity) {
    if (!e.t || !Number.isFinite(e.t)) continue;
    const k = dayKey(new Date(e.t));
    const c = counts.get(k) ?? { path: 0, other: 0 };
    c[e.k] += 1;
    counts.set(k, c);
  }
  const full = (d: Date) => dayProgress(counts.get(dayKey(d))) >= 1;
  const today = startOfDay(now);

  // Consecutive full days ending today (or yesterday, if today isn't full
  // yet — the streak isn't broken until the day is over).
  let streak = 0;
  let cursor = new Date(today);
  if (!full(cursor)) cursor = new Date(cursor.getTime() - DAY_MS);
  while (full(cursor)) {
    streak += 1;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }

  // Longest run of consecutive full days in the log (the log keeps ~60 days;
  // the all-time record is kept separately, see RECORD_KEY).
  let best = 0;
  let run = 0;
  const days = [...new Set([...counts.keys()])]
    .map((k) => {
      const [y, m, d] = k.split("-").map(Number);
      return new Date(y, m, d);
    })
    .filter(full)
    .sort((a, b) => a.getTime() - b.getTime());
  let prev: Date | null = null;
  for (const d of days) {
    const next = prev ? new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + 1) : null;
    run = next && dayKey(next) === dayKey(d) ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }

  // Current week, Monday first.
  const mondayOffset = (today.getDay() + 6) % 7;
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - mondayOffset);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return {
      date: d,
      dayOfMonth: d.getDate(),
      progress: dayProgress(counts.get(dayKey(d))),
      isToday: i === mondayOffset,
      isFuture: i > mondayOffset,
    };
  });
  return { streak, week, best };
}

/** All-time best streak (days), never lowered. */
const RECORD_KEY = "@kingspeech_streak_record_v1";

function daysWord(n: number, lang: Lang) {
  if (lang === "en") return n === 1 ? "day" : "days";
  if (lang === "kk") return "күн";
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "день";
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "дня";
  return "дней";
}

/** Flat flame logo: orange → yellow body with a light inner tongue; grey when the streak is 0. */
function Flame({ size, lit }: { size: number; lit: boolean }) {
  return (
    <Svg width={size} height={size * 1.2} viewBox="0 0 20 24">
      <Defs>
        <LinearGradient id="skFlame" x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0" stopColor={lit ? "#FF5C1F" : "#8E8C88"} />
          <Stop offset="1" stopColor={lit ? "#FFC21F" : "#B5B3AE"} />
        </LinearGradient>
      </Defs>
      <Path
        d="M10 0.8C11 4.6 15.8 7.2 17.6 11.6C19.6 16.6 16.2 23.2 10 23.2C3.8 23.2 0.4 17.6 2.4 12.6C3.3 10.3 5 9.4 5.6 7.2C7 8.8 7.4 10.2 7.4 11.6C9.4 9.4 9.8 5.2 10 0.8Z"
        fill="url(#skFlame)"
      />
      <Path
        d="M10.2 12.2C11.4 14.4 14 15.6 14 18.4C14 20.8 12.2 22.4 10 22.4C7.8 22.4 6 20.8 6 18.6C6 16.6 7.6 15.8 8.4 14.2C9 15 9.6 15.4 10 15.6C10.4 14.6 10.4 13.4 10.2 12.2Z"
        fill={lit ? "#FFE89A" : "#D6D4CF"}
      />
    </Svg>
  );
}


// Ring colour by how much of the day's goal was completed (Figma ring/progress):
// ≥90% green, ≥50% amber, otherwise coral. A missed day shows only the grey track.
export const MINT = "#3EE6B0";
export function ringColor(progress: number) {
  if (progress >= 1) return MINT;
  if (progress >= 0.5) return "#FFD23F";
  return "#FF8A1F";
}

const RING = 46;
const C0 = RING / 2;
const R = 19;
const STROKE = 4.5;
const CIRC = 2 * Math.PI * R;

function DayRing({
  progress,
  trackColor,
  color,
}: {
  progress: number;
  trackColor: string;
  color: string;
}) {
  return (
    <Svg width={rs(RING)} height={rs(RING)} viewBox={`0 0 ${RING} ${RING}`}>
      {progress >= 1 ? (
        // soft mint glow around a completed day
        <>
          <Circle cx={C0} cy={C0} r={R} stroke={color} strokeOpacity={0.14} strokeWidth={STROKE + 6} fill="none" />
          <Circle cx={C0} cy={C0} r={R} stroke={color} strokeOpacity={0.22} strokeWidth={STROKE + 3} fill="none" />
        </>
      ) : null}
      <Circle cx={C0} cy={C0} r={R} stroke={trackColor} strokeWidth={STROKE} fill="none" />
      {progress > 0 ? (
        <Circle
          cx={C0}
          cy={C0}
          r={R}
          stroke={color}
          strokeWidth={STROKE}
          fill="none"
          strokeLinecap={progress >= 1 ? "butt" : "round"}
          strokeDasharray={progress >= 1 ? undefined : `${CIRC * progress} ${CIRC}`}
          // Start at 12 o'clock, run clockwise (as in the Figma arcs).
          transform={`rotate(-90 ${C0} ${C0})`}
        />
      ) : null}
    </Svg>
  );
}

export default function StreakCard({
  theme,
  activity,
  lang,
}: {
  theme: Theme;
  activity: ActivityEntry[];
  lang: Lang;
}) {
  const { week, streak, best } = useMemo(() => computeStreak(activity), [activity]);
  const [stored, setStored] = useState(0);
  useEffect(() => {
    AsyncStorage.getItem(RECORD_KEY)
      .then((v) => setStored(Math.max(0, parseInt(v ?? "0", 10) || 0)))
      .catch(() => {});
  }, []);
  const record = Math.max(stored, best, streak);
  useEffect(() => {
    if (record > stored) {
      setStored(record);
      AsyncStorage.setItem(RECORD_KEY, String(record)).catch(() => {});
    }
  }, [record, stored]);
  const isDark = theme.mode === "dark";
  const labels = pickLang(lang, { ru: DAY_LABELS_RU, en: DAY_LABELS_EN, kk: DAY_LABELS_KK });
  const trackColor = isDark ? "rgba(240,238,233,0.10)" : "rgba(38,38,40,0.10)";
  const stroke = isDark ? "rgba(240,238,233,0.06)" : "rgba(38,38,40,0.08)";

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: stroke }]}>
      <View style={styles.daysRow}>
        {week.map((d, i) => {
          const active = d.progress > 0;
          return (
            <View key={i} style={styles.day}>
              <Text
                style={[
                  styles.dayLabel,
                  d.isToday
                    ? { color: theme.text, fontFamily: "Geologica_900Black" }
                    : { color: theme.textMuted },
                ]}
              >
                {labels[i]}
              </Text>
              <View style={styles.ringWrap}>
                <DayRing progress={d.progress} trackColor={trackColor} color={ringColor(d.progress)} />
                <View style={styles.ringNumWrap}>
                  <Text
                    style={[
                      styles.ringNum,
                      { color: active || d.isToday ? theme.text : theme.textMuted },
                    ]}
                  >
                    {d.dayOfMonth}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {/* footer band: current streak | all-time record */}
      <View style={[styles.band, { backgroundColor: isDark ? "rgba(240,238,233,0.04)" : "rgba(38,38,40,0.035)", borderTopColor: stroke }]}>
        <View style={styles.bandItem}>
          <Flame size={rs(15)} lit={streak > 0} />
          <Text style={[styles.bandText, { color: theme.text }]} numberOfLines={1}>
            <Text style={styles.bandNum}>{streak}</Text>{" "}
            {pickLang(lang, {
              ru: `${daysWord(streak, lang)} в ударе`,
              en: `${daysWord(streak, lang)} on fire`,
              kk: "күн қатарынан",
            })}
          </Text>
        </View>
        <View style={[styles.bandDivider, { backgroundColor: isDark ? "rgba(240,238,233,0.16)" : "rgba(38,38,40,0.16)" }]} />
        <Text style={[styles.bandText, { color: theme.textMuted }]} numberOfLines={1}>
          {pickLang(lang, { ru: "Рекорд", en: "Best", kk: "Рекорд" })}{" "}
          <Text style={[styles.bandNum, { color: theme.text }]}>{record}</Text> {daysWord(record, lang)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    marginTop: 14,
    marginHorizontal: -14,
    paddingVertical: 11,
    borderTopWidth: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  bandItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  bandText: { fontSize: 13, fontFamily: "Geologica_600SemiBold" },
  bandNum: { fontFamily: "Geologica_900Black" },
  bandDivider: { width: 1.5, height: 16, borderRadius: 1 },
  card: {
    overflow: "hidden",
    paddingBottom: 0,
    borderRadius: 22,
    borderWidth: 2,
    paddingTop: 14,
    paddingHorizontal: 14,
  },
  daysRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  day: {
    width: RING,
    alignItems: "center",
  },
  dayLabel: {
    height: 14,
    lineHeight: 14,
    marginBottom: 5,
    fontSize: 11,
    fontFamily: "Geologica_700Bold",
    textAlign: "center",
  },
  ringWrap: {
    width: RING,
    height: RING,
  },
  ringNumWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  ringNum: {
    fontSize: 15,
    lineHeight: 18,
    fontFamily: "Geologica_900Black",
    textAlign: "center",
    textAlignVertical: "center",
    includeFontPadding: false,
  },
});
