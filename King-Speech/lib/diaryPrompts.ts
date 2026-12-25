// Audio-diary questions (shared by the record screen and the diary's «На
// сегодня» list). Each day gets its own three questions from three different
// themes — the same all day, different the next (seeded by the local calendar
// day). Mondays, Fridays and weekends bring a question of their own; children
// and grown-ups get questions about their own lives (school vs. work). Recording today on a
// question ticks it; a free recording (no question / another one) ticks the
// next open question, so «n/3» = today's recordings, capped at 3.
import type { DiaryEntry } from "@/lib/diaryStorage";
import type { Lang } from "@/context/LangContext";
import { currentAudience, isKid } from "@/lib/audience";
import { gx } from "@/lib/gender";

export type DiaryTheme = "day" | "feelings" | "voice" | "story" | "goals" | "weekStart" | "weekEnd" | "weekend";

export type DiaryQuestion = {
  ru: string;
  en: string;
  kk: string;
  theme: DiaryTheme;
  /** only for children / only for grown-ups (school vs. work…) */
  for?: "kid" | "adult";
};

// Order matters: saved entries keep the index of their question, so new
// questions are only ever appended. Gender forms use `{male|female}` (lib/gender).
export const DIARY_QUESTIONS: DiaryQuestion[] = [
  { theme: "day", ru: "Расскажи, как прошёл твой день.", en: "Tell me how your day went.", kk: "Күніңіз қалай өткенін айтып беріңіз." },
  { theme: "day", ru: "Что тебе запомнилось больше всего сегодня?", en: "What stuck with you the most today?", kk: "Бүгін сіздің есіңізде не көбірек қалды?" },
  { theme: "feelings", ru: "Что сегодня заставило тебя улыбнуться?", en: "What made you smile today?", kk: "Бүгін сізді не күлдірді?" },
  { theme: "day", ru: "Какой момент дня ты хочешь запомнить?", en: "Which moment of today do you want to remember?", kk: "Күннің қай сәтін есте сақтағыңыз келеді?" },
  { theme: "day", ru: "Что сегодня получилось лучше, чем ты ждал{|а}?", en: "What went better than you expected today?", kk: "Бүгін не күткеніңізден де жақсы шықты?" },
  { theme: "day", ru: "Что тебя сегодня удивило?", en: "What surprised you today?", kk: "Бүгін сізді не таң қалдырды?" },
  { theme: "feelings", ru: "О чём ты думаешь прямо сейчас?", en: "What are you thinking about right now?", kk: "Дәл қазір не туралы ойлап отырсыз?" },
  { theme: "day", ru: "Что было самым трудным сегодня?", en: "What was the hardest part of today?", kk: "Бүгін ең қиыны не болды?" },
  { theme: "feelings", ru: "За что ты можешь себя похвалить?", en: "What can you praise yourself for?", kk: "Өзіңізді не үшін мақтай аласыз?" },
  { theme: "feelings", ru: "Кому ты сегодня благодар{ен|на} и почему?", en: "Who are you grateful to today, and why?", kk: "Бүгін кімге ризасыз және неге?" },
  { theme: "day", ru: "Что ты узнал{|а} сегодня нового?", en: "What did you learn today?", kk: "Бүгін қандай жаңа нәрсе білдіңіз?" },
  { theme: "feelings", ru: "Какое чувство было главным за день?", en: "Which feeling was the main one today?", kk: "Күні бойы қай сезім басым болды?" },
  { theme: "day", ru: "Что бы ты сделал{|а} иначе, если бы мог{|ла}?", en: "What would you do differently if you could?", kk: "Мүмкіндігіңіз болса, нені басқаша істер едіңіз?" },
  { theme: "goals", ru: "Чего ты ждёшь от завтрашнего дня?", en: "What are you looking forward to tomorrow?", kk: "Ертеңгі күннен не күтесіз?" },
  { theme: "voice", ru: "Расскажи о разговоре, который тебе запомнился.", en: "Tell about a conversation you remember from today.", kk: "Есіңізде қалған бір әңгіме туралы айтып беріңіз." },
  { theme: "feelings", ru: "Что помогло тебе сегодня успокоиться?", en: "What helped you calm down today?", kk: "Бүгін сізге сабаңызға түсуге не көмектесті?" },
  { theme: "feelings", ru: "Когда сегодня ты почувствовал{|а} себя смел{ым|ой}?", en: "When did you feel brave today?", kk: "Бүгін қай кезде өзіңізді батыл сезіндіңіз?" },
  { theme: "feelings", ru: "Что тебя сейчас волнует больше всего?", en: "What's on your mind the most right now?", kk: "Қазір сізді ең көп не толғандырады?" },
  { theme: "story", ru: "Опиши свой день тремя словами — и объясни их.", en: "Describe your day in three words — and explain them.", kk: "Күніңізді үш сөзбен сипаттаңыз — және оларды түсіндіріңіз." },
  { theme: "day", ru: "Что маленькое, но приятное случилось сегодня?", en: "What small but nice thing happened today?", kk: "Бүгін қандай кішкентай, бірақ жағымды нәрсе болды?" },
  { theme: "goals", ru: "О чём ты мечтаешь в последнее время?", en: "What have you been dreaming about lately?", kk: "Соңғы кезде не туралы армандайсыз?" },
  { theme: "goals", ru: "Что ты хочешь сказать себе через год?", en: "What would you like to tell yourself a year from now?", kk: "Бір жылдан кейінгі өзіңізге не айтқыңыз келеді?" },

  // ── voice: speaking in real life ──
  { theme: "voice", ru: "Где тебе сегодня пришлось говорить вслух? Как это было?", en: "Where did you have to speak up today? How did it go?", kk: "Бүгін қай жерде дауыстап сөйлеуге тура келді? Қалай өтті?" },
  { theme: "voice", ru: "Вспомни момент, когда тебя сегодня внимательно слушали.", en: "Recall a moment today when people really listened to you.", kk: "Бүгін сізді мұқият тыңдаған сәтті еске түсіріңіз." },
  { theme: "voice", ru: "Было ли сегодня, что ты хотел{|а} что-то сказать, но промолчал{|а}? Скажи это сейчас.", en: "Was there something you wanted to say today but didn't? Say it now.", kk: "Бүгін бір нәрсе айтқыңыз келіп, үндемей қалған кез болды ма? Қазір айтыңыз." },
  { theme: "voice", ru: "Объясни что-то, в чём ты хорошо разбираешься, так, чтобы понял ребёнок.", en: "Explain something you know well so that a child would understand.", kk: "Жақсы білетін бір нәрсені бала түсінетіндей етіп түсіндіріңіз.", for: "adult" },
  { theme: "voice", ru: "Объясни своё любимое занятие так, будто рассказываешь другу, который о нём не слышал.", en: "Explain your favourite hobby as if to a friend who's never heard of it.", kk: "Сүйікті ісіңізді ол туралы естімеген досыңызға айтып тұрғандай түсіндіріңіз." },
  { theme: "voice", ru: "Скажи тост за сегодняшний день — коротко и красиво.", en: "Make a toast to today — short and beautiful.", kk: "Бүгінгі күнге қысқа әрі әдемі тілек айтыңыз." },
  { theme: "voice", ru: "Каким голосом ты сегодня говорил{|а} чаще: уверенным, тихим, весёлым? Почему?", en: "Which voice did you use most today: confident, quiet, cheerful? Why?", kk: "Бүгін көбіне қандай дауыспен сөйледіңіз: сенімді, тыныш, көңілді? Неге?" },

  // ── story: imagination and retelling ──
  { theme: "story", ru: "Перескажи свой любимый фильм или мультфильм за одну минуту.", en: "Retell your favourite film or cartoon in one minute.", kk: "Сүйікті фильміңізді немесе мультфильміңізді бір минутта айтып беріңіз." },
  { theme: "story", ru: "Представь, что ты ведущий новостей. Расскажи главную новость своего дня.", en: "Imagine you're a news anchor. Report the top story of your day.", kk: "Жаңалықтар жүргізушісісіз деп елестетіңіз. Күніңіздің басты жаңалығын айтыңыз." },
  { theme: "story", ru: "Если бы у твоего дня было название, как у книги, — какое? Почему?", en: "If your day were a book, what would its title be? Why?", kk: "Күніңіз кітап болса, оның аты қандай болар еді? Неге?" },
  { theme: "story", ru: "Расскажи историю из детства, которую любишь вспоминать.", en: "Tell a childhood story you love to remember.", kk: "Еске алғанды жақсы көретін балалық шақ оқиғасын айтып беріңіз.", for: "adult" },
  { theme: "story", ru: "Придумай короткую сказку, где главный герой — ты.", en: "Make up a short fairy tale where you're the hero.", kk: "Басты кейіпкері өзіңіз болатын қысқа ертегі ойлап табыңыз." },
  { theme: "story", ru: "Опиши место, где тебе спокойнее всего, так, чтобы его можно было представить.", en: "Describe the place where you feel calmest so vividly that it can be pictured.", kk: "Өзіңізді ең тыныш сезінетін жерді көз алдына келетіндей етіп сипаттаңыз." },
  { theme: "story", ru: "Если бы ты мог{|ла} поговорить с любым человеком в истории — с кем и о чём?", en: "If you could talk to anyone in history, who would it be and what about?", kk: "Тарихтағы кез келген адаммен сөйлесе алсаңыз — кіммен және не туралы?" },

  // ── feelings and gratitude ──
  { theme: "feelings", ru: "Назови три вещи, за которые ты сегодня благодар{ен|на}.", en: "Name three things you're grateful for today.", kk: "Бүгін ризашылық білдіретін үш нәрсені атаңыз." },
  { theme: "feelings", ru: "Что сегодня дало тебе сил?", en: "What gave you energy today?", kk: "Бүгін сізге не күш берді?" },
  { theme: "feelings", ru: "Что ты сделал{|а} сегодня для себя?", en: "What did you do for yourself today?", kk: "Бүгін өзіңіз үшін не істедіңіз?" },
  { theme: "feelings", ru: "Кто сегодня сделал твой день лучше?", en: "Who made your day better today?", kk: "Бүгін күніңізді кім жақсартты?" },

  // ── goals ──
  { theme: "goals", ru: "Какую одну вещь ты хочешь сделать завтра обязательно?", en: "What's the one thing you definitely want to do tomorrow?", kk: "Ертең міндетті түрде істегіңіз келетін бір нәрсе қандай?" },
  { theme: "goals", ru: "Чему ты хочешь научиться в этом месяце?", en: "What do you want to learn this month?", kk: "Осы айда нені үйренгіңіз келеді?" },
  { theme: "goals", ru: "Какой ты видишь свою речь через полгода тренировок?", en: "How do you see your speaking after six months of practice?", kk: "Жарты жыл жаттыққаннан кейін сөзіңізді қандай деп елестетесіз?" },
  { theme: "goals", ru: "Что мешает тебе говорить смелее — и что с этим можно сделать?", en: "What stops you from speaking more boldly — and what can you do about it?", kk: "Батылырақ сөйлеуге не кедергі — және онымен не істеуге болады?" },

  // ── kids ──
  { theme: "day", for: "kid", ru: "Что интересного было сегодня в школе?", en: "What was interesting at school today?", kk: "Бүгін мектепте не қызық болды?" },
  { theme: "story", for: "kid", ru: "Во что ты сегодня играл{|а}? Расскажи правила, будто учишь друга.", en: "What did you play today? Explain the rules as if teaching a friend.", kk: "Бүгін не ойнадыңыз? Досыңызды үйретіп тұрғандай ережесін айтыңыз." },
  { theme: "story", for: "kid", ru: "Если бы у тебя была суперсила на один день, какая и что бы ты сделал{|а}?", en: "If you had a superpower for one day, what would it be and what would you do?", kk: "Бір күнге супер күшіңіз болса, қандай болар еді және не істер едіңіз?" },
  { theme: "feelings", for: "kid", ru: "Расскажи о своём лучшем друге: какой он и почему вы дружите?", en: "Tell about your best friend: what are they like and why are you friends?", kk: "Ең жақын досыңыз туралы айтыңыз: ол қандай және неге доссыздар?" },
  { theme: "story", for: "kid", ru: "Придумай, о чём думает твоё любимое животное прямо сейчас.", en: "Imagine what your favourite animal is thinking right now.", kk: "Сүйікті жануарыңыз дәл қазір не ойлап отырғанын ойлап табыңыз." },

  // ── grown-ups ──
  { theme: "day", for: "adult", ru: "Какой рабочий момент сегодня был самым удачным?", en: "What was your best moment at work or study today?", kk: "Бүгін жұмыста немесе оқуда ең сәтті сәт қандай болды?" },
  { theme: "voice", for: "adult", ru: "Представь, что тебе дали минуту на встрече. Что бы ты сказал{|а} о своём проекте?", en: "Imagine you've got one minute in a meeting. What would you say about your project?", kk: "Жиналыста бір минут берілді делік. Жобаңыз туралы не айтар едіңіз?" },

  // ── by day of the week ──
  { theme: "weekStart", ru: "Неделя только началась. Чего ты от неё ждёшь?", en: "The week has just started. What do you expect from it?", kk: "Апта жаңа басталды. Одан не күтесіз?" },
  { theme: "weekStart", ru: "Какая одна цель на эту неделю сделает тебя счастливее?", en: "Which one goal for this week would make you happier?", kk: "Осы аптадағы қай бір мақсат сізді бақыттырақ етеді?" },
  { theme: "weekEnd", ru: "Неделя подходит к концу. Чем ты гордишься больше всего?", en: "The week is almost over. What are you proudest of?", kk: "Апта аяқталып келеді. Ең көп немен мақтанасыз?" },
  { theme: "weekEnd", ru: "Какой день этой недели был лучшим и почему?", en: "Which day this week was the best, and why?", kk: "Осы аптаның қай күні ең жақсы болды және неге?" },
  { theme: "weekend", ru: "Как ты хочешь провести эти выходные?", en: "How do you want to spend this weekend?", kk: "Осы демалысты қалай өткізгіңіз келеді?" },
  { theme: "weekend", ru: "Что приятного ты успел{|а} сделать в выходные?", en: "What nice thing did you manage to do this weekend?", kk: "Демалыста қандай жағымды нәрсе істеп үлгердіңіз?" },
];

export const DAILY_PROMPTS = 3;

function dayNumber(d: Date) {
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
}

/** The question's text in the player's language, with gender forms resolved. */
export function diaryQuestionText(id: number, lang: Lang): string {
  const q = DIARY_QUESTIONS[id] ?? DIARY_QUESTIONS[0];
  return gx(q[lang] ?? q.ru);
}

/** Questions that suit the player at all (kid / grown-up). */
function eligibleIds(kid: boolean): number[] {
  return DIARY_QUESTIONS.flatMap((q, i) => (q.for === (kid ? "adult" : "kid") ? [] : [i]));
}

/** The day-of-week theme for this date, if it has one. */
function weekTheme(now: Date): DiaryTheme | null {
  const wd = now.getDay();
  if (wd === 1) return "weekStart";
  if (wd === 5) return "weekEnd";
  if (wd === 0 || wd === 6) return "weekend";
  return null;
}

const WEEK_THEMES: DiaryTheme[] = ["weekStart", "weekEnd", "weekend"];

/** Today's question indices into DIARY_QUESTIONS (3 distinct themes, stable for the day). */
export function todayQuestionIds(now = new Date(), kid = isKid(currentAudience())): number[] {
  let seed = (dayNumber(now) * 2654435761) >>> 0;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const pool = eligibleIds(kid);
  const ids: number[] = [];
  const themes = new Set<DiaryTheme>();
  const take = (from: number[]) => {
    const free = from.filter((i) => !ids.includes(i) && !themes.has(DIARY_QUESTIONS[i].theme));
    if (!free.length) return;
    const i = free[Math.floor(rnd() * free.length)];
    ids.push(i);
    themes.add(DIARY_QUESTIONS[i].theme);
  };
  const week = weekTheme(now);
  if (week) take(pool.filter((i) => DIARY_QUESTIONS[i].theme === week));
  const everyday = pool.filter((i) => !WEEK_THEMES.includes(DIARY_QUESTIONS[i].theme));
  for (let guard = 0; ids.length < DAILY_PROMPTS && guard < 20; guard++) take(everyday);
  // fewer themes than slots (shouldn't happen): fill with any unused question
  while (ids.length < DAILY_PROMPTS) {
    const i = everyday[Math.floor(rnd() * everyday.length)];
    if (!ids.includes(i)) ids.push(i);
  }
  return ids;
}

/** A random everyday question for the «shuffle» button, never the same as `prev`. */
export function randomQuestionId(prev: number, kid = isKid(currentAudience())): number {
  const pool = eligibleIds(kid).filter((i) => !WEEK_THEMES.includes(DIARY_QUESTIONS[i].theme) && i !== prev);
  return pool[Math.floor(Math.random() * pool.length)] ?? 0;
}

function sameDay(ms: number, d: Date) {
  const x = new Date(ms);
  return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth() && x.getDate() === d.getDate();
}

/** Today's questions with a done flag each. */
export function todayPrompts(entries: DiaryEntry[], now = new Date()): { id: number; done: boolean }[] {
  const ids = todayQuestionIds(now);
  const today = entries.filter((e) => sameDay(e.date, now));
  const answered = new Set(today.map((e) => e.prompt).filter((p): p is number => typeof p === "number" && ids.includes(p)));
  let free = today.filter((e) => !(typeof e.prompt === "number" && ids.includes(e.prompt))).length;
  return ids.map((id) => {
    if (answered.has(id)) return { id, done: true };
    if (free > 0) {
      free -= 1;
      return { id, done: true };
    }
    return { id, done: false };
  });
}
