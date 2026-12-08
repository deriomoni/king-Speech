import React, { useEffect, useState } from "react";
import { CountdownBody } from "@/components/showtime/StageCountdown";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "@/lib/haptics";
import { type Lang, pickLang } from "@/context/LangContext";
import NextChevron from "@/components/NextChevron";
import { SHOWTIME_TIPS, type SpeechTip } from "@/constants/speechTips";
import { loadSeen, markSeen, pickLeastSeen } from "@/lib/seenRotation";
import { rs } from "@/lib/responsive";

const POOL = "showtime_tips";
const COUNT = 3;

/**
 * Show Time: after «Выйти на сцену» — a plain black screen with three speaking
 * tips, one at a time, and only «Продолжить ›» at the bottom. Tips rotate so
 * the player sees new ones each time (least recently seen first).
 */
export default function StageTips({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  // Tips, then the 5-second countdown in the SAME Modal: on iOS a second
  // Modal can't open while this one is up, which dropped the player back
  // onto the preview. `onDone` fires when the countdown ends.
  const [counting, setCounting] = useState(false);
  const insets = useSafeAreaInsets();
  const [tips, setTips] = useState<SpeechTip[] | null>(null);
  const [k, setK] = useState(0);

  useEffect(() => {
    let alive = true;
    loadSeen(POOL).then(() => {
      if (!alive) return;
      const picked = pickLeastSeen(POOL, SHOWTIME_TIPS, COUNT);
      markSeen(POOL, picked.map((t) => t.id));
      setTips(picked);
    });
    return () => {
      alive = false;
    };
  }, []);

  const next = () => {
    Haptics.selectionAsync().catch(() => {});
    if (!tips || k >= tips.length - 1) setCounting(true);
    else setK(k + 1);
  };

  const tip = tips?.[k];

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent presentationStyle="overFullScreen" onRequestClose={() => {}}>
      {counting ? <CountdownBody lang={lang} onDone={onDone} /> : (
      <View style={[s.wrap, { paddingTop: insets.top + rs(24), paddingBottom: insets.bottom + rs(24) }]}>
        <View style={s.center}>
          {tip ? (
            <Animated.View key={tip.id} entering={FadeInDown.duration(420)} style={s.tipBox}>
              <Text style={[s.title, { fontFamily: "Geologica_800ExtraBold" }]}>{pickLang(lang, tip.title)}</Text>
              <Text style={[s.body, { fontFamily: "Geologica_400Regular" }]}>{pickLang(lang, tip.body)}</Text>
            </Animated.View>
          ) : null}
        </View>
        {tip ? (
          <Animated.View entering={FadeIn.delay(300).duration(400)}>
            <Pressable onPress={next} hitSlop={12} style={({ pressed }) => [s.btn, { opacity: pressed ? 0.6 : 1 }]}>
              <Text style={[s.btnText, { fontFamily: "Geologica_600SemiBold" }]}>
                {pickLang(lang, { ru: "Продолжить", en: "Continue", kk: "Жалғастыру" })}
              </Text>
              <NextChevron color="#FFFFFF" size={rs(13)} />
            </Pressable>
          </Animated.View>
        ) : null}
      </View>
      )}
    </Modal>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#000000", paddingHorizontal: 32, alignItems: "center" },
  center: { flex: 1, justifyContent: "center", alignSelf: "stretch", alignItems: "center" },
  tipBox: { maxWidth: 340 },
  title: { color: "#FFD857", fontSize: 26, lineHeight: 32, letterSpacing: -0.3, marginBottom: 16 },
  body: { color: "rgba(255,255,255,0.92)", fontSize: 18, lineHeight: 27 },
  btn: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 14, paddingHorizontal: 24 },
  btnText: { color: "#FFFFFF", fontSize: 17 },
});
