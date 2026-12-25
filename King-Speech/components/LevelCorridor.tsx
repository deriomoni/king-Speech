// «Коридор» — the story-style quote curtain before a level (Figma 37:5228):
// a bar fills over the duration, a cream card with Oscar and a quote, and
// holding anywhere pauses the countdown.
//
// Shown before interview and tongue-twister levels, and on the way from the
// tongue twisters into Show Time. Plan rules (TestFlight report, Dec 2026):
//   • free — full length; this is where the corridor ad will go (TODO(ads));
//   • Royal / Emperor — twice as fast, and Settings can switch corridors off.
// When the time is up the screen dims slightly, then the level opens and the
// dim fades away over it — a soft hand-over into the level.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import Animated, { FadeOut, Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import OscarMascot from "@/components/OscarMascot";
import { useTheme } from "@/context/ThemeContext";
import { pickLang, type Lang } from "@/context/LangContext";
import { useSettings } from "@/context/SettingsContext";
import { usePlan } from "@/lib/subscription";
import { rs } from "@/lib/responsive";
import { loadSeen, markSeen, pickLeastSeen } from "@/lib/seenRotation";

// Warm the corridor history so the first pick already knows what was seen.
loadSeen("corridor");

export type CorridorKind = "interview" | "tongue" | "showtime" | "vocabulary";

const BASE_MS = 3500;
const DIM_MS = 320;
const DIM_TO = 0.45;
/** exit of the dim: from DIM_TO (not FadeOut's 1) down to nothing */
const dimOut = () => {
  "worklet";
  return { initialValues: { opacity: DIM_TO }, animations: { opacity: withTiming(0, { duration: 420 }) } };
};

type Quote = { id: string; kinds: CorridorKind[]; text: Record<Lang, string>; by: Record<Lang, string> };

// A pool per corridor kind; the one shown is the least recently seen, so the
// corridor quote changes from level to level.
const QUOTES: Quote[] = [
  { id: "socrates", kinds: ["interview"],
    text: { ru: "Заговори, чтобы я тебя увидел.", en: "Speak, so that I may see you.", kk: "Сөйле, сені көрейін." },
    by: { ru: "Сократ", en: "Socrates", kk: "Сократ" } },
  { id: "epictetus", kinds: ["interview"],
    text: { ru: "У нас два уха и один рот, чтобы слушать больше, чем говорить.", en: "We have two ears and one mouth so that we can listen twice as much as we speak.", kk: "Бізде екі құлақ пен бір ауыз бар — сөйлегеннен гөрі көбірек тыңдау үшін." },
    by: { ru: "Эпиктет", en: "Epictetus", kk: "Эпиктет" } },
  { id: "confucius", kinds: ["interview"],
    text: { ru: "Благородный человек скромен в словах, но щедр в делах.", en: "The superior man is modest in his speech, but exceeds in his actions.", kk: "Асыл адам сөзде кішіпейіл, ал істе жомарт." },
    by: { ru: "Конфуций", en: "Confucius", kk: "Конфуций" } },
  { id: "drucker", kinds: ["interview"],
    text: { ru: "Самое важное в общении — услышать то, что не было сказано.", en: "The most important thing in communication is hearing what isn't said.", kk: "Қарым-қатынаста ең маңыздысы — айтылмағанды есту." },
    by: { ru: "Питер Друкер", en: "Peter Drucker", kk: "Питер Друкер" } },
  { id: "humes", kinds: ["interview", "showtime"],
    text: { ru: "Искусство общения — это язык лидерства.", en: "The art of communication is the language of leadership.", kk: "Қарым-қатынас өнері — көшбасшылық тілі." },
    by: { ru: "Джеймс Хьюмс", en: "James Humes", kk: "Джеймс Хьюмс" } },
  { id: "boileau", kinds: ["tongue"],
    text: { ru: "Кто ясно мыслит, тот ясно излагает.", en: "What is well conceived is clearly said.", kk: "Анық ойлаған адам анық жеткізеді." },
    by: { ru: "Никола Буало", en: "Nicolas Boileau", kk: "Никола Буало" } },
  { id: "quintilian", kinds: ["tongue", "interview", "vocabulary"],
    text: { ru: "Говори не так, чтобы тебя можно было понять, а так, чтобы тебя невозможно было не понять.", en: "Aim not at being possible to understand, but at being impossible to misunderstand.", kk: "Сізді түсінуге болатындай емес, түсінбеу мүмкін болмайтындай сөйлеңіз." },
    by: { ru: "Квинтилиан", en: "Quintilian", kk: "Квинтилиан" } },
  { id: "syrus", kinds: ["tongue"],
    text: { ru: "Речь — зеркало души.", en: "Speech is the mirror of the soul.", kk: "Сөз — жанның айнасы." },
    by: { ru: "Публилий Сир", en: "Publilius Syrus", kk: "Публилий Сир" } },
  { id: "twain-pause", kinds: ["tongue", "showtime"],
    text: { ru: "Точное слово действует сильно, но ни одно слово не сравнится с вовремя сделанной паузой.", en: "The right word may be effective, but no word was ever as effective as a rightly timed pause.", kk: "Дәл сөздің күші зор, бірақ дер кезінде жасалған үзілістен күшті сөз жоқ." },
    by: { ru: "Марк Твен", en: "Mark Twain", kk: "Марк Твен" } },
  { id: "angelou", kinds: ["tongue", "showtime"],
    text: { ru: "Слова значат больше, чем написано на бумаге. Глубокий смысл им даёт человеческий голос.", en: "Words mean more than what is set down on paper. It takes the human voice to infuse them with deeper meaning.", kk: "Сөздің мәні қағазда жазылғаннан тереңірек. Оған тереңдікті адамның дауысы береді." },
    by: { ru: "Майя Энджелоу", en: "Maya Angelou", kk: "Майя Энджелоу" } },
  { id: "emerson", kinds: ["showtime"],
    text: { ru: "Все великие ораторы сначала были плохими ораторами.", en: "All the great speakers were bad speakers at first.", kk: "Барлық ұлы шешендер алғашында нашар сөйлеген." },
    by: { ru: "Ральф Уолдо Эмерсон", en: "Ralph Waldo Emerson", kk: "Ральф Уолдо Эмерсон" } },
  { id: "twain-impromptu", kinds: ["showtime"],
    text: { ru: "Чтобы подготовить хороший экспромт, мне обычно нужно больше трёх недель.", en: "It usually takes me more than three weeks to prepare a good impromptu speech.", kk: "Жақсы суырыпсалма сөзге дайындалу үшін маған әдетте үш аптадан көп уақыт керек." },
    by: { ru: "Марк Твен", en: "Mark Twain", kk: "Марк Твен" } },
  { id: "wittgenstein", kinds: ["vocabulary"],
    text: { ru: "Границы моего языка означают границы моего мира.", en: "The limits of my language mean the limits of my world.", kk: "Менің тілімнің шекарасы — менің әлемімнің шекарасы." },
    by: { ru: "Людвиг Витгенштейн", en: "Ludwig Wittgenstein", kk: "Людвиг Витгенштейн" } },
  { id: "twain-word", kinds: ["vocabulary"],
    text: { ru: "Разница между почти верным словом и верным — как между светлячком и молнией.", en: "The difference between the almost right word and the right word is the difference between the lightning bug and the lightning.", kk: "Дәл дерлік сөз бен дәл сөздің айырмасы — жарқырауық қоңыз бен найзағайдың айырмасындай." },
    by: { ru: "Марк Твен", en: "Mark Twain", kk: "Марк Твен" } },
  { id: "goethe", kinds: ["vocabulary"],
    text: { ru: "Кто не знает чужих языков, ничего не знает о своём собственном.", en: "Those who know nothing of foreign languages know nothing of their own.", kk: "Бөтен тілді білмеген адам өз тілін де білмейді." },
    by: { ru: "Иоганн Вольфганг Гёте", en: "Johann Wolfgang von Goethe", kk: "Иоганн Вольфганг Гёте" } },
];

const OSCAR: Record<CorridorKind, "hi" | "happy"> = { interview: "hi", tongue: "happy", showtime: "happy", vocabulary: "happy" };

/**
 * Whether to show the corridor and for how long, from the plan and Settings.
 * `ready` is false while the plan is still loading from storage.
 */
export function useCorridor(): { ready: boolean; show: boolean; durationMs: number; paid: boolean } {
  const plan = usePlan();
  const { settings, isLoaded } = useSettings();
  const paid = plan === "royal" || plan === "emperor";
  return {
    ready: plan !== null && isLoaded,
    paid,
    show: !(paid && settings.hideCorridors),
    durationMs: paid ? BASE_MS / 2 : BASE_MS,
  };
}

export default function LevelCorridor({
  kind,
  lang,
  topPad,
  bottomPad,
  durationMs,
  onDone,
  onExit,
}: {
  kind: CorridorKind;
  lang: Lang;
  topPad: number;
  bottomPad: number;
  durationMs: number;
  onDone: () => void;
  onExit: () => void;
}) {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const [elapsed, setElapsed] = useState(0);
  const pausedRef = useRef(false);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const dim = useSharedValue(0);
  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.value }));

  useEffect(() => {
    const STEP = 50;
    const id = setInterval(() => {
      if (pausedRef.current) return;
      setElapsed((e) => {
        const next = e + STEP;
        if (next >= durationMs && !doneRef.current) {
          doneRef.current = true;
          dim.value = withTiming(DIM_TO, { duration: DIM_MS, easing: Easing.in(Easing.quad) });
          setTimeout(() => onDoneRef.current(), DIM_MS);
        }
        return Math.min(next, durationMs);
      });
    }, STEP);
    return () => clearInterval(id);
  }, [durationMs]);

  const [q] = useState<Quote>(() => {
    const pick = pickLeastSeen("corridor", QUOTES.filter((x) => x.kinds.includes(kind)), 1)[0] ?? QUOTES[0];
    markSeen("corridor", [pick.id]);
    return pick;
  });
  const quote = q.text[lang] ?? q.text.ru;
  const author = q.by[lang] ?? q.by.ru;
  const progress = elapsed / durationMs;

  return (
    <View style={[st.corridor, { backgroundColor: theme.bg }]}>
      <Pressable
        style={st.corridorPress}
        onPressIn={() => { pausedRef.current = true; }}
        onPressOut={() => { pausedRef.current = false; }}
        accessibilityLabel={pickLang(lang, { ru: "Удерживай, чтобы поставить на паузу", en: "Hold to pause", kk: "Кідірту үшін басып тұрыңыз" })}
      >
        <View style={[st.storyTrack, { top: topPad - rs(9), backgroundColor: isDark ? "rgba(240,238,233,0.25)" : "rgba(38,38,40,0.15)" }]}>
          <View style={[st.storyFill, { width: `${progress * 100}%`, backgroundColor: theme.text }]} />
        </View>

        <Animated.View exiting={FadeOut.duration(420)} style={st.corridorCard}>
          <View style={st.corridorArt}>
            <OscarMascot emotion={OSCAR[kind]} size={rs(220)} tight />
          </View>
          <Text style={st.corridorQuote}>{quote}</Text>
          <Text style={st.corridorAuthor}>{`- ${author}`}</Text>
        </Animated.View>

        <Text style={[st.corridorHint, { bottom: bottomPad + rs(33), color: isDark ? "rgba(240,238,233,0.35)" : theme.textMuted }]}>
          {pickLang(lang, { ru: "Удерживай экран, чтобы поставить на паузу", en: "Hold the screen to pause", kk: "Кідірту үшін экранды басып тұрыңыз" })}
        </Text>
      </Pressable>

      <Pressable
        onPress={onExit}
        hitSlop={14}
        style={({ pressed }) => [st.corridorClose, { top: topPad + rs(10), opacity: pressed ? 0.6 : 1 }]}
        accessibilityRole="button"
        accessibilityLabel={pickLang(lang, { ru: "Выйти", en: "Exit", kk: "Шығу" })}
      >
        <Ionicons name="close" size={rs(22)} color={theme.text} />
      </Pressable>

      {/* Hand-over dim: darkens at the end, fades out over the opening level */}
      <Animated.View
        pointerEvents="none"
        exiting={dimOut}
        style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }, dimStyle]}
      />
    </View>
  );
}

const st = StyleSheet.create({
  // Outer plain View carries absolute fill + zIndex; layout animations live on
  // inner views only.
  corridor: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 200,
    elevation: 200,
  },
  corridorPress: { flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 80 },
  storyTrack: { position: "absolute", left: 16, right: 16, height: 3, borderRadius: 1.5, overflow: "hidden" },
  storyFill: { height: 3, borderRadius: 1.5 },
  corridorClose: { position: "absolute", right: 22, width: 24, height: 24, alignItems: "center", justifyContent: "center" },
  corridorCard: {
    width: 322,
    backgroundColor: "#F0EEE9",
    borderWidth: 2,
    borderColor: "#262628",
    borderRadius: 22,
    padding: 15,
    paddingBottom: 24,
  },
  corridorArt: { width: 288, height: 288, borderRadius: 22, backgroundColor: "#262628", alignItems: "center", justifyContent: "center" },
  corridorQuote: {
    fontFamily: "Geologica_900Black",
    fontSize: 24,
    lineHeight: 28.8,
    letterSpacing: -0.12,
    color: "#262628",
    marginTop: 18,
    paddingHorizontal: 4,
  },
  corridorAuthor: {
    fontFamily: "Geologica_700Bold",
    fontSize: 14,
    color: "rgba(38,38,40,0.55)",
    marginTop: 16,
    paddingHorizontal: 4,
  },
  corridorHint: { position: "absolute", left: 0, right: 0, textAlign: "center", fontFamily: "Geologica_600SemiBold", fontSize: 12 },
});
