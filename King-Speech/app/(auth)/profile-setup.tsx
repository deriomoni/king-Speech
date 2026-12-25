// Sign-up, step 1 — a short scene on black, hosted by Oscar:
//   3 s of pure black, then Oscar (voiced): «Ах да, где же мои манеры? Забыл
//   представиться. Я Оскар.» → «А как зовут тебя?»
//   → Oscar steps away, the question settles as the title, the name field appears
//   → (return key) Oscar again: «{Имя}, рад знакомству! Пойдём, покажу тебе тут всё.»
//   → «Сколько вам лет?» with the options fading in
//   → picking one saves the draft and opens the short questionnaire.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, StatusBar, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutUp } from "react-native-reanimated";
import { useLang, pickLang } from "@/context/LangContext";
import { useAuth, type Gender } from "@/context/AuthContext";
import OscarMascot from "@/components/OscarMascot";
import { rs } from "@/lib/responsive";
import { playUi } from "@/lib/uiSound";
import { DONE, useOscarVoice } from "@/lib/oscarVoice";
import { ageIdForYears } from "@/lib/audience";

/** «17 лет», «21 год», «3 года» */
function yearsWord(n: number, lang: string): string {
  if (lang === "en") return n === 1 ? "year" : "years";
  if (lang === "kk") return "жас";
  const d = n % 10, h = n % 100;
  if (d === 1 && h !== 11) return "год";
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return "года";
  return "лет";
}

type Phase = "blank" | "hello" | "ask" | "name" | "gender" | "greet" | "age";
type L = { ru: string; en: string; kk: string };

const AGES: { id: string; label: L }[] = [
  { id: "under14", label: { ru: "до 14", en: "under 14", kk: "14-ке дейін" } },
  { id: "14-17", label: { ru: "14–17", en: "14–17", kk: "14–17" } },
  { id: "18-24", label: { ru: "18–24", en: "18–24", kk: "18–24" } },
  { id: "25-34", label: { ru: "25–34", en: "25–34", kk: "25–34" } },
  { id: "35-44", label: { ru: "35–44", en: "35–44", kk: "35–44" } },
  { id: "45-54", label: { ru: "45–54", en: "45–54", kk: "45–54" } },
  { id: "55-66", label: { ru: "55–66", en: "55–66", kk: "55–66" } },
  { id: "67plus", label: { ru: "67+", en: "67+", kk: "67+" } },
];

// How to address the player — Russian texts follow it (lib/gender).
const GENDERS: { id: Gender; label: L }[] = [
  { id: "female", label: { ru: "Женский / она", en: "Female / she", kk: "Әйел" } },
  { id: "male", label: { ru: "Мужской / он", en: "Male / he", kk: "Ер" } },
  { id: "unspecified", label: { ru: "Не указывать", en: "Prefer not to say", kk: "Көрсетпеймін" } },
];

const BLANK_MS = 3000; // pure black first — then Oscar
// The scene follows Oscar's voice: «А как зовут тебя?» shows the moment he
// starts saying it (ms into the intro recording), and each step moves on only
// after his last word plus a short beat — nothing is ever cut off.
const ASK_AT: Record<string, number> = { ru: 4800, en: 5200, kk: 4900 };
const AFTER_LINE_MS = 600;

export default function ProfileSetupScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { lang } = useLang();
  const tr = (v: L) => pickLang(lang, v);
  const { saveProfileDraft, user } = useAuth();

  const [phase, setPhase] = useState<Phase>("blank");
  const [name, setName] = useState(user?.name ?? "");
  const [age, setAge] = useState<string | null>(null);
  // not sure which range? type the exact age instead
  const [years, setYears] = useState("");
  const yearsRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const yearsN = parseInt(years, 10);
  const yearsOk = Number.isFinite(yearsN) && yearsN >= 4 && yearsN <= 110;
  const submitYears = () => {
    if (!yearsOk) return;
    Keyboard.dismiss();
    playUi("tapSoft");
    pickAge(ageIdForYears(yearsN));
  };
  const [gender, setGender] = useState<Gender | null>(null);

  const topPad = Platform.OS === "web" ? 54 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  // the scene's timeline
  useEffect(() => {
    let id: ReturnType<typeof setTimeout> | undefined;
    if (phase === "blank") id = setTimeout(() => setPhase("hello"), BLANK_MS);
    return () => {
      if (id) clearTimeout(id);
    };
  }, [phase]);

  const submitName = () => {
    if (!name.trim()) return;
    Keyboard.dismiss();
    setPhase("gender");
  };

  const pickGender = (g: Gender) => {
    setGender(g);
    setTimeout(() => setPhase("greet"), 300);
  };

  // ref, not state: two quick taps must not push the questionnaire twice
  const agePicking = useRef(false);
  const pickAge = async (id: string) => {
    if (age || agePicking.current) return;
    agePicking.current = true;
    setAge(id);
    await saveProfileDraft(name.trim(), id, gender ?? "unspecified");
    setTimeout(() => router.push("/(auth)/survey"), 350);
  };

  // coming back from the questionnaire: the age can be picked again
  useFocusEffect(
    useCallback(() => {
      agePicking.current = false;
      setAge(null);
    }, []),
  );

  // a mistap? the age goes back to the gender, the gender to the name
  // (everything stays filled in)
  const backToName = useCallback(() => {
    if (phase !== "age" && phase !== "gender") return false;
    playUi("back");
    if (phase === "age") {
      agePicking.current = false;
      setAge(null);
      setPhase("gender");
    } else {
      setPhase("name");
    }
    return true;
  }, [phase]);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", backToName);
      return () => sub.remove();
    }, [backToName]),
  );

  // his voice: the intro over «hello → ask», the greeting after the name
  const introPos = useOscarVoice("intro", phase === "hello" || phase === "ask");
  const greetPos = useOscarVoice("greet", phase === "greet");
  useEffect(() => {
    if (phase === "hello" && introPos >= (ASK_AT[lang] ?? 4800)) setPhase("ask");
  }, [phase, introPos, lang]);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout> | undefined;
    if (phase === "ask" && introPos === DONE) id = setTimeout(() => setPhase("name"), AFTER_LINE_MS);
    if (phase === "greet" && greetPos === DONE) id = setTimeout(() => setPhase("age"), AFTER_LINE_MS);
    return () => {
      if (id) clearTimeout(id);
    };
  }, [phase, introPos, greetPos]);

  const oscarLine =
    phase === "hello"
      ? tr({
          ru: "Ах да, где же мои манеры? Забыл представиться: я — Оскар.",
          en: "Oh, where are my manners? I forgot to introduce myself — I'm Oscar.",
          kk: "Айтпақшы, өзімді таныстыруды ұмытып кетіппін. Менің атым — Оскар.",
        })
      : phase === "ask"
        ? tr({ ru: "А как зовут тебя?", en: "And what's your name?", kk: "Ал сенің атың кім?" })
        : tr({
            ru: "Рад знакомству! Пойдём, покажу тебе тут всё!",
            en: "Glad to meet you! Come on, I'll show you everything here!",
            kk: "Танысқаныма қуаныштымын! Жүр, бәрін көрсетейін!",
          });
  const oscarShown = phase === "hello" || phase === "ask" || phase === "greet";

  return (
    <KeyboardAvoidingView
      style={[s.root, { paddingTop: topPad + rs(24), paddingBottom: bottomPad + rs(20) }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar barStyle="light-content" />

      {oscarShown ? (
        // Oscar and his line; the line crossfades as he speaks
        <Animated.View
          key={phase === "greet" ? "oscar-greet" : "oscar-intro"}
          entering={FadeIn.duration(900)}
          exiting={FadeOut.duration(600)}
          style={s.center}
        >
          <OscarMascot emotion={phase === "greet" ? "happy" : "hi"} size={rs(200)} />
          <Animated.Text key={phase} entering={FadeIn.duration(700)} exiting={FadeOut.duration(350)} style={s.line}>
            {oscarLine}
          </Animated.Text>
        </Animated.View>
      ) : null}

      {phase === "name" ? (
        <Animated.View key="name" entering={FadeIn.duration(900)} exiting={FadeOutUp.duration(400)} style={s.block}>
          <Text style={s.title}>{tr({ ru: "Как тебя зовут?", en: "What's your name?", kk: "Атыңыз кім?" })}</Text>
          <Animated.View entering={FadeInDown.delay(350).duration(700)} style={s.nameRow}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={tr({ ru: "Имя", en: "Name", kk: "Есім" })}
              placeholderTextColor="rgba(255,255,255,0.35)"
              autoFocus
              autoCapitalize="words"
              autoCorrect={false}
              textContentType="givenName"
              returnKeyType="next"
              enablesReturnKeyAutomatically
              blurOnSubmit={false}
              onSubmitEditing={submitName}
              maxLength={32}
              style={[s.input, s.nameInput]}
            />
            {/* the return key isn't the only way on: with the keyboard
                dismissed there was nothing to tap */}
            <Pressable
              onPress={() => {
                playUi("tapSoft");
                submitName();
              }}
              disabled={!name.trim()}
              accessibilityLabel={tr({ ru: "Дальше", en: "Next", kk: "Әрі қарай" })}
              style={[s.nameGo, !name.trim() && { opacity: 0.35 }]}
            >
              <Ionicons name="arrow-forward" size={22} color="#000000" />
            </Pressable>
          </Animated.View>
        </Animated.View>
      ) : null}

      {phase === "gender" ? (
        <Animated.View key="gender" entering={FadeIn.duration(800)} exiting={FadeOutUp.duration(400)} style={s.block}>
          <Text style={s.title}>{tr({ ru: "Как к тебе обращаться?", en: "How should we address you?", kk: "Сізге қалай жүгінейік?" })}</Text>
          <View style={s.chips}>
            {GENDERS.map((g, i) => {
              const on = gender === g.id;
              return (
                <Animated.View key={g.id} entering={FadeInDown.delay(250 + i * 70).duration(500)}>
                  <Pressable
                    onPress={() => {
                      playUi("tapSoft");
                      pickGender(g.id);
                    }}
                    style={[s.chip, on && s.chipOn]}
                  >
                    <Text style={[s.chipTxt, on && s.chipTxtOn]}>{tr(g.label)}</Text>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
        </Animated.View>
      ) : null}

      {phase === "age" || phase === "gender" ? (
        <Animated.View key="age-back" entering={FadeIn.duration(600)} exiting={FadeOut.duration(250)} style={[s.back, { top: topPad + rs(12) }]}>
          <Pressable onPress={backToName} hitSlop={12} accessibilityLabel={tr({ ru: "Назад", en: "Back", kk: "Артқа" })}>
            <Ionicons name="chevron-back" size={rs(26)} color="#FFFFFF" />
          </Pressable>
        </Animated.View>
      ) : null}

      {phase === "age" ? (
        <Animated.View key="age" entering={FadeIn.duration(800)} style={s.block}>
          <Text style={s.title}>{tr({ ru: "Сколько тебе лет?", en: "How old are you?", kk: "Жасыңыз нешеде?" })}</Text>
          <Text style={s.note}>
            {tr({
              ru: "King Speech подходит для любого возраста — это нужно, чтобы подобрать темы под тебя.",
              en: "King Speech is for any age — this just helps us pick topics for you.",
              kk: "King Speech кез келген жасқа лайық — бұл сізге тақырып таңдау үшін керек.",
            })}
          </Text>
          <View style={s.chips}>
            {AGES.map((a, i) => {
              const on = age === a.id;
              return (
                <Animated.View key={a.id} entering={FadeInDown.delay(250 + i * 70).duration(500)}>
                  <Pressable
                    onPress={() => {
                      playUi("tapSoft");
                      pickAge(a.id);
                    }}
                    style={[s.chip, on && s.chipOn]}
                  >
                    <Text style={[s.chipTxt, on && s.chipTxtOn]}>{tr(a.label)}</Text>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>

          <Animated.View entering={FadeInDown.delay(250 + AGES.length * 70).duration(500)} style={s.exact}>
            <Text style={s.exactHint}>
              {tr({ ru: "Не уверен(а), какой диапазон? Впиши свой возраст", en: "Not sure which range? Type your age", kk: "Қай аралық екенін білмейсіз бе? Жасыңызды жазыңыз" })}
            </Text>
            <View style={s.exactRow}>
              <Pressable style={s.exactField} onPress={() => yearsRef.current?.focus()}>
                <TextInput
                  ref={yearsRef}
                  value={years}
                  onChangeText={(v) => setYears(v.replace(/[^0-9]/g, "").slice(0, 3))}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  onSubmitEditing={submitYears}
                  placeholder="17"
                  placeholderTextColor="rgba(255,255,255,0.28)"
                  maxLength={3}
                  style={[s.exactInput, Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : null]}
                />
                <Text style={s.exactUnit}>{yearsWord(yearsOk ? yearsN : 17, lang)}</Text>
              </Pressable>
              <Pressable
                onPress={submitYears}
                disabled={!yearsOk}
                accessibilityLabel={tr({ ru: "Готово", en: "Done", kk: "Дайын" })}
                style={[s.exactGo, !yearsOk && { opacity: 0.35 }]}
              >
                <Ionicons name="arrow-forward" size={22} color="#000000" />
              </Pressable>
            </View>
          </Animated.View>
        </Animated.View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000", paddingHorizontal: 24 },
  center: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  line: {
    marginTop: 18,
    fontSize: 22,
    lineHeight: 29,
    textAlign: "center",
    color: "#FFFFFF",
    fontFamily: "Geologica_700Bold",
  },
  block: { flex: 1, justifyContent: "center" },
  back: { position: "absolute", left: 18, zIndex: 2 },
  title: { fontSize: 32, letterSpacing: -0.5, color: "#FFFFFF", fontFamily: "Geologica_900Black" },
  input: {
    marginTop: 20,
    height: 60,
    borderRadius: 18,
    paddingHorizontal: 18,
    backgroundColor: "#151517",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    color: "#FFFFFF",
    fontSize: 20,
    fontFamily: "Geologica_600SemiBold",
  },
  nameRow: { marginTop: 20, flexDirection: "row", alignItems: "center", gap: 10 },
  nameInput: { flex: 1, minWidth: 0, marginTop: 0 },
  nameGo: { width: 60, height: 60, borderRadius: 30, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  note: { marginTop: 10, fontSize: 15, lineHeight: 21, color: "rgba(255,255,255,0.6)", fontFamily: "Geologica_500Medium" },
  chips: { marginTop: 22, flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chip: {
    minWidth: 96,
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 26,
    backgroundColor: "#151517",
    alignItems: "center",
    justifyContent: "center",
  },
  chipOn: { backgroundColor: "#FFFFFF" },
  chipTxt: { fontSize: 16, color: "#FFFFFF", fontFamily: "Geologica_700Bold" },
  chipTxtOn: { color: "#000000" },
  exact: { marginTop: 26 },
  exactHint: { fontSize: 14, lineHeight: 19, color: "rgba(255,255,255,0.6)", fontFamily: "Geologica_500Medium" },
  exactRow: { marginTop: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  exactField: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 26,
    backgroundColor: "#151517",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  exactInput: { width: 44, padding: 0, fontSize: 18, color: "#FFFFFF", fontFamily: "Geologica_700Bold", textAlign: "right" },
  exactUnit: { marginLeft: 6, fontSize: 16, color: "rgba(255,255,255,0.6)", fontFamily: "Geologica_600SemiBold" },
  exactGo: { width: 52, height: 52, borderRadius: 26, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
});
