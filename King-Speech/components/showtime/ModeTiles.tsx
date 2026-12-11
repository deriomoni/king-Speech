// Figma "Modes · bento" (380:1122) on Screen / 03b · Show Time — full:
// two glossy tiles, «Королевские манеры» (was «Роли», 382:1134) and
// «Подсказки» (382:1147), 236 pt tall,
// radius 28, sitting on the dark backing under the top plate. Same glossy look
// as the Profile tiles (components/profile/GlossTile.tsx): dark = black
// vertical gradient + 1 pt gradient hairline + white spotlight at 10 %;
// light = warm white #F6F5F2 with a white top glaze and dark art.
import React from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Stop, Circle, SvgXml, G, Path, Rect } from "react-native-svg";
import { QUILL, themedSvg } from "@/assets/figma/profile/tiles";
import * as Haptics from "@/lib/haptics";
import MannersMark from "@/components/manners/MannersMark";
import { rs } from "@/lib/responsive";
import { pickLang, type Lang } from "@/context/LangContext";

type Mode = "dark" | "light";

const RADIUS = 28;
const HEIGHT = 236;
// The wide «Тосты» tile under the pair (title left, art right).
const WIDE_HEIGHT = 116;
const SPOT = 220;

const LOOK = {
  dark: {
    fill: ["#2A2A2D", "#151517", "#0B0B0C"] as const,
    fillLoc: [0, 0.55, 1] as const,
    stroke: ["rgba(255,255,255,0.10)", "rgba(255,255,255,0.04)", "rgba(255,255,255,0.08)"] as const,
    spotOpacity: 0.1,
    spotStop: 0.16,
    ink: "#FFFFFF",
    shadow: { y: 10, blur: 24, color: "rgba(0,0,0,0.22)", opacity: 0.22 },
    // art
    mask: "#FFFFFF",
    maskEcho: "rgba(255,255,255,0.22)",
    sheetBack: "rgba(255,255,255,0.16)",
    sheet: "#F4F3EF",
    line: "rgba(24,24,26,0.18)",
    whisper: "#FFFFFF",
    whisperBar: "#18181A",
  },
  light: {
    fill: ["#FDFDFC", "#F6F5F2", "#F6F5F2"] as const,
    fillLoc: [0, 0.5, 1] as const,
    stroke: ["rgba(38,38,40,0.07)", "rgba(38,38,40,0.07)", "rgba(38,38,40,0.07)"] as const,
    spotOpacity: 1,
    spotStop: 0.9,
    ink: "#1F1F1F",
    shadow: { y: 6, blur: 18, color: "rgba(0,0,0,0.06)", opacity: 0.06 },
    mask: "#1F1F1F",
    maskEcho: "rgba(31,31,31,0.22)",
    sheetBack: "rgba(31,31,31,0.16)",
    sheet: "#2A2A2A",
    line: "rgba(226,226,231,0.18)",
    whisper: "#1F1F1F",
    whisperBar: "#E2E2E7",
  },
};

type Look = (typeof LOOK)[Mode];

function ModeTile({
  mode,
  title,
  sub,
  spotX,
  idSuffix,
  onPress,
  children,
  titleLines = 1,
  wide = false,
}: {
  mode: Mode;
  /** Full-width short tile: title + subtitle on the left, art on the right. */
  wide?: boolean;
  title: string;
  /** Two-line titles sit one line higher so the subtitle keeps its place. */
  titleLines?: 1 | 2;
  sub: string;
  /** Spotlight ellipse left edge in tile coords (Figma). */
  spotX: number;
  idSuffix: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  const look = LOOK[mode];
  const shadow =
    Platform.OS === "web"
      ? ({ boxShadow: `0px ${look.shadow.y}px ${look.shadow.blur}px ${look.shadow.color}` } as any)
      : {
          shadowColor: "#000",
          shadowOpacity: look.shadow.opacity,
          shadowRadius: rs(look.shadow.blur / 2),
          shadowOffset: { width: 0, height: look.shadow.y },
          elevation: mode === "dark" ? 6 : 2,
        };
  const gradId = `modeSpot_${idSuffix}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={() => {
        if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        styles.outer,
        wide && { height: WIDE_HEIGHT },
        shadow,
        pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] },
      ]}
    >
      <LinearGradient colors={look.stroke} locations={[0, 0.5, 1]} style={styles.stroke}>
        <LinearGradient colors={look.fill} locations={look.fillLoc} style={styles.fill}>
          <Svg
            pointerEvents="none"
            width={rs(SPOT)}
            height={rs(SPOT)}
            style={{ position: "absolute", left: rs(spotX - 1), top: rs(-41), opacity: look.spotOpacity }}
          >
            <Defs>
              <RadialGradient id={gradId} cx="50%" cy="50%" r="50%">
                <Stop offset={0} stopColor="#FFFFFF" stopOpacity={look.spotStop} />
                <Stop offset={1} stopColor="#FFFFFF" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={rs(SPOT) / 2} cy={rs(SPOT) / 2} r={rs(SPOT) / 2} fill={`url(#${gradId})`} />
          </Svg>
          {children}
          <Text numberOfLines={titleLines} style={[styles.title, { color: look.ink }, titleLines === 2 && { top: rs(142), right: rs(6), fontSize: rs(17), lineHeight: rs(22) }, wide && styles.wideTitle]}>
            {title}
          </Text>
          <Text numberOfLines={2} style={[styles.sub, { color: look.ink }, wide && styles.wideSub]}>
            {sub}
          </Text>
        </LinearGradient>
      </LinearGradient>
    </Pressable>
  );
}

// Figma rotation is counter-clockwise around the node's top-left corner;
// RN rotates clockwise, so the sign flips and the origin is pinned top-left.
// (−1 compensates for the 1 pt hairline the fill sits inside.)
function placed(x: number, y: number, w: number, h: number, figmaRot: number) {
  return {
    position: "absolute" as const,
    left: rs(x - 1),
    top: rs(y - 1),
    width: rs(w),
    height: rs(h),
    transformOrigin: "top left",
    transform: [{ rotate: `${-figmaRot}deg` }],
  };
}

// The «Королевские манеры» mark (crown + bow tie), sized like the old crown.
// Both mode tiles share one art box so the pair reads as a set.
const ART_H = 88;

function MannersArt({ look }: { look: Look }) {
  // Centred in the space above the title.
  return (
    <View pointerEvents="none" style={styles.markSlot}>
      <MannersMark height={rs(ART_H)} color={look.mask} />
    </View>
  );
}

// «My Studio» tile art: the quill in one flat ink, no gradient — the same
// solid colour as the manners mark next to it.
function StudioArt({ mode, color }: { mode: Mode; color: string }) {
  const flat = { ...QUILL, light: [color, color, color], dark: [color, color, color] };
  return (
    <View pointerEvents="none" style={styles.markSlot}>
      <SvgXml xml={themedSvg(flat, mode)} width={rs(ART_H * (58 / 53))} height={rs(ART_H)} />
    </View>
  );
}

// «Тосты» tile art: two flutes clinking, one flat ink like its neighbours —
// the lower part of each bowl is filled (the drink), the rim is an outline.
function Flute() {
  return (
    <>
      {/* bowl: rounded rim corners, rounded (U) bottom */}
      <Path d="M4 1 H20 Q23 1 23 4 V12 C23 28 18 36 12 36 C6 36 1 28 1 12 V4 Q1 1 4 1 Z" fill="none" strokeWidth={3.2} strokeLinejoin="round" />
      <Path d="M1.6 13 H22.4 C22.4 28 17.6 35.4 12 35.4 C6.4 35.4 1.6 28 1.6 13 Z" stroke="none" />
      <Rect x={10.2} y={34} width={3.6} height={24} rx={1.6} stroke="none" />
      {/* foot: a dome whose sides round down to the table */}
      <Path d="M2.5 63 Q2.5 56.5 12 56.5 Q21.5 56.5 21.5 63 Q21.5 64.5 20 64.5 H4 Q2.5 64.5 2.5 63 Z" stroke="none" />
    </>
  );
}

function ToastsArt({ color }: { color: string }) {
  return (
    <View pointerEvents="none" style={styles.wideArt}>
      <Svg width={rs(100)} height={rs(96)} viewBox="0 0 100 96">
        <G fill={color} stroke={color}>
          <G transform="translate(25 26) rotate(15 24 0)">
            <Flute />
          </G>
          <G transform="translate(51 26) rotate(-15 0 0)">
            <Flute />
          </G>
          <Path d="M50 11 V1 M40 13 L33 5 M60 13 L67 5" fill="none" strokeWidth={3.2} strokeLinecap="round" />
        </G>
      </Svg>
    </View>
  );
}

export function ShowTimeModeTiles({
  mode,
  lang,
  onManners,
  onStudio,
  onToasts,
}: {
  mode: Mode;
  lang: Lang;
  onManners: () => void;
  onStudio: () => void;
  onToasts?: () => void;
}) {
  const look = LOOK[mode];
  return (
    <View style={styles.stack}>
    <View style={styles.row}>
      <ModeTile
        mode={mode}
        idSuffix="manners"
        spotX={-20}
        titleLines={2}
        title={pickLang(lang, { ru: "Королевские\nманеры", en: "Royal\nmanners", kk: "Корольдік\nәдеп" })}
        sub={pickLang(lang, { ru: "Квиз об этикете", en: "An etiquette quiz", kk: "Әдеп туралы квиз" })}
        onPress={onManners}
      >
        <MannersArt look={look} />
      </ModeTile>
      <ModeTile
        mode={mode}
        idSuffix="studio"
        spotX={-20}
        titleLines={2}
        title={"My\nStudio"}
        sub={pickLang(lang, { ru: "Свои выступления", en: "Your own speeches", kk: "Өз сөздеріңіз" })}
        onPress={onStudio}
      >
        <StudioArt mode={mode} color={look.mask} />
      </ModeTile>
    </View>
    {onToasts ? (
      <View style={styles.row}>
        <ModeTile
          mode={mode}
          idSuffix="toasts"
          spotX={-30}
          wide
          title={pickLang(lang, { ru: "Тосты", en: "Toasts", kk: "Тосттар" })}
          sub={pickLang(lang, { ru: "Готовые тосты на любой случай", en: "Ready toasts for any occasion", kk: "Кез келген жағдайға дайын тосттар" })}
          onPress={onToasts}
        >
          <ToastsArt color={look.mask} />
        </ModeTile>
      </View>
    ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  markSlot: { position: "absolute", left: 0, right: 0, top: 30, alignItems: "center" },
  row: { flexDirection: "row", gap: 12 },
  stack: { gap: 12 },
  wideArt: { position: "absolute", right: 18, top: 0, bottom: 0, justifyContent: "center" },
  wideTitle: { top: 34, right: 120 },
  wideSub: { top: 66, right: 120 },
  outer: { flex: 1, height: HEIGHT, borderRadius: RADIUS },
  stroke: { flex: 1, borderRadius: RADIUS, padding: 1 },
  fill: { flex: 1, borderRadius: RADIUS - 1, overflow: "hidden" },
  title: {
    position: "absolute",
    left: 17,
    right: 12,
    top: 159,
    fontSize: 22,
    lineHeight: 28,
    fontFamily: "Geologica_800ExtraBold",
    letterSpacing: -0.1,
  },
  sub: {
    position: "absolute",
    left: 17,
    right: 12,
    top: 191,
    fontSize: 12,
    lineHeight: 15,
    fontFamily: "Geologica_400Regular",
    opacity: 0.55,
  },
  sheet: { borderRadius: 12, overflow: "hidden" },
  bar: { position: "absolute", height: 4, borderRadius: 2 },
  hint: {
    position: "absolute",
    left: 10,
    top: 50,
    width: 74,
    height: 20,
    borderRadius: 6,
    backgroundColor: "#FFD857",
  },
  dash: {
    position: "absolute",
    top: 8,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(58,42,5,0.75)",
  },
  whisper: {
    position: "absolute",
    left: 117,
    top: 123,
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  wbar: { position: "absolute", width: 3, borderRadius: 1.5 },
});
