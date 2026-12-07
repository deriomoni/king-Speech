// Audio-diary questions (shared by the record screen and the diary's «На
// сегодня» list). Each day gets its own three questions — the same all day,
// different the next (seeded by the local calendar day). Recording today on a
// question ticks it; a free recording (no question / another one) ticks the
// next open question, so «n/3» = today's recordings, capped at 3.
import type { DiaryEntry } from "@/lib/diaryStorage";

export const DIARY_QUESTIONS: { ru: string; en: string; kk: string }[] = [
  { ru: "Расскажи, как прошёл твой день.", en: "Tell me how your day went.", kk: "Күніңіз қалай өткенін айтып беріңіз." },
  { ru: "Что тебе запомнилось больше всего сегодня?", en: "What stuck with you the most today?", kk: "Бүгін сіздің есіңізде не көбірек қалды?" },
  { ru: "Что сегодня заставило тебя улыбнуться?", en: "What made you smile today?", kk: "Бүгін сізді не күлдірді?" },
  { ru: "Какой момент дня ты хочешь запомнить?", en: "Which moment of today do you want to remember?", kk: "Күннің қай сәтін есте сақтағыңыз келеді?" },
  { ru: "Что сегодня получилось лучше, чем ты ждал?", en: "What went better than you expected today?", kk: "Бүгін не күткеніңізден де жақсы шықты?" },
  { ru: "Что тебя сегодня удивило?", en: "What surprised you today?", kk: "Бүгін сізді не таң қалдырды?" },
  { ru: "О чём ты думаешь прямо сейчас?", en: "What are you thinking about right now?", kk: "Дәл қазір не туралы ойлап отырсыз?" },
  { ru: "Что было самым трудным сегодня?", en: "What was the hardest part of today?", kk: "Бүгін ең қиыны не болды?" },
  { ru: "За что ты можешь себя похвалить?", en: "What can you praise yourself for?", kk: "Өзіңізді не үшін мақтай аласыз?" },
  { ru: "Кому ты сегодня благодарен и почему?", en: "Who are you grateful to today, and why?", kk: "Бүгін кімге ризасыз және неге?" },
  { ru: "Что ты узнал сегодня нового?", en: "What did you learn today?", kk: "Бүгін қандай жаңа нәрсе білдіңіз?" },
  { ru: "Какое чувство было главным за день?", en: "Which feeling was the main one today?", kk: "Күні бойы қай сезім басым болды?" },
  { ru: "Что бы ты сделал иначе, если бы мог?", en: "What would you do differently if you could?", kk: "Мүмкіндігіңіз болса, нені басқаша істер едіңіз?" },
  { ru: "Чего ты ждёшь от завтрашнего дня?", en: "What are you looking forward to tomorrow?", kk: "Ертеңгі күннен не күтесіз?" },
  { ru: "Расскажи о разговоре, который тебе запомнился.", en: "Tell about a conversation you remember from today.", kk: "Есіңізде қалған бір әңгіме туралы айтып беріңіз." },
  { ru: "Что помогло тебе сегодня успокоиться?", en: "What helped you calm down today?", kk: "Бүгін сізге сабаңызға түсуге не көмектесті?" },
  { ru: "Когда сегодня ты почувствовал себя смелым?", en: "When did you feel brave today?", kk: "Бүгін қай кезде өзіңізді батыл сезіндіңіз?" },
  { ru: "Что тебя сейчас волнует больше всего?", en: "What's on your mind the most right now?", kk: "Қазір сізді ең көп не толғандырады?" },
  { ru: "Опиши свой день тремя словами — и объясни их.", en: "Describe your day in three words — and explain them.", kk: "Күніңізді үш сөзбен сипаттаңыз — және оларды түсіндіріңіз." },
  { ru: "Что маленькое, но приятное случилось сегодня?", en: "What small but nice thing happened today?", kk: "Бүгін қандай кішкентай, бірақ жағымды нәрсе болды?" },
  { ru: "О чём ты мечтаешь в последнее время?", en: "What have you been dreaming about lately?", kk: "Соңғы кезде не туралы армандайсыз?" },
  { ru: "Что ты хочешь сказать себе через год?", en: "What would you like to tell yourself a year from now?", kk: "Бір жылдан кейінгі өзіңізге не айтқыңыз келеді?" },
];

export const DAILY_PROMPTS = 3;

function dayNumber(d: Date) {
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
}

/** Today's question indices into DIARY_QUESTIONS (3 distinct, stable for the day). */
export function todayQuestionIds(now = new Date()): number[] {
  let seed = (dayNumber(now) * 2654435761) >>> 0;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const ids: number[] = [];
  while (ids.length < DAILY_PROMPTS) {
    const i = Math.floor(rnd() * DIARY_QUESTIONS.length);
    if (!ids.includes(i)) ids.push(i);
  }
  return ids;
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
