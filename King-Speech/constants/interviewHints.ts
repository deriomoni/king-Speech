/**
 * Interview hints matched to the KIND of question, so the player gets advice
 * on how to build THIS answer right away — before (or without) the AI hint
 * from /api/answer-hint. «Расскажи о себе» keeps the ПУП formula.
 *
 * Patterns are tried in order; the first match wins. RU uses «ты», KK «сіз»
 * (see constants/speechTips).
 */
import { ABOUT_YOURSELF_RE, PUP_HINT, type SpeechTip } from "@/constants/speechTips";

export type QuestionKind =
  | "about"
  | "advice"
  | "choice"
  | "hypothetical"
  | "definition"
  | "opinion"
  | "story"
  | "struggle"
  | "method"
  | "people"
  | "future"
  | "favourite";

const PATTERNS: [Exclude<QuestionKind, "about">, RegExp][] = [
  ["advice", /(совет|посоветуе|посоветова|что скажешь тому|advice|would you tell someone|recommend to|кеңес)/i],
  ["choice", /(что|кто|какой|какая|which|what's|what is|қайсысы)\s+(\S+\s+)?(важнее|лучше|полезнее|проще|сложнее|интереснее|more important|better|маңызды|жақсы)/i],
  ["hypothetical", /(если бы|если можно|если совсем|представь|вообрази|if you could|if you were|imagine|what would you do|егер|елестетіңіз)/i],
  ["definition", /(что (для тебя )?значит|что такое|каким должен быть|какой должна быть|what does .* mean|what is a (good|real)|деген не|қандай болу керек)/i],
  ["struggle", /(волну|страх|боишь|неудач|ошиб|не получается|трудност|сложно|злиться|обижа|сдаваться|груст|nervous|afraid|fail|mistake|difficult|hard time|give up|angry|қорқ|қиын|сәтсіз|қате|толқы)/i],
  ["story", /(случай|вспомни|воспоминан|расскажи (о|про) (том|случае|моменте|разговоре)|какой (недавний|разговор|опыт|момент)|опыт|недавно|запомнил|научил|a time when|tell (us )?about a|remember|recently|experience|оқиға|есіңізде|тәжірибе|жақында)/i],
  ["favourite", /(любим|нравится|радует|поднимает|приятн|обожаешь|favou?rite|like (it )?(best|most)|love|enjoy|makes you happy|сүйікті|ұнайды|қуант)/i],
  ["opinion", /(почему|зачем|как (ты )?думаешь|по-твоему|как ты относишься|согласен ли|нужно ли|стоит ли|можно ли|why|do you think|your opinion|should|неге|не үшін|қалай ойлайсыз|пікір)/i],
  ["method", /(как ты |как вы |как не |как успе|как сохран|как понять|что помогает|с чего ты|каким образом|how do you|how can|what helps|не көмектеседі)/i],
  ["people", /(^|\s)(кто|с кем|чья|чей)(\s|\?)|(^|\s)(друг|друга|другу|другом|друзья|друзей|друзьям|мама|маме|папа|семья|семьёй|учитель)|\b(who|friends?|family)\b|(^|\s)(кім|досы?|достар|отбасы)/i],
  ["future", /(мечта|мечтаешь|планы|в этом году|через год|попробовать|научиться|\bdream|\bplans?\b|\bgoals?\b|\blearn\b|арман|жоспар|үйренгі)/i],
];

/** «X или Y?» with no list before it («песня, мультик или книжка» is not a choice). */
const EITHER_OR = /\s(или|or|әлде|немесе)\s/i;
/** «Какой мультик или сериал…» / «What cartoon or show…» ask for one thing, not a choice. */
const ASKS_FOR_A_THING = /^(какой|какая|какое|какие|какую|what|which|қандай|қай)\s/i;
function isEitherOr(q: string): boolean {
  if (!EITHER_OR.test(q) || ASKS_FOR_A_THING.test(q)) return false;
  return !q.slice(0, q.search(EITHER_OR)).includes(",");
}

/** Which kind of question this is (null = nothing specific, use a general tip). */
export function questionKind(question: string): QuestionKind | null {
  const q = question.trim();
  if (!q) return null;
  if (ABOUT_YOURSELF_RE.test(q)) return "about";
  for (const [kind, re] of PATTERNS) {
    if (re.test(q) || (kind === "choice" && isEitherOr(q))) return kind;
  }
  return null;
}

export const QUESTION_HINTS: Record<Exclude<QuestionKind, "about">, SpeechTip> = {
  advice: {
    id: "q-advice",
    title: { ru: "Совет как рецепт", en: "Advice like a recipe", kk: "Рецепт сияқты кеңес" },
    body: {
      ru: "Обратись прямо к человеку: «Если ты волнуешься, попробуй…». Дай один главный совет, объясни, почему он работает, и добавь маленький первый шаг, который можно сделать сегодня.",
      en: "Speak straight to the person: \"If you're nervous, try…\". Give one main piece of advice, say why it works, and add a small first step they can take today.",
      kk: "Адамға тікелей айтыңыз: «Егер толқысаңыз, байқап көріңіз…». Бір басты кеңес беріп, неге жұмыс істейтінін түсіндіріңіз де, бүгін жасауға болатын кішкентай алғашқы қадамды қосыңыз.",
    },
  },
  choice: {
    id: "q-choice",
    title: { ru: "Выбери сторону", en: "Pick a side", kk: "Жақты таңдаңыз" },
    body: {
      ru: "Не отвечай «и то, и другое» — выбери сразу, в первой фразе. Дай две причины и один пример из жизни. В конце честно признай один плюс другого варианта — так ответ звучит взвешенно.",
      en: "Don't say \"both\" — choose in your first sentence. Give two reasons and one real-life example. At the end, fairly admit one upside of the other option — it makes you sound balanced.",
      kk: "«Екеуі де» деп жауап бермеңіз — бірінші сөйлемде-ақ таңдаңыз. Екі себеп пен өмірден бір мысал келтіріңіз. Соңында екінші нұсқаның бір артықшылығын мойындаңыз — жауап салмақты естіледі.",
    },
  },
  hypothetical: {
    id: "q-hypothetical",
    title: { ru: "Нарисуй картинку", en: "Paint the picture", kk: "Суретін салыңыз" },
    body: {
      ru: "Ответь конкретно, будто это уже происходит: где ты, с кем, что делаешь. Одна яркая деталь — звук, цвет, запах — оживит ответ. Закончи тем, почему выбрал{|а} именно это.",
      en: "Answer concretely, as if it's already happening: where you are, who with, what you're doing. One vivid detail — a sound, a colour, a smell — brings it alive. End with why you chose it.",
      kk: "Дәл қазір болып жатқандай нақты жауап беріңіз: қайдасыз, кіммен, не істеп жатырсыз. Бір жарқын деталь — дыбыс, түс, иіс — жауапты жандандырады. Соңында неге дәл осыны таңдағаныңызды айтыңыз.",
    },
  },
  definition: {
    id: "q-definition",
    title: { ru: "Своё определение", en: "Your own definition", kk: "Өз анықтамаңыз" },
    body: {
      ru: "Начни с определения одной фразой своими словами: «Для меня ответственность — это…». Потом покажи его на примере из жизни. Без словарных формулировок — важно именно твоё понимание.",
      en: "Open with a one-line definition in your own words: \"To me, responsibility means…\". Then show it with a real example. No dictionary phrasing — it's your understanding that matters.",
      kk: "Өз сөзіңізбен бір сөйлемдік анықтамадан бастаңыз: «Мен үшін жауапкершілік — бұл…». Сосын оны өмірден мысалмен көрсетіңіз. Сөздіктегідей емес — сіздің түсінігіңіз маңызды.",
    },
  },
  opinion: {
    id: "q-opinion",
    title: { ru: "Формула ПРЕП", en: "The PREP formula", kk: "ПСМП формуласы" },
    body: {
      ru: "Позиция — скажи, что думаешь. Причина — почему. Пример — случай из жизни. Позиция — повтори мысль в конце, чуть другими словами. Так мнение звучит уверенно и понятно.",
      en: "Point — say what you think. Reason — why. Example — a case from life. Point — repeat the idea at the end in other words. It makes your opinion clear and confident.",
      kk: "Позиция — не ойлайтыныңызды айтыңыз. Себеп — неге. Мысал — өмірден бір жағдай. Позиция — соңында ойды басқа сөзбен қайталаңыз. Пікіріңіз сенімді әрі түсінікті естіледі.",
    },
  },
  story: {
    id: "q-story",
    title: { ru: "Расскажи историю", en: "Tell it as a story", kk: "Әңгіме етіп айтыңыз" },
    body: {
      ru: "Когда и где это было — одной фразой. Что случилось и что сделал{|а} именно ты. Чем закончилось. И главное в конце — чему это тебя научило. Начало, середина, вывод.",
      en: "When and where it was — one sentence. What happened and what you did. How it ended. And the key part at the end — what it taught you. Beginning, middle, takeaway.",
      kk: "Қашан және қайда болды — бір сөйлеммен. Не болды және сіз нақты не істедіңіз. Немен аяқталды. Ең бастысы соңында — бұл сізге не үйретті. Басы, ортасы, қорытынды.",
    },
  },
  struggle: {
    id: "q-struggle",
    title: { ru: "Честно и с выходом", en: "Honest, with a way out", kk: "Шынайы әрі шешіммен" },
    body: {
      ru: "Честно назови чувство — это вызывает доверие. Потом расскажи, что ты с этим делаешь, на коротком примере. Закончи светлой нотой: что помогает или что ты понял{|а}.",
      en: "Name the feeling honestly — it builds trust. Then say what you do about it, with a short example. End on a bright note: what helps or what you've learned.",
      kk: "Сезімді шынайы атаңыз — бұл сенім тудырады. Сосын онымен не істейтініңізді қысқа мысалмен айтыңыз. Жарқын ноталы аяқтаңыз: не көмектеседі немесе не түсіндіңіз.",
    },
  },
  method: {
    id: "q-method",
    title: { ru: "Покажи свой способ", en: "Show your method", kk: "Өз тәсіліңізді көрсетіңіз" },
    body: {
      ru: "Опиши свой способ в два-три шага по порядку: «Сначала… потом… и в конце…». Добавь случай, когда он сработал. Шаги легко слушать и легко запомнить.",
      en: "Describe your way in two or three steps: \"First… then… and finally…\". Add a time it worked. Steps are easy to follow and easy to remember.",
      kk: "Өз тәсіліңізді екі-үш қадаммен ретімен сипаттаңыз: «Алдымен… сосын… соңында…». Ол көмектескен бір жағдайды қосыңыз. Қадамдарды тыңдау да, есте сақтау да оңай.",
    },
  },
  people: {
    id: "q-people",
    title: { ru: "Человек через поступок", en: "A person through an action", kk: "Адамды іс-әрекеті арқылы" },
    body: {
      ru: "Не перечисляй качества — «добрый, умный». Расскажи один поступок этого человека, который всё показывает. Слушатель сам сделает вывод, и ответ запомнится.",
      en: "Don't list qualities like \"kind, smart\". Tell one thing this person did that shows it all. The listener draws the conclusion — and remembers your answer.",
      kk: "«Мейірімді, ақылды» деп қасиеттерді тізбелемеңіз. Сол адамның бәрін көрсететін бір ісін айтыңыз. Тыңдаушы өзі қорытынды жасайды, жауап есте қалады.",
    },
  },
  future: {
    id: "q-future",
    title: { ru: "Цель — зачем — шаг", en: "Goal — why — step", kk: "Мақсат — неге — қадам" },
    body: {
      ru: "Назови цель конкретно, а не «стать лучше». Объясни, зачем она тебе, — это самая живая часть ответа. И закончи первым шагом, который ты уже делаешь или сделаешь скоро.",
      en: "Name the goal concretely, not \"to get better\". Say why it matters to you — the most alive part of the answer. And end with the first step you're taking or will take soon.",
      kk: "Мақсатты «жақсырақ болу» емес, нақты атаңыз. Ол сізге не үшін керек екенін айтыңыз — бұл жауаптың ең тірі бөлігі. Соңында қазір жасап жүрген немесе жақында жасайтын алғашқы қадамды айтыңыз.",
    },
  },
  favourite: {
    id: "q-favourite",
    title: { ru: "Назови и оживи", en: "Name it, bring it alive", kk: "Атаңыз және жандандырыңыз" },
    body: {
      ru: "Назови сразу, без долгого «ну, сложно сказать». Оживи деталями: каково это на вкус, на звук, что ты чувствуешь. И объясни, почему именно это, — с маленькой историей.",
      en: "Name it straight away, no long \"well, hard to say\". Bring it alive with details: the taste, the sound, how it feels. And say why exactly this — with a small story.",
      kk: "Ұзақ «білмеймін, айту қиын» демей, бірден атаңыз. Деталь қосыңыз: дәмі, дыбысы, не сезінетініңіз. Неге дәл осы екенін кішкентай әңгімемен түсіндіріңіз.",
    },
  },
};

/** The hint for this question's kind, or null when it fits no kind. */
export function hintForQuestion(question: string): SpeechTip | null {
  const kind = questionKind(question);
  if (!kind) return null;
  return kind === "about" ? PUP_HINT : QUESTION_HINTS[kind];
}
