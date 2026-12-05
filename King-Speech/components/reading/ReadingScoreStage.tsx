import React, { useMemo } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeInUp, ZoomIn } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "@/lib/haptics";
import { useTheme } from "@/context/ThemeContext";
import { pickLang, type Lang } from "@/context/LangContext";
import type { SpeechAnalysis } from "@/services/speechAnalysis";
import OscarMascot from "@/components/OscarMascot";
import CoinIcon from "@/components/CoinIcon";
import NextChevron from "@/components/NextChevron";
import SpeechAnalyzingLoader from "@/components/SpeechAnalyzingLoader";
import { showtimeHeadline } from "@/constants/showtimeHeadlines";
import { rs } from "@/lib/responsive";

// Reading · Oscar's verdict (same layout as the other levels' score screens):
// Oscar + headline, a score | coins tab, tip, feedback and what to improve,
// then the reading-specific metrics — expressiveness and volume first, text
// accuracy as the extra parameter, the rest of the delivery below. At the
// bottom: «Оценить себя», which leads on to listening back + self-rating.

type Props = {
  analysis: SpeechAnalysis | null;
  analyzing: boolean;
  /** Coins this reading earns (0 on a replay). */
  coins: number;
  lang: Lang;
  topPad: number;
  bottomPad: number;
  onRateSelf: () => void;
  onClose?: () => void;
};

function Bar({ value, color, track, height }: { value: number; color: string; track: string; height: number }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: "hidden" }}>
      <View style={{ width: `${Math.max(v, 0.04) * 100}%`, height: "100%", borderRadius: height / 2, backgroundColor: color }} />
    </View>
  );
}

export default function ReadingScoreStage({ analysis, analyzing, coins, lang, topPad, bottomPad, onRateSelf, onClose }: Props) {
  const { theme } = useTheme();
  const dark = theme.mode === "dark";
  const ink = (a: number) => (dark ? `rgba(240,238,233,${a})` : `rgba(38,38,40,${a})`);
  const label = ink(0.5);
  const track = ink(0.1);
  const card = { backgroundColor: dark ? "rgba(240,238,233,0.05)" : theme.card, borderColor: dark ? "rgba(240,238,233,0.08)" : theme.cardBorder };

  const sc = analysis?.score;
  // Same full-screen loader as Show Time while Oscar listens; «Оценить себя»
  // only appears once his verdict is in (or analysis has given up).
  const loading = analyzing && !analysis;
  const failed = !!analysis && (!sc || sc.overall <= 0);
  const ready = !!analysis && !failed;
  const seed = useMemo(() => Math.random(), [analysis]);
  const headline = analysis ? showtimeHeadline(ready ? sc!.overall : null, failed, seed) : null;
  const tip = (analysis?.tip ?? "").trim();
  const summary = (analysis?.summary ?? "").trim();
  const improve = (analysis?.recommendations ?? []).filter((e) => e && e.trim() && e.trim() !== tip).slice(0, 3);
  const accuracy = analysis?.textMatchRatio ?? null;

  const t = (ru: string, en: string, kk: string) => pickLang(lang, { ru, en, kk });
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

  const main = ready
    ? [
        { k: t("Выразительность", "Expressiveness", "Мәнерлілік"), v: sc!.expressiveness },
        { k: t("Громкость", "Volume", "Дауыс қаттылығы"), v: sc!.volume },
      ]
    : [];
  const rest = ready
    ? [
        { k: t("Дикция", "Diction", "Дикция"), v: sc!.clarity },
        { k: t("Уверенность", "Confidence", "Сенімділік"), v: sc!.confidence },
        { k: t("Темп", "Pace", "Қарқын"), v: sc!.tempo },
        { k: t("Паузы", "Pauses", "Үзілістер"), v: sc!.pauses },
      ]
    : [];

  return (
    <View style={[st.container, { backgroundColor: theme.bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[st.scroll, { paddingTop: topPad + rs(14), paddingBottom: bottomPad + rs(110) }]}
      >
        <View style={st.topRow}>
          {onClose ? (
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button">
              <Ionicons name="close" size={rs(26)} color={theme.text} />
            </Pressable>
          ) : null}
        </View>
        {/* Oscar + headline */}
        <Animated.View entering={FadeIn.duration(400)} style={st.hero}>
          <OscarMascot emotion={headline?.emotion ?? "idle"} size={rs(150)} tight />
          {headline ? (
            <Animated.Text entering={FadeIn.duration(400)} style={[st.headline, { color: theme.text }]}>
              {pickLang(lang, headline.line)}
            </Animated.Text>
          ) : null}
        </Animated.View>

        {/* score | coins */}
        {ready ? (
          <Animated.View entering={FadeInUp.delay(100).duration(450)} style={[st.statTab, card]}>
            <Animated.View entering={ZoomIn.delay(250).duration(400)} style={st.statCell}>
              <Text style={[st.label, { color: label }]}>{t("ОЦЕНКА", "SCORE", "БАҒА")}</Text>
              <View style={st.statRow}>
                <Text style={[st.statNum, { color: theme.text }]}>{sc!.overall.toFixed(1)}</Text>
                <Text style={[st.statMax, { color: ink(0.35) }]}>/10</Text>
              </View>
            </Animated.View>
            <View style={[st.statDivider, { backgroundColor: card.borderColor }]} />
            <Animated.View entering={ZoomIn.delay(400).duration(400)} style={st.statCell}>
              <Text style={[st.label, { color: label }]}>{t("МОНЕТЫ", "COINS", "МОНЕТАЛАР")}</Text>
              <View style={st.statRow}>
                <Text style={[st.statNum, { color: theme.text }]}>+{coins}</Text>
                <CoinIcon size={rs(30)} color={theme.text} />
              </View>
              {coins === 0 ? (
                <Text style={[st.statNote, { color: ink(0.35) }]}>
                  {t("за повтор не начисляются", "not paid for replays", "қайталауға берілмейді")}
                </Text>
              ) : null}
            </Animated.View>
          </Animated.View>
        ) : null}

        {/* couldn't analyse / silent */}
        {failed ? (
          <Animated.View entering={FadeInUp.duration(400)} style={[st.card, card, { marginTop: rs(24), gap: rs(10) }]}>
            <Text style={[st.label, { color: label }]}>{t("РАЗБОР", "FEEDBACK", "ТАЛДАУ")}</Text>
            <Text style={[st.body, { color: theme.text }]}>
              {summary || t("Не удалось разобрать запись. Попробуй прочитать ещё раз.", "Couldn't analyse the take. Try reading it again.", "Жазбаны талдау мүмкін болмады. Қайта оқып көр.")}
            </Text>
          </Animated.View>
        ) : null}

        {/* tip */}
        {ready && tip ? (
          <Animated.View entering={FadeInDown.delay(250).duration(400)} style={[st.card, card, { marginTop: rs(24), gap: rs(12) }]}>
            <Text style={[st.label, { color: label }]}>{t("СОВЕТ", "TIP", "КЕҢЕС")}</Text>
            <Text style={[st.lead, { color: theme.text }]}>{tip}</Text>
          </Animated.View>
        ) : null}

        {/* feedback + to improve */}
        {ready && (summary || improve.length) ? (
          <Animated.View entering={FadeInDown.delay(320).duration(400)} style={[st.card, card, { marginTop: rs(14), gap: rs(12) }]}>
            {summary ? (
              <>
                <Text style={[st.label, { color: label }]}>{t("РАЗБОР", "FEEDBACK", "ТАЛДАУ")}</Text>
                <Text style={[st.body, { color: theme.text }]}>{summary}</Text>
              </>
            ) : null}
            {summary && improve.length ? <View style={[st.divider, { backgroundColor: card.borderColor }]} /> : null}
            {improve.length ? (
              <>
                <Text style={[st.label, { color: label }]}>{t("ЧТО УЛУЧШИТЬ", "TO IMPROVE", "НЕНІ ЖАҚСАРТУ КЕРЕК")}</Text>
                <View style={{ gap: rs(8) }}>
                  {improve.map((e, i) => (
                    <View key={i} style={st.noteRow}>
                      <Text style={[st.noteNum, { color: label }]}>{i + 1}.</Text>
                      <Text style={[st.body, { color: theme.text, flex: 1 }]}>{e}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
          </Animated.View>
        ) : null}

        {/* what matters most in reading */}
        {ready ? (
          <Animated.View entering={FadeInDown.delay(400).duration(400)}>
            <Text style={[st.label, st.section, { color: label }]}>{t("ГЛАВНОЕ В ЧТЕНИИ", "WHAT MATTERS MOST", "ОҚУДАҒЫ ЕҢ БАСТЫСЫ")}</Text>
            <View style={st.mainRow}>
              {main.map((m) => (
                <View key={m.k} style={[st.mainCard, card]}>
                  <Text style={[st.mainName, { color: label }]} numberOfLines={1}>{m.k}</Text>
                  <View style={st.statRow}>
                    <Text style={[st.mainNum, { color: theme.text }]}>{fmt(m.v)}</Text>
                    <Text style={[st.statMax, { color: ink(0.35) }]}>/10</Text>
                  </View>
                  <Bar value={m.v / 10} color={theme.accent} track={track} height={rs(8)} />
                </View>
              ))}
            </View>

            {accuracy != null ? (
              <View style={[st.card, card, { marginTop: rs(12), gap: rs(10) }]}>
                <View style={st.rowBetween}>
                  <Text style={[st.label, { color: label }]}>{t("ТОЧНОСТЬ ТЕКСТА", "TEXT ACCURACY", "МӘТІН ДӘЛДІГІ")}</Text>
                  <Text style={[st.pct, { color: theme.text }]}>{Math.round(accuracy * 100)}%</Text>
                </View>
                <Bar value={accuracy} color={theme.text} track={track} height={rs(6)} />
                <Text style={[st.caption, { color: label }]}>
                  {accuracy >= 0.85
                    ? t("Текст прочитан близко к оригиналу.", "You stayed close to the original.", "Мәтін түпнұсқаға жақын оқылды.")
                    : t("Часть строк пропущена или сказана иначе.", "Some lines were skipped or said differently.", "Кейбір жолдар өткізілді немесе басқаша айтылды.")}
                </Text>
              </View>
            ) : null}

            <Text style={[st.label, st.section, { color: label }]}>{t("ПОДАЧА", "DELIVERY", "ЖЕТКІЗУ")}</Text>
            <View style={[st.card, card, { gap: rs(14) }]}>
              {rest.map((m) => (
                <View key={m.k} style={st.metricRow}>
                  <Text style={[st.metricName, { color: theme.text }]} numberOfLines={1}>{m.k}</Text>
                  <View style={{ flex: 1 }}>
                    <Bar value={m.v / 10} color={theme.text} track={track} height={rs(6)} />
                  </View>
                  <Text style={[st.metricVal, { color: theme.text }]}>{fmt(m.v)}</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        ) : null}
      </ScrollView>

      {/* «Оценить себя» — only once the verdict is in */}
      {!loading ? (
      <Animated.View entering={FadeInUp.duration(400)} style={[st.footer, { paddingBottom: bottomPad + rs(16), backgroundColor: theme.bg }]}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            onRateSelf();
          }}
          style={({ pressed }) => [st.cta, { backgroundColor: theme.accent, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          accessibilityRole="button"
        >
          <Text style={[st.ctaText, { color: theme.accentText }]}>{t("Оценить себя", "Rate yourself", "Өзіңді бағала")}</Text>
          <NextChevron color={theme.accentText} />
        </Pressable>
      </Animated.View>
      ) : null}

      <SpeechAnalyzingLoader visible={loading} lang={lang} />
    </View>
  );
}

const st = StyleSheet.create({
  container: { flex: 1 },
  topRow: { height: rs(36), flexDirection: "row", justifyContent: "flex-end", alignItems: "center" },
  scroll: { paddingHorizontal: rs(20) },
  hero: { alignItems: "center", gap: rs(10) },
  headline: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(26), lineHeight: rs(32), textAlign: "center", letterSpacing: -0.4 },
  waitRow: { flexDirection: "row", alignItems: "center", gap: rs(10), marginTop: rs(8) },
  waitText: { fontFamily: "Geologica_500Medium", fontSize: rs(14) },
  label: { fontFamily: "Geologica_600SemiBold", fontSize: rs(12), letterSpacing: 0.6 },
  section: { marginTop: rs(28), marginBottom: rs(12) },
  statTab: { flexDirection: "row", borderRadius: rs(24), borderWidth: 1.5, paddingVertical: rs(18), marginTop: rs(26) },
  statCell: { flex: 1, paddingHorizontal: rs(18), gap: rs(6) },
  statDivider: { width: 1.5, marginVertical: 2 },
  statRow: { flexDirection: "row", alignItems: "center", gap: rs(6) },
  statNum: { fontFamily: "Geologica_900Black", fontSize: rs(46), lineHeight: rs(52), letterSpacing: -1.2 },
  statMax: { fontFamily: "Geologica_700Bold", fontSize: rs(18) },
  statNote: { fontFamily: "Geologica_500Medium", fontSize: rs(11) },
  card: { borderRadius: rs(22), borderWidth: 1.5, padding: rs(18) },
  lead: { fontFamily: "Geologica_600SemiBold", fontSize: rs(16), lineHeight: rs(22) },
  body: { fontFamily: "Geologica_500Medium", fontSize: rs(15), lineHeight: rs(21) },
  divider: { height: 1.5 },
  noteRow: { flexDirection: "row", gap: rs(8) },
  noteNum: { minWidth: rs(16), fontFamily: "Geologica_600SemiBold", fontSize: rs(15), lineHeight: rs(21) },
  mainRow: { flexDirection: "row", gap: rs(12) },
  mainCard: { flex: 1, borderRadius: rs(22), borderWidth: 1.5, padding: rs(16), gap: rs(8) },
  mainName: { fontFamily: "Geologica_600SemiBold", fontSize: rs(12), letterSpacing: 0.3 },
  mainNum: { fontFamily: "Geologica_900Black", fontSize: rs(34), lineHeight: rs(40), letterSpacing: -0.8 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pct: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(20) },
  caption: { fontFamily: "Geologica_500Medium", fontSize: rs(13), lineHeight: rs(18) },
  metricRow: { flexDirection: "row", alignItems: "center", gap: rs(12) },
  metricName: { width: rs(110), fontFamily: "Geologica_500Medium", fontSize: rs(14) },
  metricVal: { width: rs(32), textAlign: "right", fontFamily: "Geologica_700Bold", fontSize: rs(14) },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: rs(20), paddingTop: rs(12) },
  cta: { height: rs(56), borderRadius: rs(28), flexDirection: "row", alignItems: "center", justifyContent: "center", gap: rs(10) },
  ctaText: { fontFamily: "Geologica_800ExtraBold", fontSize: rs(17) },
});
