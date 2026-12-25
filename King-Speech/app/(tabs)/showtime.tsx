import type { ComponentRef } from "react";
// Show Time tab — Figma "Screen / 03b · Show Time — full" (17:660 dark, 17:759 light).
import { rs } from "@/lib/responsive";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  TextInput,
  useWindowDimensions,
} from "react-native";
import OverscrollFill from "@/components/OverscrollFill";
import { EdgeScale, EdgeScaleProvider, useEdgeScroll } from "@/components/EdgeScale";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "@/lib/haptics";
import { router, useFocusEffect } from "expo-router";
import { getSpeechThemes } from "@/app/showtime-stage";
import { useLang, pickLang } from "@/context/LangContext";
import { useTheme } from "@/context/ThemeContext";
import { ThemeCoverGallery, COVER_CARD, COVER_CY } from "@/components/showtime/ThemeCoverGallery";
import { CoverFlight, previewRect, type CoverRect } from "@/components/showtime/CoverFlight";
import { markFlightLaunch, subscribeFlightReturn } from "@/components/showtime/coverFlightStore";
import { showtimeCover, showtimeCoverFocusY } from "@/constants/showtimeCovers";
import { ShowTimeLogo } from "@/components/showtime/ShowTimeLogo";
import { OpenCatalogIcon, SearchIcon } from "@/components/showtime/ShowTimeIcons";
import { ShowTimeModeTiles } from "@/components/showtime/ModeTiles";
import {
  THEME_CATEGORIES,
  categoryOf,
  type ThemeCategoryId,
} from "@/components/showtime/themeCategories";
import { openShowTimeStage, ShowTimeStartButton } from "@/components/showtime/useShowTimeEntry";
import { useGame } from "@/context/GameContext";
import { useRoyalAccess } from "@/lib/subscription";
import { subscribeShowTimeTheme, takePendingShowTimeTheme } from "@/components/showtime/themeSelection";

// Cover corner radius as a share of the side — matches the theme catalog shape.
const COVER_ROUND = 0.3;

const CAROUSEL_COUNT = 10;
const COLLAPSED_TILES = 6;

// "#RRGGBB" + alpha → rgba() (used to fade the catalog veil into the card colour).
function withAlpha(hex: string, a: number) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const v = parseInt(m[1], 16);
  return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`;
}

export default function ShowTimeScreen() {
  const insets = useSafeAreaInsets();
  const { lang } = useLang();
  const openCatalog = () => router.push("/theme-catalog");
  // Without the Royal plan the catalog block is a doorway only: its tabs and
  // covers don't switch anything, they all lead to the (locked) catalog screen.
  const { hasRoyal } = useRoyalAccess();
  const { theme: c, themeMode } = useTheme();
  const isLight = themeMode === "light";
  const { width: winW } = useWindowDimensions();
  // First Show Time of the day is free; further entries cost coins — paid on
  // the theme preview's start button, not here (this only opens the preview).
  const { showTimeFreeAvailable } = useGame();

  // Figma tokens not in ThemeContext.
  const stroke = isLight ? "rgba(38,38,40,0.08)" : "rgba(240,238,233,0.06)"; // stroke/shape
  const inkFaint = isLight ? "rgba(38,38,40,0.35)" : "rgba(240,238,233,0.35)"; // showtime/ink-faint
  // dark: plain app background, like every other screen (the grey mid band looked washed out)
  const bgMid = isLight ? c.bgSecondary : c.bg;

  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState<ThemeCategoryId>("popular");
  const [expanded, setExpanded] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const catalogY = useRef(0);

  const topPad = Platform.OS === "web" ? 54 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { scrollY: edgeScrollY, onScroll: onEdgeScroll } = useEdgeScroll();

  const speechThemes = getSpeechThemes(lang);
  const ALL_KEYS = useMemo(() => Object.keys(speechThemes), [speechThemes]);
  const BASE_KEYS = useMemo(() => ALL_KEYS.slice(0, CAROUSEL_COUNT), [ALL_KEYS]);
  const [selectedKey, setSelectedKey] = useState<string>(() => BASE_KEYS[0]);
  const safeKey = speechThemes[selectedKey] ? selectedKey : BASE_KEYS[0];

  // A theme picked on the full catalog screen (app/theme-catalog.tsx).
  useEffect(() => {
    const apply = (key: string) => {
      takePendingShowTimeTheme();
      setSelectedKey(key);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    };
    const pending = takePendingShowTimeTheme();
    if (pending) apply(pending);
    return subscribeShowTimeTheme(apply);
  }, []);

  // A theme picked from the catalog that is not among the "актуальные" ones is
  // put at the front of the carousel, so the carousel always holds the selection.
  const carouselKeys = useMemo(
    () => (BASE_KEYS.includes(safeKey) ? BASE_KEYS : [safeKey, ...BASE_KEYS.slice(0, CAROUSEL_COUNT - 1)]),
    [BASE_KEYS, safeKey],
  );
  const selectedIdx = Math.max(0, carouselKeys.indexOf(safeKey));
  const theme = speechThemes[safeKey];
  const randomSpeech = theme.speeches[0];

  const q = query.trim().toLowerCase();
  const catalogKeys = useMemo(() => {
    if (q) return ALL_KEYS.filter((k) => speechThemes[k].title.toLowerCase().includes(q));
    if (activeCat === "popular") return BASE_KEYS;
    return ALL_KEYS.filter((k) => categoryOf(k) === activeCat);
  }, [q, activeCat, ALL_KEYS, BASE_KEYS, speechThemes]);
  const canCollapse = catalogKeys.length > COLLAPSED_TILES;
  const showAll = expanded || !canCollapse;
  const visibleTiles = showAll ? catalogKeys : catalogKeys.slice(0, COLLAPSED_TILES);

  const cardW = Math.min(winW, rs(480)) - rs(40); // matches the scaled scroll column
  const tileSize = Math.floor((cardW - rs(4 + 34 + 16)) / 3);

  const haptic = () => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
  };

  // «Начать выступление»: the centre cover flies into the theme preview; the
  // preview's X flies it back.
  const galleryRef = useRef<ComponentRef<typeof View>>(null);
  const [flight, setFlight] = useState<{ levelId: string; cover: CoverRect; dir: "out" | "back" } | null>(null);
  const stagePad = Platform.OS === "web" ? 67 : insets.top; // the stage screen's top inset
  useFocusEffect(
    React.useCallback(() => {
      setFlight((f) => (f?.dir === "back" ? f : null));
    }, []),
  );
  const measureCover = (cb: (r: CoverRect) => void) => {
    const node = galleryRef.current;
    if (!node) return;
    node.measureInWindow((x, y, w) =>
      cb({ x: x + w / 2 - COVER_CARD / 2, y: y + COVER_CY - COVER_CARD / 2, w: COVER_CARD, h: COVER_CARD }),
    );
  };
  useEffect(
    () =>
      subscribeFlightReturn((origin, levelId) => {
        if (origin !== "showtime") return;
        measureCover((cover) => setFlight({ levelId, cover, dir: "back" }));
      }),

    [],
  );
  const startShow = () => {
    if (flight) return;
    const levelId = theme.levelId;
    if (!galleryRef.current) {
      openShowTimeStage(levelId);
      return;
    }
    haptic();
    measureCover((cover) => setFlight({ levelId, cover, dir: "out" }));
  };
  const onFlightDone = () => {
    if (!flight) return;
    if (flight.dir === "out") {
      markFlightLaunch("showtime", flight.levelId);
      openShowTimeStage(flight.levelId);
    } else {
      setFlight(null);
    }
  };

  const handleCarouselSelect = (idx: number) => {
    const key = carouselKeys[idx];
    if (key) setSelectedKey(key);
    haptic();
  };

  const handleTilePress = (key: string) => {
    setSelectedKey(key);
    haptic();
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const durationLine =
    theme.timerSeconds !== null
      ? pickLang(lang, {
          ru: `${theme.timerSeconds} сек выступления`,
          en: `${theme.timerSeconds} sec speech`,
          kk: `${theme.timerSeconds} секундтық сөз`,
        })
      : pickLang(lang, { ru: "1-2 мин выступления", en: "1-2 min speech", kk: "1–2 минуттық сөз" });

  return (
    <EdgeScaleProvider scrollY={edgeScrollY} topEdge={topPad + rs(8)} bottomEdge={bottomPad + rs(84)}>
    <View style={[st.container, { backgroundColor: c.backingTop }]}>
      <Animated.ScrollView
        ref={scrollRef as any}
        onScroll={onEdgeScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={st.scrollOuter}
        showsVerticalScrollIndicator={false}
      >
        <OverscrollFill top={c.bg} bottom={c.backingBottom} />
        {/* Top plate (Figma "Top panel" 374:1125): everything down to the catalog,
            rounded bottom corners 32, 1.5 pt panelStroke hairline. */}
        <View style={[st.plate, { borderColor: c.panelStroke, backgroundColor: c.bg }]}>
          <LinearGradient
            colors={[c.bg, bgMid, c.bg]}
            style={st.plateFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            pointerEvents="none"
          />
        <View style={[st.scroll, { paddingTop: topPad + rs(5), paddingBottom: rs(20) }]}>
        {/* Header: logo + search */}
        <EdgeScale entering={FadeIn.duration(400)} style={st.headerRow}>
          <ShowTimeLogo width={rs(83)} color={isLight ? c.text : c.accent} />
          <View style={[st.search, { backgroundColor: c.cardBorder, borderColor: stroke }]}>
            <TextInput
              value={query}
              onChangeText={(v) => {
                setQuery(v);
                setExpanded(false);
              }}
              onSubmitEditing={() => scrollRef.current?.scrollTo({ y: catalogY.current - rs(12), animated: true })}
              placeholder={pickLang(lang, { ru: "Найти тему", en: "Find a topic", kk: "Тақырып іздеу" })}
              placeholderTextColor={c.textMuted}
              returnKeyType="search"
              style={[st.searchInput, { color: c.text }, Platform.OS === "web" && ({ outlineStyle: "none" } as any)]}
            />
            <SearchIcon color={c.text} />
          </View>
        </EdgeScale>

        <EdgeScale>
        <Text style={[st.sectionHeading, { color: c.text }]}>
          {pickLang(lang, { ru: "Актуальные темы для тебя", en: "Trending topics for you", kk: "Сіз үшін өзекті тақырыптар" })}
        </Text>
        </EdgeScale>

        <EdgeScale entering={FadeInDown.delay(150).duration(400)} style={st.galleryBleed}>
          <View ref={galleryRef} collapsable={false}>
            <ThemeCoverGallery
              themes={carouselKeys.map((k) => speechThemes[k])}
              selectedIdx={selectedIdx}
              onSelect={handleCarouselSelect}
            />
          </View>
        </EdgeScale>

        {/* Selected theme */}
        <EdgeScale>
        <View style={st.themeInfo}>
          <View style={st.titleRow}>
            <Text style={[st.themeTitle, { color: c.accentInk }]} numberOfLines={2}>
              {lang === "en" ? `“${theme.title}”` : `«${theme.title}»`}
            </Text>
            <Text style={[st.counter, { color: inkFaint }]}>
              {selectedIdx + 1} / {carouselKeys.length}
            </Text>
          </View>
          <Text style={[st.desc, { color: c.textMuted }]}>{durationLine}</Text>
          {randomSpeech?.lines?.[0] ? (
            <Text style={[st.desc, { color: c.textMuted }]} numberOfLines={1}>
              {randomSpeech.lines[0]}
            </Text>
          ) : null}
        </View>
        </EdgeScale>

        <EdgeScale>
        <ShowTimeStartButton onPress={startShow} free={showTimeFreeAvailable} lang={lang} />
        </EdgeScale>

        {/* Каталог тем */}
        <EdgeScale onLayout={(e) => (catalogY.current = e.nativeEvent.layout.y)}>
        <View
          style={[st.catalog, { backgroundColor: c.card, borderColor: stroke }]}
        >
          <View style={st.catalogHead}>
            <Text style={[st.catalogTitle, { color: c.text }]}>
              {q
                ? pickLang(lang, { ru: `Найдено: ${catalogKeys.length}`, en: `Found: ${catalogKeys.length}`, kk: `Табылды: ${catalogKeys.length}` })
                : pickLang(lang, { ru: "Каталог тем", en: "Topic catalog", kk: "Тақырыптар каталогы" })}
            </Text>
            {/* ↗ opens the full catalog screen (Figma 399:1177). */}
            <Pressable hitSlop={rs(10)} onPress={openCatalog} accessibilityRole="button">
              <OpenCatalogIcon color={c.text} />
            </Pressable>
          </View>

          {!q && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              alwaysBounceHorizontal={false}
              style={st.tabsScroll}
              contentContainerStyle={st.tabs}
            >
              {THEME_CATEGORIES.map((cat) => {
                const active = cat.id === activeCat;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => {
                      if (!hasRoyal) return openCatalog();
                      setActiveCat(cat.id);
                      setExpanded(false);
                      haptic();
                    }}
                    style={st.tab}
                  >
                    <Text
                      style={[
                        st.tabText,
                        active
                          ? { color: c.text, fontFamily: "Geologica_800ExtraBold" }
                          : { color: c.textMuted, fontFamily: "Geologica_700Bold" },
                      ]}
                    >
                      {pickLang(lang, cat)}
                    </Text>
                    <View style={[st.tabUnderline, { backgroundColor: active ? c.accent : "transparent" }]} />
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {catalogKeys.length === 0 ? (
            <Text style={[st.empty, { color: c.textMuted }]}>
              {pickLang(lang, { ru: "Ничего не найдено", en: "Nothing found", kk: "Ештеңе табылмады" })}
            </Text>
          ) : (
            <View style={st.grid}>
              {visibleTiles.map((k, i) => {
                const sel = k === safeKey;
                return (
                  <Pressable
                    key={k}
                    onPress={() => (hasRoyal ? handleTilePress(k) : openCatalog())}
                    style={({ pressed }) => [
                      st.tile,
                      {
                        width: tileSize,
                        height: tileSize,
                        borderRadius: tileSize * COVER_ROUND,
                        backgroundColor: "transparent",
                        paddingLeft: rs(11),
                        paddingBottom: rs(12),
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Image
                      source={showtimeCover(k)}
                      style={[st.tilePhoto, { width: tileSize, height: tileSize, borderRadius: tileSize * COVER_ROUND }]}
                      resizeMode="cover"
                    />
                    <LinearGradient
                      colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.62)"]}
                      style={st.tileShade}
                      pointerEvents="none"
                    />
                    <Text style={[st.tileText, { color: "#FFFFFF" }]} numberOfLines={3}>
                      {speechThemes[k].title}
                    </Text>
                    {/* The photo fills the whole square; the selection ring sits on top. */}
                    {sel && <View pointerEvents="none" style={[st.tileRing, { borderColor: c.text, borderRadius: tileSize * COVER_ROUND }]} />}
                  </Pressable>
                );
              })}
            </View>
          )}

          {canCollapse && !showAll && (
            <View pointerEvents="box-none" style={[st.veilWrap, { top: rs(17 + 22 + 14 + 27 + 18 + 1) + tileSize }]}>
              <LinearGradient
                pointerEvents="none"
                colors={[withAlpha(c.card, 0.2), withAlpha(c.card, 0.85), c.card]}
                locations={[0, 0.45, 1]}
                style={StyleSheet.absoluteFill}
              />
              <Pressable onPress={openCatalog} style={st.seeAll} hitSlop={rs(6)}>
                <Text style={[st.seeAllText, { color: c.text }]}>
                  {pickLang(lang, { ru: "Смотреть все темы", en: "See all topics", kk: "Барлық тақырыптар" })}
                </Text>
              </Pressable>
            </View>
          )}
          {canCollapse && showAll && (
            <Pressable onPress={() => setExpanded(false)} style={[st.seeAll, st.seeAllInline]}>
              <Text style={[st.seeAllText, { color: c.text }]}>{pickLang(lang, { ru: "Свернуть", en: "Show less", kk: "Жию" })}</Text>
            </Pressable>
          )}
        </View>
        </EdgeScale>
        </View>
        </View>

        {/* Backing (Figma 402:1303) under the plate: black in dark, #CFCECA→#FFFFFF in light. */}
        <View style={[st.backingWrap, { paddingBottom: bottomPad + rs(120) }]}>
          <LinearGradient
            colors={[c.backingTop, c.backingMid, c.backingBottom]}
            locations={[0, 0.65, 1]}
            style={st.backing}
            pointerEvents="none"
          />
          {/* Modes · bento (380:1122): «Королевские манеры» + «My Studio» */}
          <View style={st.backingInner}>
            <EdgeScale>
            <ShowTimeModeTiles
              mode={isLight ? "light" : "dark"}
              lang={lang}
              onManners={() => router.push("/manners")}
              onStudio={() => router.push("/author")}
              onToasts={() => router.push("/toasts")}
            />
            </EdgeScale>
          </View>
        </View>
      </Animated.ScrollView>

      {flight && (
        <CoverFlight
          key={flight.levelId + flight.dir}
          source={showtimeCover(flight.levelId)}
          cover={flight.cover}
          coverRadius={COVER_CARD * 0.3} // the gallery card's corner (RADII = 0.3·card)
          focusY={showtimeCoverFocusY(flight.levelId)}
          preview={previewRect(winW, stagePad)}
          direction={flight.dir}
          delay={flight.dir === "back" ? 320 : 0}
          bg={c.bg}
          onDone={onFlightDone}
        />
      )}
    </View>
    </EdgeScaleProvider>
  );
}

const st = StyleSheet.create({
  container: { flex: 1 },
  scrollOuter: { flexGrow: 1 },
  plate: {
    borderWidth: 1.5,
    borderTopWidth: 0,
    marginHorizontal: -1.5,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: "hidden",
    zIndex: 1,
  },
  plateFill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  scroll: { paddingHorizontal: 20, width: "100%", maxWidth: 480, alignSelf: "center" },
  // The cover flow spans the full content width (outer cards cut by the screen edges).
  galleryBleed: { marginHorizontal: -20 },
  backingWrap: { flexGrow: 1, paddingTop: 28 },
  backing: { position: "absolute", top: -40, left: 0, right: 0, bottom: 0 },
  backingInner: { paddingHorizontal: 20, width: "100%", maxWidth: 480, alignSelf: "center" },

  headerRow: { flexDirection: "row", alignItems: "center", gap: 15, paddingLeft: 4, marginBottom: 8 },
  search: {
    flex: 1,
    height: 44,
    borderRadius: 32,
    borderWidth: 2,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 17,
    paddingRight: 17,
    gap: 8,
  },
  searchInput: { flex: 1, height: 40, fontSize: 15, fontFamily: "Geologica_600SemiBold", padding: 0 },

  // 8 (header) + 12 above = 20 below: the gallery stage has 14×1.45 ≈ 20pt of air over the cover
  sectionHeading: { fontSize: 16, fontFamily: "Geologica_800ExtraBold", textAlign: "center", marginTop: 12, marginBottom: 0 },

  themeInfo: { paddingHorizontal: 4, marginTop: 8 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 6 },
  themeTitle: { flex: 1, fontSize: 24, letterSpacing: -0.12, fontFamily: "Geologica_800ExtraBold" },
  counter: { fontSize: 11, fontFamily: "Geologica_400Regular", marginTop: 10 },
  desc: { fontSize: 13, lineHeight: 15.6, fontFamily: "Geologica_600SemiBold" },

  catalog: {
    marginTop: 32,
    borderRadius: 22,
    borderWidth: 2,
    paddingTop: 15,
    paddingHorizontal: 17,
    paddingBottom: 29,
    overflow: "hidden",
  },
  catalogHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 22 },
  catalogTitle: { fontSize: 18, letterSpacing: -0.09, fontFamily: "Geologica_800ExtraBold" },
  tabsScroll: { marginTop: 14, marginHorizontal: -17 },
  tabs: { paddingHorizontal: 17, gap: 20 },
  tab: { alignItems: "stretch" },
  tabText: { fontSize: 14, lineHeight: 18 },
  tabUnderline: { height: 3, borderRadius: 1.5, marginTop: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 18 },
  tile: { borderRadius: 22, overflow: "hidden", justifyContent: "flex-end" },
  tilePhoto: { position: "absolute", left: 0, top: 0, borderRadius: 22 },
  tileRing: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 22, borderWidth: 1.5 },
  tileShade: { position: "absolute", left: 0, right: 0, bottom: 0, height: "60%" },
  tileText: { fontSize: 12, lineHeight: 13, fontFamily: "Geologica_800ExtraBold" },
  empty: { fontSize: 13, fontFamily: "Geologica_600SemiBold", marginTop: 24, textAlign: "center" },
  veilWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 13,
  },
  seeAll: { height: 44, paddingLeft: 22, paddingRight: 20, borderRadius: 32, justifyContent: "center" },
  seeAllInline: { alignSelf: "center", marginTop: 12, marginBottom: -16 },
  seeAllText: { fontSize: 15, fontFamily: "Geologica_800ExtraBold" },
});
