// «Королевские манеры» — etiquette as a quiz. Each rule comes with one
// situation question: the player picks how they'd act, then sees the right
// answer and why. Passed rules collect in «Мой опыт».
//
// Copy is RU + EN + KK.
import type { ComponentProps } from "react";
import type Ionicons from "@expo/vector-icons/Ionicons";
import { pickLang, type Lang } from "@/context/LangContext";
import { gx } from "@/lib/gender";
import { audienceScore, currentAudience, currentAudienceKey, fitsAudience, type AudienceTag } from "@/lib/audience";
import { PACK as CITY } from "@/constants/manners/city";
import { PACK as HOME } from "@/constants/manners/home";
import { PACK as TRAVEL } from "@/constants/manners/travel";
import { PACK as DIGITAL } from "@/constants/manners/digital";
import { PACK as SCENES } from "@/constants/manners/scenes";
import { PACK as WORK } from "@/constants/manners/work";
import { PACK as STUDY } from "@/constants/manners/study";
import { PACK as FRIENDS } from "@/constants/manners/friends";
import { PACK as PUBLIC } from "@/constants/manners/public";
import { PACK as KIDS } from "@/constants/manners/kids";

export type L = { ru: string; en?: string; kk?: string };
// Russian strings may carry {m|f} forms for the player's gender (lib/gender).
export const tl = (v: L, lang: Lang) => gx(pickLang(lang, v as { ru: string; en?: string; kk?: string }));

export type MannersRule = {
  id: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  /** Short rule title — what goes into «Мой опыт». */
  title: L;
  /** One-line rule, as the player should remember it. */
  rule: L;
  /** The situation question. */
  question: L;
  /** 3–4 ways to act. */
  options: L[];
  /** Index into `options` — or several indexes when more than one way is fine
   *  (any of them counts as right; all are shown as right after answering). */
  correct: number | number[];
  /** Shown after answering: why this is the royal way. */
  why: L;
  /** Optional: one short note per option, shown under it after answering. */
  notes?: L[];
  /** Optional tag: a genuinely hard case, or one with a catch. */
  kind?: "hard" | "trick";
  /** Who this situation suits (lib/audience): ages and the player's focus.
   *  No tag = every age except kids. */
  audience?: AudienceTag;
};

/** Indexes of every acceptable answer. */
export const correctIndexes = (r: MannersRule): number[] => (Array.isArray(r.correct) ? r.correct : [r.correct]);
export const isCorrectOption = (r: MannersRule, i: number) => correctIndexes(r).includes(i);

const BASE_RULES: MannersRule[] = [
  {
    id: "greet-all",
    audience: { ages: ["kid", "teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "hand-left",
    title: { ru: "Здоровайся со всеми", en: "Greet everyone", kk: "Барлығымен амандас" },
    rule: { ru: "Входя, приветствуй всех присутствующих — не только знакомых.", en: "When you walk in, greet everyone present — not only people you know.", kk: "Кіргенде тек таныстарыңмен емес, бүкіл отырғандармен амандас." },
    question: { ru: "Ты входишь в комнату, где сидят пятеро. Знаешь только одного. Что сделаешь первым делом?", en: "You walk into a room with five people. You know only one. What do you do first?", kk: "Бес адам отырған бөлмеге кірдің. Тек біреуін ғана танисың. Ең алдымен не істейсің?" },
    options: [
      { ru: "Подойду к знакомому и тихо поздороваюсь с ним", en: "Go over to the one I know and quietly greet them", kk: "Танысыма барып, онымен ақырын амандасамын" },
      { ru: "Скажу всем «Добрый день» и улыбнусь каждому", en: "Say “Good afternoon” to everyone and smile at them all", kk: "Барлығына «Қайырлы күн» деп, әрқайсысына жымиямын" },
      { ru: "Сяду и поздороваюсь, когда кто-то ко мне обратится", en: "Sit down and say hello when someone speaks to me", kk: "Отырып, біреу маған сөз қатқанда амандасамын" },
    ],
    correct: 1,
    why: { ru: "Приветствие всем сразу показывает уважение к каждому. Выделив одного, ты невольно делаешь остальных «невидимыми».", en: "Greeting everyone shows respect for each person. Singling out one person quietly makes the rest invisible.", kk: "Барлығымен бірден амандасу әр адамға деген құрметті көрсетеді. Біреуін ғана бөліп алсаң, қалғандарын байқамағандай боласың." },
  },
  {
    id: "who-greets-first",
    audience: { ages: ["young", "adult", "senior"], focus: ["work"] },
    icon: "people",
    title: { ru: "Кто здоровается первым", en: "Who greets first", kk: "Кім бірінші амандасады" },
    rule: { ru: "Первым здоровается входящий и младший по положению.", en: "The one who enters and the junior in rank greet first.", kk: "Бірінші болып кіріп келе жатқан адам және лауазымы кішісі амандасады." },
    question: { ru: "Ты заходишь в кабинет к директору. Кто должен поздороваться первым?", en: "You walk into the director's office. Who should greet first?", kk: "Директордың кабинетіне кіріп келесің. Кім бірінші амандасуы керек?" },
    options: [
      { ru: "Директор — это его кабинет, и он старше по должности", en: "The director — it's their office and they're senior", kk: "Директор — кабинет соныкі әрі лауазымы үлкен" },
      { ru: "Я — ведь это я вхожу и я младше по положению", en: "Me — I'm the one entering and I'm junior", kk: "Мен — себебі мен кіріп келемін әрі лауазымым кіші" },
      { ru: "Тот, кто первым поднимет глаза, — так естественнее", en: "Whoever looks up first — it's more natural", kk: "Кім бірінші көз көтерсе, сол — солай табиғирақ" },
    ],
    correct: 1,
    why: { ru: "Входящий приветствует тех, кто уже в комнате, а младший — старшего. Здесь оба правила указывают на тебя.", en: "The person entering greets those already inside, and the junior greets the senior. Both rules point to you.", kk: "Кіріп келген адам бөлмедегілермен, ал кішісі үлкенімен амандасады. Мұнда екі ереже де саған нұсқайды." },
  },
  {
    id: "handshake",
    audience: { ages: ["young", "adult", "senior"], focus: ["work"] },
    icon: "hand-right",
    title: { ru: "Рука — по инициативе старшего", en: "The senior offers a hand", kk: "Қолды үлкені ұсынады" },
    rule: { ru: "Руку для рукопожатия первым протягивает старший по возрасту или положению.", en: "The senior in age or rank is the one who offers a hand first.", kk: "Амандасу үшін қолды алдымен жасы не лауазымы үлкен адам ұсынады." },
    question: { ru: "Тебя знакомят с генеральным директором компании. Как поступишь?", en: "You're introduced to the company's CEO. What do you do?", kk: "Сені компанияның бас директорымен таныстырып жатыр. Не істейсің?" },
    options: [
      { ru: "Сразу протяну руку — это выглядит уверенно", en: "Offer my hand right away — it looks confident", kk: "Бірден қол ұсынамын — бұл сенімді көрінеді" },
      { ru: "Поздороваюсь и подожду, протянет ли он руку", en: "Say hello and wait to see if they offer a hand", kk: "Амандасып, оның қол ұсынғанын күтемін" },
      { ru: "Сначала назову своё имя, а потом протяну руку", en: "Say my name first, then offer my hand", kk: "Алдымен атымды айтып, сосын қол ұсынамын" },
    ],
    correct: 1,
    why: { ru: "Право начать рукопожатие — за старшим. Протянет руку — пожми уверенно, не протянет — достаточно кивка и улыбки.", en: "The right to start a handshake belongs to the senior. If they offer, shake firmly; if not, a nod and a smile are enough.", kk: "Қол алысуды бастау құқығы үлкендікі. Қол ұсынса — сенімді түрде қыс, ұсынбаса — бас изеп, жымиғаның жеткілікті." },
  },
  {
    id: "introductions",
    audience: { ages: ["young", "adult", "senior"], focus: ["work"] },
    icon: "git-compare",
    title: { ru: "Кого кому представляют", en: "Who's introduced to whom", kk: "Кімді кімге таныстырады" },
    rule: { ru: "Младшего представляют старшему, своего — гостю.", en: "Introduce the junior to the senior, and your colleague to the guest.", kk: "Кішіні үлкенге, өз адамыңды қонаққа таныстырады." },
    question: { ru: "Тебе нужно познакомить стажёра с руководителем отдела. С чего начнёшь?", en: "You need to introduce an intern to the head of department. How do you start?", kk: "Тағылымдамадан өтіп жүрген жас маманды бөлім басшысымен таныстыру керек. Неден бастайсың?" },
    options: [
      { ru: "«Анна Петровна, познакомьтесь — это Максим, наш стажёр»", en: "“Helen, let me introduce Tom, our intern”", kk: "«Гүлнар Сәкенқызы, танысыңыз — бұл Нұрлан, біздің тағылымдамашымыз»" },
      { ru: "«Максим, знакомься — это Анна Петровна, руководитель отдела»", en: "“Tom, meet Helen, the head of our department”", kk: "«Нұрлан, таныс бол — бұл Гүлнар Сәкенқызы, бөлім басшысы»" },
      { ru: "Пусть каждый представится сам — так никому не обидно", en: "Let each introduce themselves — that way no one is offended", kk: "Әркім өзін таныстырсын — сонда ешкімге өкпе болмайды" },
    ],
    correct: 0,
    why: { ru: "Сначала обращаются к старшему: ему «представляют» младшего. Так ты подчёркиваешь его статус.", en: "You address the senior first and present the junior to them. It acknowledges their status.", kk: "Алдымен үлкенге жүгінеді: кішіні соған «таныстырады». Осылайша оның мәртебесін құрметтейсің." },
  },
  {
    id: "start-dialog",
    audience: { ages: ["young", "adult", "senior"], focus: ["work", "public"] },
    icon: "chatbubbles",
    title: { ru: "Как начать разговор", en: "How to start a conversation", kk: "Әңгімені қалай бастау керек" },
    rule: { ru: "Приветствие, имя, затем вопрос о собеседнике — не о себе.", en: "Greeting, your name, then a question about them — not about you.", kk: "Сәлем, есімің, сосын өзің туралы емес, әңгімелесушің туралы сұрақ." },
    question: { ru: "На конференции рядом с тобой незнакомый человек. Как лучше начать разговор?", en: "At a conference you're next to a stranger. What's the best way to start?", kk: "Конференцияда қасыңда бейтаныс адам отыр. Әңгімені қалай бастаған дұрыс?" },
    options: [
      { ru: "Коротко расскажу о своём проекте — сразу будет тема", en: "Briefly pitch my project — that gives us a topic right away", kk: "Өз жобам туралы қысқаша айтамын — бірден тақырып табылады" },
      { ru: "«Здравствуйте, я Саша. Как вам сегодняшний доклад?»", en: "“Hi, I'm Alex. What did you think of today's talk?”", kk: "«Сәлеметсіз бе, мен Арманмын. Бүгінгі баяндама сізге ұнады ма?»" },
      { ru: "Подожду, пока он заговорит, — вдруг ему не до бесед", en: "Wait for them to speak — maybe they're not in the mood to chat", kk: "Ол өзі сөйлегенше күтемін — мүмкін, әңгімеге зауқы жоқ шығар" },
    ],
    correct: 1,
    why: { ru: "Приветствие и имя снимают напряжение, а вопрос о его мнении приглашает к диалогу. Люди охотнее говорят, когда интересуются ими.", en: "A greeting and your name ease the tension; asking their opinion invites a dialogue. People open up when you're interested in them.", kk: "Сәлемдесу мен есім шиеленісті басады, ал оның пікірін сұрау диалогқа шақырады. Адамдар өздеріне қызығушылық танытқанда ашыла сөйлейді." },
  },
  {
    id: "no-back",
    audience: { ages: ["young", "adult", "senior"], focus: ["work"] },
    icon: "body",
    title: { ru: "Не исчезай молча", en: "Don't just vanish", kk: "Үнсіз жоғалып кетпе" },
    rule: { ru: "Уходя из компании, коротко попрощайся со всеми — не пропадай посреди разговора.", en: "When leaving a group, say a quick goodbye to everyone — don't disappear mid-conversation.", kk: "Топтан кетерде бәрімен қысқаша қоштас — әңгіменің ортасында жоғалып кетпе." },
    question: { ru: "Ты болтаешь с коллегами у кофемашины, и тебе пора на встречу. Кто-то как раз рассказывает историю. Как уйдёшь?", en: "You're chatting with colleagues by the coffee machine and need to get to a meeting. Someone is in the middle of a story. How do you leave?", kk: "Кофе аппаратының жанында әріптестеріңмен әңгімелесіп тұрсың, ал саған жиналысқа бару керек. Біреу дәл қазір бір оқиғаны айтып жатыр. Қалай кетесің?" },
    options: [
      { ru: "Тихо отойду, пока все слушают, — не буду сбивать рассказ", en: "Slip away quietly while everyone's listening — no need to break up the story", kk: "Бәрі тыңдап тұрғанда ақырын кетемін — әңгімені бөлмейін" },
      { ru: "Дождусь паузы, скажу всем: «Мне пора, до встречи!» — и уйду", en: "Wait for a pause, tell everyone, “I've got to run — see you!” and go", kk: "Үзілісті күтіп, бәріне: «Маған кету керек, кейін көрісейік!» — деп кетемін" },
      { ru: "Дослушаю историю до конца, даже если опоздаю на встречу", en: "Hear the story out, even if it makes me late for the meeting", kk: "Жиналысқа кешіксем де, әңгімені соңына дейін тыңдаймын" },
      { ru: "Попрощаюсь только с соседом, чтобы не прерывать остальных", en: "Say goodbye only to the person next to me so I don't interrupt the rest", kk: "Басқаларды бөлмес үшін тек қасымдағы адаммен қоштасамын" },
    ],
    correct: 1,
    why: { ru: "Если уйти молча, твой уход заметят позже и будут гадать, не случилось ли чего. Короткое «мне пора» в паузе занимает пару секунд, никого не сбивает и показывает, что разговор тебе был приятен.", en: "If you leave silently, people notice later and wonder if something's wrong. A quick “I've got to go” at a pause takes two seconds, interrupts no one and shows you enjoyed the chat.", kk: "Үнсіз кетсең, мұны кейін байқап, бір нәрсе болды ма деп ойлайды. Үзілісте айтылған қысқа «маған кету керек» екі секунд алады, ешкімді бөлмейді әрі әңгіменің саған ұнағанын көрсетеді." },
  },
  {
    id: "no-chewing",
    audience: { ages: ["young", "adult", "senior"], focus: ["work"] },
    icon: "restaurant",
    title: { ru: "Не жуй во время разговора", en: "Don't chew while talking", kk: "Сөйлескенде шайнама" },
    rule: { ru: "Сначала проглоти, потом отвечай; жвачку убери до встречи.", en: "Swallow first, then answer; get rid of gum before a meeting.", kk: "Алдымен жұтып ал, сосын жауап бер; кездесуге дейін сағызды тастап таста." },
    question: { ru: "Ты жуёшь, и к тебе обращается коллега с вопросом. Что сделаешь?", en: "You're chewing when a colleague asks you a question. What do you do?", kk: "Сен бірдеңе шайнап отырсың, сол кезде әріптесің саған сұрақ қойды. Не істейсің?" },
    options: [
      { ru: "Отвечу сразу, прикрыв рот, чтобы человек не ждал", en: "Answer right away behind my hand — so they don't have to wait", kk: "Күттіріп қоймас үшін, аузымды алақаныммен жауып, бірден жауап беремін" },
      { ru: "Покажу жестом «секунду», проглочу и тогда отвечу", en: "Signal “one moment”, swallow, then answer", kk: "Ишарамен «бір минут» деп көрсетіп, жұтып алып, жауап беремін" },
      { ru: "Скажу короткое «угу», а подробно — когда дожую", en: "Say a quick “mm-hm” and explain properly once I've finished chewing", kk: "Қысқа ғана «мм» деймін, ал толығырақ шайнап болған соң айтамын" },
    ],
    correct: 1,
    why: { ru: "Говорить с едой во рту неприятно для собеседника. Короткий жест и пауза в пару секунд — вежливее, чем невнятный ответ.", en: "Talking with food in your mouth is unpleasant to watch. A quick gesture and a two-second pause is more polite than a mumbled reply.", kk: "Аузыңда тамақ тұрып сөйлеу әңгімелесушіге жағымсыз. Қысқа ишара мен екі секундтық үзіліс түсініксіз жауаптан әлдеқайда сыпайы." },
  },
  {
    id: "eye-contact",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["work"] },
    icon: "eye",
    title: { ru: "Смотри в глаза", en: "Keep eye contact", kk: "Көзге қара" },
    rule: { ru: "Смотри собеседнику в глаза большую часть разговора, но без пристального взгляда.", en: "Look the person in the eye for most of the conversation — without staring.", kk: "Әңгіменің басым бөлігінде әңгімелесушінің көзіне қара, бірақ қадалып қарама." },
    question: { ru: "Тебе задают вопрос на собеседовании. Куда смотришь, пока отвечаешь?", en: "You're asked a question at an interview. Where do you look while answering?", kk: "Сұхбатта саған сұрақ қойды. Жауап бергенде қайда қарайсың?" },
    options: [
      { ru: "В сторону или на стол — так легче собраться с мыслями", en: "To the side or at the table — it helps me gather my thoughts", kk: "Бір жаққа не үстелге — ойымды жинау оңайырақ" },
      { ru: "В глаза, но иногда отводя взгляд, чтобы подумать", en: "In their eyes, glancing away now and then to think", kk: "Көзіне қараймын, ойлану үшін анда-санда көз аударамын" },
      { ru: "Прямо в глаза, не отводя взгляда ни на секунду", en: "Straight into their eyes, never looking away for a second", kk: "Тура көзіне, бір секунд та көз алмай қараймын" },
    ],
    correct: 1,
    why: { ru: "Зрительный контакт говорит «я с тобой и мне нечего скрывать». Но взгляд без пауз давит — естественно иногда отводить глаза.", en: "Eye contact says “I'm with you and have nothing to hide”. A non-stop stare feels pushy — glancing away now and then is natural.", kk: "Көзбе-көз қарау «мен сенімен біргемін, менің жасыратын ештеңем жоқ» дейді. Бірақ үзіліссіз қадалу қысым көрсетеді — анда-санда көз аудару табиғи." },
  },
  {
    id: "phone-away",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "phone-portrait",
    title: { ru: "Телефон — в сторону", en: "Phone away", kk: "Телефон — бір шетте" },
    rule: { ru: "В разговоре телефон убран экраном вниз или в карман.", en: "In a conversation, the phone goes face-down or in your pocket.", kk: "Әңгіме кезінде телефон экранымен төмен қаратылып немесе қалтада тұрады." },
    question: { ru: "Во время беседы приходит сообщение. Что сделаешь?", en: "A message arrives mid-conversation. What do you do?", kk: "Әңгіме үстінде хабарлама келді. Не істейсің?" },
    options: [
      { ru: "Гляну одним глазом — вдруг что-то срочное", en: "Take a quick glance — it might be urgent", kk: "Бір қарап өтемін — бәлкім, шұғыл шығар" },
      { ru: "Не буду смотреть, пока не закончим разговор", en: "Not look until we've finished talking", kk: "Әңгіме біткенше қарамаймын" },
      { ru: "Извинюсь, быстро отвечу и сразу вернусь к беседе", en: "Say sorry, reply quickly and get straight back to the chat", kk: "Кешірім сұрап, тез жауап жазамын да, әңгімеге бірден ораламын" },
    ],
    correct: 1,
    why: { ru: "Взгляд в телефон сообщает: «кто-то важнее тебя». Если ждёшь срочный звонок — предупреди заранее и извинись.", en: "Glancing at your phone says “someone matters more than you”. If you expect an urgent call, warn them in advance.", kk: "Телефонға қарау «сенен маңыздырақ біреу бар» дегенді білдіреді. Шұғыл қоңырау күтіп отырсаң — алдын ала ескертіп, кешірім сұра." },
  },
  {
    id: "no-interrupt",
    audience: { ages: ["kid", "teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "hand-left-outline",
    title: { ru: "Не перебивай", en: "Don't interrupt", kk: "Сөзді бөлме" },
    rule: { ru: "Дай договорить; хочешь вставить слово — дождись паузы.", en: "Let people finish; wait for a pause to speak.", kk: "Сөзін аяқтауға мүмкіндік бер; бір сөз қосқың келсе — үзілісті күт." },
    question: { ru: "Собеседник рассказывает долго, а у тебя есть важное дополнение. Как поступишь?", en: "Someone is talking at length and you have an important point. What do you do?", kk: "Әңгімелесушің ұзақ әңгімелеп жатыр, ал сенде маңызды толықтыру бар. Не істейсің?" },
    options: [
      { ru: "Вставлю пару слов сразу, пока мысль не ушла", en: "Jump in right away before the thought slips away", kk: "Ой ұшып кетпей тұрғанда бірден сөз қосамын" },
      { ru: "Дождусь паузы и спрошу: «Можно я добавлю?»", en: "Wait for a pause and ask, “May I add something?”", kk: "Үзілісті күтіп, «Бір нәрсе қосуға бола ма?» деймін" },
      { ru: "Промолчу — если это важно, всплывёт и без меня", en: "Keep quiet — if it matters, it'll come up anyway", kk: "Үндемеймін — маңызды болса, менсіз де айтылар" },
    ],
    correct: 1,
    why: { ru: "Перебивая, ты показываешь, что твои мысли важнее чужих. Пауза и короткая просьба сохраняют и твою мысль, и уважение.", en: "Interrupting suggests your thoughts matter more. A pause and a short request keep both your point and the respect.", kk: "Сөзді бөлу арқылы өз ойыңның өзгенікінен маңызды екенін көрсетесің. Үзіліс пен қысқа сұраныс ойыңды да, құрметті де сақтайды." },
  },
  {
    id: "use-name",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "person-circle",
    title: { ru: "Обращайся по имени", en: "Use their name", kk: "Атымен атап сөйле" },
    rule: { ru: "Запомни имя при знакомстве и называй человека по нему.", en: "Remember the name when you meet and use it.", kk: "Танысқанда есімін есте сақтап, адамды атымен ата." },
    question: { ru: "Тебе представили человека, и его имя тут же вылетело из головы. Что лучше сделать?", en: "You were introduced to someone and instantly forgot their name. What's best?", kk: "Сені бір адаммен таныстырды, ал сен оның атын бірден ұмытып қалдың. Не істеген дұрыс?" },
    options: [
      { ru: "Буду обходиться без имени — может, услышу его позже", en: "Get by without the name — maybe I'll hear it later", kk: "Атын атамай-ақ жүремін — кейін естіп қалармын" },
      { ru: "Сразу честно переспрошу: «Простите, как вас зовут?»", en: "Honestly ask again right away: “Sorry, what was your name?”", kk: "Бірден қайта сұраймын: «Кешіріңіз, атыңыз кім еді?»" },
      { ru: "Назову похожее имя наугад — если что, поправят", en: "Try a similar-sounding name — they'll correct me if needed", kk: "Ұқсас бір атты айта саламын — қате болса, түзетер" },
    ],
    correct: 1,
    why: { ru: "Переспросить в начале — нормально и даже вежливо. Неловко становится, когда имя выясняется через час разговора.", en: "Asking again at the start is fine, even polite. It only gets awkward an hour into the conversation.", kk: "Басында қайта сұрау — қалыпты, тіпті сыпайы. Ыңғайсыз жағдай есім бір сағаттық әңгімеден кейін ғана анықталғанда болады." },
  },
  {
    id: "formal-you",
    audience: { ages: ["young", "adult", "senior"], focus: ["work"] },
    icon: "ribbon",
    title: { ru: "На «вы» — по умолчанию", en: "Formal by default", kk: "Әдепкіде — «сіз» деп" },
    rule: { ru: "С незнакомыми и старшими — на «вы», пока не предложат иначе.", en: "Use the formal form with strangers and seniors until invited otherwise.", kk: "Бейтаныс адамдармен және үлкендермен, өздері басқаша ұсынбайынша, «сіз» деп сөйле." },
    question: { ru: "Новый клиент твоего возраста. Как обратишься в первом письме?", en: "A new client your age. How do you address them in the first email?", kk: "Жаңа клиент сенімен құрдас. Алғашқы хатта оған қалай жүгінесің?" },
    options: [
      { ru: "На «ты» — мы ровесники, так проще и теплее", en: "Informally — we're the same age, it's simpler and warmer", kk: "«Сен» деп — құрдаспыз, солай оңай әрі жылы" },
      { ru: "На «вы», пока клиент сам не предложит «ты»", en: "Formally, until the client suggests otherwise", kk: "Клиент өзі «сен» деп сөйлесуді ұсынғанша, «сіз» деп" },
      { ru: "Без обращения, чтобы не ошибиться с тоном", en: "No form of address, so I don't get the tone wrong", kk: "Үнді қателеспес үшін, мүлде жүгінбей жазамын" },
    ],
    correct: 1,
    why: { ru: "«Вы» — безопасная дистанция уважения. Перейти на «ты» легко, а вот вернуть дистанцию после фамильярности — почти невозможно.", en: "Formality is a safe, respectful distance. Going informal is easy; restoring distance after being too familiar is nearly impossible.", kk: "«Сіз» — құрметтің қауіпсіз арақашықтығы. «Сенге» көшу оңай, ал тым жақын сөйлесіп қойғаннан кейін арақашықтықты қайтару мүмкін емес дерлік." },
  },
  {
    id: "knock",
    audience: { ages: ["young", "adult", "senior"], focus: ["work"] },
    icon: "enter",
    title: { ru: "Постучи, прежде чем войти", en: "Knock before entering", kk: "Кірер алдында есік қақ" },
    rule: { ru: "В закрытую дверь стучат и ждут ответа; входят — здороваясь.", en: "Knock on a closed door and wait for an answer; greet as you walk in.", kk: "Жабық есікті қағып, жауап күтеді; кіргенде амандасады." },
    question: { ru: "Дверь в переговорную закрыта, внутри голоса. Тебе нужно передать документ.", en: "The meeting room door is closed and you hear voices. You need to hand over a document.", kk: "Келіссөз бөлмесінің есігі жабық, ішінен дауыстар естіледі. Саған құжат беру керек." },
    options: [
      { ru: "Тихо войду и положу документ, чтобы не мешать", en: "Slip in quietly and leave the document so as not to disturb", kk: "Кедергі болмас үшін ақырын кіріп, құжатты қойып шығамын" },
      { ru: "Постучу, дождусь ответа и извинюсь, что прерываю", en: "Knock, wait for an answer and apologise for interrupting", kk: "Есікті қағып, жауап күтемін де, бөлгенім үшін кешірім сұраймын" },
      { ru: "Подожду у двери, пока совещание не закончится", en: "Wait by the door until the meeting is over", kk: "Жиналыс біткенше есік алдында күтемін" },
    ],
    correct: 1,
    why: { ru: "Стук даёт людям секунду подготовиться. Короткое «извините, что прерываю» показывает, что ты ценишь их время.", en: "A knock gives people a moment to prepare. A brief “sorry to interrupt” shows you value their time.", kk: "Есік қағу адамдарға дайындалуға бір сәт береді. Қысқа ғана «бөлгенім үшін кешіріңіз» олардың уақытын бағалайтыныңды көрсетеді." },
  },
  {
    id: "posture",
    audience: { ages: ["young", "adult", "senior"], focus: ["work", "public"] },
    icon: "accessibility",
    title: { ru: "Руки — не в карманах", en: "Hands out of pockets", kk: "Қол — қалтада емес" },
    rule: { ru: "Держи руки открыто: не в карманах и не скрещенными на груди.", en: "Keep your hands open: not in pockets, not folded across your chest.", kk: "Қолыңды ашық ұста: қалтада да, кеудеңе айқастырып та емес." },
    question: { ru: "Ты слушаешь выступление коллеги, стоя рядом. Как держишь руки?", en: "You're standing, listening to a colleague's talk. What do you do with your hands?", kk: "Әріптесіңнің сөзін қасында тұрып тыңдап тұрсың. Қолыңды қалай ұстайсың?" },
    options: [
      { ru: "Скрещу на груди — так спокойнее и удобнее", en: "Fold my arms — it feels calmer and comfier", kk: "Кеудеме айқастырамын — солай тынышырақ әрі ыңғайлы" },
      { ru: "Свободно вдоль тела или в лёгком замке спереди", en: "Relaxed at my sides or lightly clasped in front", kk: "Денемнің бойымен еркін не алдымда жеңіл ұстасып" },
      { ru: "Уберу в карманы, чтобы ими не размахивать", en: "Put them in my pockets so I don't wave them about", kk: "Қол сермемес үшін қалтама саламын" },
    ],
    correct: 1,
    why: { ru: "Скрещённые руки читаются как защита или несогласие, руки в карманах — как небрежность. Открытая поза говорит «я с вами».", en: "Folded arms read as defensive or disagreeing, hands in pockets as careless. An open posture says “I'm with you”.", kk: "Айқасқан қол қорғаныс не келіспеушілік ретінде, қалтадағы қол — немқұрайлылық ретінде қабылданады. Ашық дене қалпы «мен сіздермен біргемін» дейді." },
  },
  {
    id: "thank",
    audience: { ages: ["young", "adult", "senior"], focus: ["work"] },
    icon: "heart",
    title: { ru: "Благодари вслух", en: "Say thank you", kk: "Дауыстап алғыс айт" },
    rule: { ru: "Благодари конкретно: за что именно ты признателен.", en: "Be specific when you thank someone: say exactly what for.", kk: "Нақты алғыс айт: нақ не үшін ризашылық білдіретініңді айт." },
    question: { ru: "Коллега помог подготовить твою презентацию. Как поблагодаришь?", en: "A colleague helped you prepare your presentation. How do you thank them?", kk: "Әріптесің презентацияңды дайындауға көмектесті. Оған қалай алғыс айтасың?" },
    options: [
      { ru: "Напишу в чат «спасибо огромное!» с парой смайликов", en: "Send “thanks so much!” in chat with a couple of emojis", kk: "Чатқа бірнеше смайликпен «көп рақмет!» деп жазамын" },
      { ru: "Лично: «Спасибо за схему на третьем слайде!»", en: "In person: “Thanks for the diagram on slide three!”", kk: "Жеке өзі: «Үшінші слайдтағы сызба үшін рақмет!»" },
      { ru: "Угощу его кофе — дела скажут больше слов", en: "Buy them a coffee — actions speak louder than words", kk: "Оған кофе алып беремін — іс сөзден де көп айтады" },
    ],
    correct: 1,
    why: { ru: "Конкретная благодарность показывает, что ты правда видишь вклад человека. Её запоминают надолго.", en: "Specific thanks shows you truly noticed the effort. People remember it.", kk: "Нақты алғыс сенің оның еңбегін шынымен байқағаныңды көрсетеді. Ол ұзақ есте қалады." },
  },
  {
    id: "goodbye",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social", "public"] },
    icon: "exit",
    title: { ru: "Заверши разговор красиво", en: "End the conversation well", kk: "Әңгімені әдемі аяқта" },
    rule: { ru: "Подведи итог, поблагодари за время и попрощайся по имени.", en: "Sum up, thank them for their time and say goodbye by name.", kk: "Қорытынды жаса, уақыты үшін алғыс айт және атымен атап қоштас." },
    question: { ru: "Разговор на встрече подошёл к концу. Как уйдёшь?", en: "A conversation at an event is winding down. How do you leave?", kk: "Кездесудегі әңгіме аяқталуға жақын. Қалай кетесің?" },
    options: [
      { ru: "Скажу «ну ладно, я побегу» и помашу рукой", en: "Say “right, I'd better run” and wave", kk: "«Жарайды, мен кеттім» деп, қол бұлғаймын" },
      { ru: "«Спасибо за советы, Игорь, — до встречи!»", en: "“Thanks for the advice, David — see you around!”", kk: "«Кеңестеріңізге рақмет, Ерлан, — көріскенше!»" },
      { ru: "Подожду, пока он сам закончит, — так вежливее", en: "Wait for them to wrap up the talk — it's more polite", kk: "Ол өзі әңгімені аяқтағанша күтемін — солай сыпайырақ" },
    ],
    correct: 1,
    why: { ru: "Последние слова запоминаются лучше всего. Имя и благодарность в финале оставляют тёплое впечатление о всей встрече.", en: "Last words stick the most. A name and a thank-you at the end leave a warm impression of the whole meeting.", kk: "Соңғы сөздер бәрінен жақсы есте қалады. Соңында айтылған есім мен алғыс бүкіл кездесу туралы жылы әсер қалдырады." },
  },
];

// Base rules + themed packs (city, home & hosting, travel, digital, big scenes).
export const MANNERS_RULES: MannersRule[] = [...BASE_RULES, ...CITY, ...HOME, ...TRAVEL, ...DIGITAL, ...SCENES, ...WORK, ...STUDY, ...FRIENDS, ...PUBLIC, ...KIDS];

export const MANNERS_TOTAL = MANNERS_RULES.length;

export function getMannersRule(id: string): MannersRule | undefined {
  return MANNERS_RULES.find((r) => r.id === id);
}

const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

// The rules that suit the current player (age from sign-up) — kids get the
// kids' pack plus simple everyday cases, 55+ skip youth-only ones, and so on.
// Cached per audience.
let poolKey: string | null = null;
let pool: MannersRule[] = MANNERS_RULES;
export function mannersForAudience(): MannersRule[] {
  const key = currentAudienceKey();
  if (key !== poolKey) {
    const a = currentAudience();
    const fit = MANNERS_RULES.filter((r) => fitsAudience(r.audience, a));
    pool = fit.length >= 10 ? fit : MANNERS_RULES;
    poolKey = key;
  }
  return pool;
}

/**
 * Shuffle with a gentle lean towards the player's goals (work / study /
 * public / social from the survey): matching rules tend to come first, but
 * the others still show up — a nudge, not a filter.
 */
function leanShuffle(list: MannersRule[]): MannersRule[] {
  const a = currentAudience();
  const match = shuffle(list.filter((r) => audienceScore(r.audience, a) > 0));
  const rest = shuffle(list.filter((r) => audienceScore(r.audience, a) === 0));
  // Goal-matching rules get at least half of the draws; when they are the
  // majority anyway, the natural ratio is kept (no over-showing the few others).
  const p = Math.max(0.5, match.length / Math.max(1, list.length));
  const out: MannersRule[] = [];
  let i = 0;
  let j = 0;
  while (i < match.length || j < rest.length) {
    if (j >= rest.length || (i < match.length && Math.random() < p)) out.push(match[i++]);
    else out.push(rest[j++]);
  }
  return out;
}

// Rules of the previous round — the next one avoids them while it can.
let lastRound = new Set<string>();

/**
 * A quiz round that always feels new: unseen rules first, then the ones the
 * player got wrong, then the rest — never the previous round's rules while
 * there are others. Every round of 4+ carries at least one hard or trick case
 * when the pool has one.
 */
export function pickMannersRound(
  count: number,
  seen: string[] = [],
  missed: string[] = [],
): MannersRule[] {
  const seenSet = new Set(seen);
  const missedSet = new Set(missed);
  const all = mannersForAudience();
  const fresh = all.filter((r) => !lastRound.has(r.id));
  const base = fresh.length >= count ? fresh : all;
  const ranked = [
    ...leanShuffle(base.filter((r) => !seenSet.has(r.id))),
    ...leanShuffle(base.filter((r) => seenSet.has(r.id) && missedSet.has(r.id))),
    ...leanShuffle(base.filter((r) => seenSet.has(r.id) && !missedSet.has(r.id))),
  ];
  let round = ranked.slice(0, count);
  if (count >= 4) {
    const tough = (r: MannersRule) => !!r.kind;
    if (!round.some(tough)) {
      const extra = ranked.slice(count).find(tough);
      if (extra) round = [...round.slice(0, count - 1), extra];
    }
  }
  round = shuffle(round);
  lastRound = new Set(round.map((r) => r.id));
  return round;
}

/** Deterministic pick for a Path module (same question each visit). */
export function mannersForModule(moduleId: number, count = 1): MannersRule[] {
  const list = mannersForAudience();
  const out: MannersRule[] = [];
  for (let i = 0; i < count; i++) {
    out.push(list[(moduleId * 3 + i * 7) % list.length]);
  }
  return out;
}
