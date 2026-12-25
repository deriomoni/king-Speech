import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { useLang, pickLang } from "@/context/LangContext";
import { useTheme } from "@/context/ThemeContext";
import { reading as R } from "@/theme/tokens";
import NextChevron from "@/components/NextChevron";
import { readingInk, readingTint } from "@/components/reading/readingTheme";
import type { BreathText } from "@/constants/breathTexts";
import { rs } from "@/lib/responsive";
import { SpecialTaskIntro, RuleFlash } from "@/components/reading/SpecialTask";
import { BODY_LINE, BODY_SIZE, heroSizeFor } from "@/components/ReadingLevelView";

/**
 * «Речевое дыхание» — pre-step of some high-rank Reading levels. For each
 * block: a 3-second «Вдох» (a growing circle), then the block is shown and the
 * player reads it aloud on one exhale, then taps for the next breath. Blocks
 * grow, so every breath has to last longer. No recording.
 */
const INHALE_MS = 3000;

interface Props {
  text: BreathText;
  moduleColor: string;
  bgColor: string;
  topPad: number;
  bottomPad: number;
  onComplete: () => void;
}

export default function BreathReadingView({ text, moduleColor, bgColor, topPad, bottomPad, onComplete }: Props) {
  const { lang } = useLang();
  const { theme, themeMode } = useTheme();
  const dark = themeMode === "dark";
  const tint = readingTint(moduleColor, dark);
  const [block, setBlock] = useState(-1); // -1 = intro
  const [inhale, setInhale] = useState(false);
  // «Начать» first flashes the rule, then the first breath.
  const [showRule, setShowRule] = useState(false);
  const ring = useSharedValue(0.35);

  useEffect(() => {
    if (!inhale) return;
    ring.value = 0.35;
    ring.value = withTiming(1, { duration: INHALE_MS, easing: Easing.inOut(Easing.quad) });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const id = setTimeout(() => {
      setInhale(false);
      Haptics.selectionAsync().catch(() => {});
    }, INHALE_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inhale, block]);
  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scale: ring.value }], opacity: 0.25 + ring.value * 0.55 }));

  const next = () => {
    if (block < 0 && !showRule) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      setShowRule(true);
      return;
    }
    if (block >= text.blocks.length - 1) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onComplete();
      return;
    }
    setBlock(block + 1);
    setInhale(true);
  };

  const L = (ru: string, en: string, kk: string) => pickLang(lang, { ru, en, kk });
  // the special-task screen first, then the text preview with «Начать»
  const [introDone, setIntroDone] = useState(false);
  const last = block >= text.blocks.length - 1;

  return (
    <View style={[st.root, { backgroundColor: bgColor, paddingTop: topPad + rs(52), paddingBottom: bottomPad + rs(24) }]}>
      <View style={st.head}>
        {block >= 0 ? (
          <Text style={[st.kicker, { color: tint }]}>{L("РЕЧЕВОЕ ДЫХАНИЕ", "SPEECH BREATHING", "СӨЙЛЕУ ТЫНЫСЫ")}</Text>
        ) : null}
        {text.title ? (
            <Text
              style={[
                st.title,
                { color: theme.text, fontSize: rs(heroSizeFor(text.title)), lineHeight: rs(Math.round(heroSizeFor(text.title) * 1.025)), letterSpacing: -rs(heroSizeFor(text.title)) * 0.02 },
              ]}
            >
              {text.title}
            </Text>
          ) : null}
          {text.author ? <Text numberOfLines={1} style={[st.author, { color: readingInk(dark, 0.55) }]}>{text.author.toUpperCase()}</Text> : null}
        {block >= 0 ? (
          <View style={st.dots}>
            {text.blocks.map((_, k) => (
              <View key={k} style={[st.dot, { backgroundColor: k <= block ? tint : readingInk(dark, 0.16) }]} />
            ))}
          </View>
        ) : null}
      </View>

      <View style={st.stage}>
        {block < 0 ? (
          // preview of the text before «Начать»
          <ScrollView style={{ alignSelf: "stretch" }} contentContainerStyle={st.blockScroll} showsVerticalScrollIndicator={false}>
            <Text style={[st.block, { color: theme.text, fontFamily: R.type.bodyFont, opacity: 0.85 }]}>{text.blocks.join("\n\n")}</Text>
          </ScrollView>
        ) : inhale ? (
          <Animated.View key={`in-${block}`} entering={FadeIn.duration(250)} exiting={FadeOut.duration(200)} style={st.inhaleBox}>
            <Animated.View style={[st.ring, { borderColor: tint, backgroundColor: tint + "22" }, ringStyle]} />
            <Text style={[st.inhaleText, { color: theme.text }]}>{L("Вдох", "Breathe in", "Дем алыңыз")}</Text>
          </Animated.View>
        ) : (
          <ScrollView style={{ alignSelf: "stretch" }} contentContainerStyle={st.blockScroll} showsVerticalScrollIndicator={false}>
            <Animated.Text key={`b-${block}`} entering={FadeIn.duration(350)} style={[st.block, { color: theme.text, fontFamily: R.type.bodyFont }]}>
              {text.blocks[block]}
            </Animated.Text>
            <Text style={[st.oneBreath, { color: tint }]}>{L("на одном выдохе", "on one exhale", "бір дем шығарумен")}</Text>
          </ScrollView>
        )}
      </View>

      {!inhale && !showRule ? (
        <Animated.View entering={FadeIn.delay(200)} style={st.footer}>
          <Pressable onPress={next} style={({ pressed }) => [st.cta, { backgroundColor: theme.accent, borderColor: theme.ctaStroke, opacity: pressed ? 0.9 : 1 }]}>
            <Text style={[st.ctaText, { color: theme.accentText }]}>
              {block < 0
                ? L("Начать", "Start", "Бастау")
                : last
                  ? L("К чтению", "On to reading", "Оқуға өту")
                  : L("Следующий вдох", "Next breath", "Келесі дем")}
            </Text>
            <NextChevron color={theme.accentText} size={rs(12)} />
          </Pressable>
          {block < 0 ? (
            <Pressable onPress={onComplete} hitSlop={8} style={{ padding: 10, marginTop: 6 }}>
              <Text style={[st.skip, { color: theme.textMuted }]}>{L("Пропустить", "Skip", "Өткізіп жіберу")}</Text>
            </Pressable>
          ) : null}
        </Animated.View>
      ) : null}

      {!introDone ? (
        <SpecialTaskIntro
          lang={lang}
          tint={tint}
          bgColor={bgColor}
          topPad={topPad}
          bottomPad={bottomPad}
          name={L("Речевое дыхание", "Speech breathing", "Сөйлеу тынысы")}
          how={L(
                "Перед каждым блоком сделай спокойный вдох животом, а потом прочитай весь блок вслух на одном выдохе. Блоки растут — дыхание должно становиться длиннее. Не добирай воздух посередине.",
                "Before each block take a calm belly breath, then read the whole block aloud on one exhale. The blocks grow, so your breath has to last longer. Don't sneak a breath in the middle.",
                "Әр блоктың алдында іштен сабырлы дем алып, бүкіл блокты бір дем шығарумен дауыстап оқыңыз. Блоктар ұзара береді — тынысыңыз да ұзаруы керек. Ортасында қайта дем алмаңыз.",
              )}
          onDone={() => setIntroDone(true)}
        />
      ) : null}

      {showRule ? (
        <RuleFlash
          lang={lang}
          bgColor={bgColor}
          rule={L(
            "Вдох животом — и весь блок на одном выдохе.",
            "Belly breath in — then the whole block on one exhale.",
            "Іштен дем алыңыз — бүкіл блок бір дем шығарумен.",
          )}
          onDone={() => {
            setShowRule(false);
            setBlock(0);
            setInhale(true);
          }}
        />
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 28 },
  head: { gap: 6 },
  kicker: { fontFamily: "Geologica_700Bold", fontSize: 12.5, letterSpacing: 1.2 },
  // Same type as the regular Reading level (ReadingLevelView): hero title + kicker.
  title: { fontFamily: "Geologica_700Bold" },
  author: { fontFamily: "Geologica_700Bold", fontSize: rs(11), letterSpacing: rs(0.55), marginTop: rs(5) },
  dots: { flexDirection: "row", gap: 5, marginTop: 10, flexWrap: "wrap" },
  dot: { width: 18, height: 4, borderRadius: 2 },
  stage: { flex: 1, justifyContent: "center", alignItems: "center" },
  how: { fontFamily: "Geologica_400Regular", fontSize: 17, lineHeight: 26, maxWidth: 360 },
  inhaleBox: { alignItems: "center", justifyContent: "center", width: 220, height: 220 },
  ring: { position: "absolute", width: 220, height: 220, borderRadius: 110, borderWidth: 3 },
  inhaleText: { fontFamily: "Geologica_800ExtraBold", fontSize: 30 },
  blockScroll: { flexGrow: 1, justifyContent: "center", paddingVertical: 12 },
  block: { fontSize: rs(BODY_SIZE), lineHeight: rs(BODY_LINE) },
  oneBreath: { fontFamily: "Geologica_600SemiBold", fontSize: 13, letterSpacing: 0.5, marginTop: 14 },
  footer: { alignItems: "center" },
  cta: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 34, height: 56, borderRadius: 32, borderWidth: 2 },
  ctaText: { fontFamily: "Geologica_700Bold", fontSize: 17 },
  skip: { fontFamily: "Geologica_400Regular", fontSize: 14 },
});
