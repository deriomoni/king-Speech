// A full-screen meme moment: the crown picture pops in over a dark scrim, an
// optional classic meme caption (white letters, black outline) sits on the
// picture's lower edge, and a tap anywhere closes it. Used after the rank
// door («Безумно горжусь тобой») and, rarely, after a 10/10 level.
import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, Image, useWindowDimensions, type ImageSourcePropType, type TextStyle, type StyleProp } from "react-native";
import Animated, { FadeIn, FadeOut, ZoomIn } from "react-native-reanimated";
import * as Haptics from "@/lib/haptics";
import { pickLang, type Lang } from "@/context/LangContext";
import { rs } from "@/lib/responsive";

/** White text with a black outline — eight black copies around a white one. */
export function OutlinedText({ children, style, stroke = 2.5 }: { children: string; style: StyleProp<TextStyle>; stroke?: number }) {
  const offsets: [number, number][] = [
    [-1, -1], [0, -1], [1, -1],
    [-1, 0], [1, 0],
    [-1, 1], [0, 1], [1, 1],
  ];
  return (
    <View>
      {offsets.map(([x, y], i) => (
        <Text
          key={i}
          aria-hidden
          accessible={false}
          style={[style, st.outlineCopy, { color: "#000000", transform: [{ translateX: x * stroke }, { translateY: y * stroke }] }]}
        >
          {children}
        </Text>
      ))}
      <Text style={[style, { color: "#FFFFFF" }]}>{children}</Text>
    </View>
  );
}

interface Props {
  source: ImageSourcePropType;
  lang: Lang;
  caption?: string;
  /** width / height; 1 for the square pictures */
  aspect?: number;
  /** a cut-out sticker: no card, no rounded frame */
  sticker?: boolean;
  /** shrink the picture (1 = full size) */
  scale?: number;
  onClose: () => void;
}

export default function MemeOverlay({ source, lang, caption, aspect = 1, sticker = false, scale = 1, onClose }: Props) {
  const { width: W, height: H } = useWindowDimensions();
  const boxW = Math.min(W - rs(40), rs(380), (H * 0.62) * aspect) * scale;
  const boxH = boxW / aspect;
  const [hint, setHint] = useState(false);
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const id = setTimeout(() => setHint(true), 1400);
    return () => clearTimeout(id);
  }, []);
  return (
    <Animated.View entering={FadeIn.duration(260)} exiting={FadeOut.duration(220)} style={[StyleSheet.absoluteFill, st.root]}>
      <Pressable style={st.fill} onPress={onClose} accessibilityRole="button" accessibilityLabel={caption ?? "OK"}>
        <Animated.View entering={ZoomIn.springify().damping(13).delay(80)} style={{ width: boxW, height: boxH }}>
          <Image
            source={source}
            resizeMode="contain"
            style={[{ width: boxW, height: boxH }, !sticker && st.photo]}
          />
          {caption && !sticker ? (
            <View style={st.captionWrap} pointerEvents="none">
              <OutlinedText style={[st.caption, { fontSize: Math.min(rs(34), boxW / 9.5), lineHeight: Math.min(rs(38), boxW / 8.4) }]}>
                {caption.toUpperCase()}
              </OutlinedText>
            </View>
          ) : null}
        </Animated.View>
        {/* a cut-out sticker gets its caption underneath, not over the art */}
        {caption && sticker ? (
          <Animated.View entering={ZoomIn.springify().damping(13).delay(220)} pointerEvents="none">
            <OutlinedText style={[st.caption, { fontSize: rs(40), lineHeight: rs(46) }]}>{caption.toUpperCase()}</OutlinedText>
          </Animated.View>
        ) : null}
        {hint ? (
          <Animated.Text entering={FadeIn.duration(400)} style={st.hint}>
            {pickLang(lang, { ru: "Нажми, чтобы продолжить", en: "Tap to continue", kk: "Жалғастыру үшін басыңыз" })}
          </Animated.Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  root: { zIndex: 10000, elevation: 10000, backgroundColor: "rgba(8,8,10,0.86)" },
  fill: { flex: 1, alignItems: "center", justifyContent: "center", gap: rs(22) },
  photo: { borderRadius: rs(28) },
  captionWrap: { position: "absolute", left: rs(10), right: rs(10), bottom: rs(16), alignItems: "center" },
  caption: { fontFamily: "Geologica_900Black", textAlign: "center", letterSpacing: 0.5 },
  outlineCopy: { position: "absolute", left: 0, right: 0, top: 0 },
  hint: { color: "rgba(255,255,255,0.6)", fontFamily: "Geologica_500Medium", fontSize: rs(14) },
});
