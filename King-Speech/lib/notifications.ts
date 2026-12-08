// Local reminders: «пора позаниматься» and «забери ежедневную награду».
//
// Everything is scheduled on the device (no push server): every time the app
// starts, goes to the background or the player changes the setting, the next
// DAYS_AHEAD reminders are cancelled and scheduled again. Each day gets its own
// text, so the player doesn't see the same line every evening. If the player
// already practised and took the bonus today, today's reminder is skipped.
//
// The texts below are placeholders — the owner wants to write sharp and funny
// ones together later. Keep the {kind: lines} shape; any number of lines works.
import { Platform, Linking } from "react-native";
import type { Lang } from "@/context/LangContext";

export type NotifyTime = "morning" | "day" | "evening" | "custom";
/** The ready-made choices; «custom» is the player's own HH:MM. */
export const NOTIFY_TIMES: Exclude<NotifyTime, "custom">[] = ["morning", "day", "evening"];
export const DEFAULT_CUSTOM_TIME = "20:00";
/** Local clock time of each choice. */
export const NOTIFY_CLOCK: Record<Exclude<NotifyTime, "custom">, { hour: number; minute: number }> = {
  morning: { hour: 9, minute: 0 },
  day: { hour: 14, minute: 0 },
  evening: { hour: 19, minute: 30 },
};
/** What each choice is called in the settings. */
export const NOTIFY_NAMES: Record<NotifyTime, { ru: string; en: string; kk: string }> = {
  morning: { ru: "Утро", en: "Morning", kk: "Таң" },
  day: { ru: "День", en: "Day", kk: "Күндіз" },
  evening: { ru: "Вечер", en: "Evening", kk: "Кеш" },
  custom: { ru: "Своё время", en: "Custom time", kk: "Өз уақытым" },
};
/** "HH:MM" → hour/minute, or null if it isn't a real time. */
export function parseClock(v: string | undefined): { hour: number; minute: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(v ?? "");
  if (!m) return null;
  const hour = +m[1], minute = +m[2];
  return hour < 24 && minute < 60 ? { hour, minute } : null;
}
export function clockOf(t: NotifyTime, custom?: string) {
  if (t === "custom") return parseClock(custom) ?? parseClock(DEFAULT_CUSTOM_TIME)!;
  return NOTIFY_CLOCK[t];
}
export function clockLabel(t: NotifyTime, custom?: string) {
  const { hour, minute } = clockOf(t, custom);
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

const DAYS_AHEAD = 7;
const CHANNEL = "reminders";

type Kind = "practice" | "reward";
type Line = { title: string; body: string };

// TODO(content): write the final witty texts with the owner.
const TEXTS: Record<Lang, Record<Kind, Line[]>> = {
  ru: {
    practice: [
      { title: "Сцена ждёт 🎤", body: "Пять минут практики — и голос звучит увереннее. Заглянешь?" },
      { title: "Оскар скучает", body: "Он приготовил новое задание. Пора на тренировку!" },
      { title: "Минутка для голоса", body: "Одна скороговорка сегодня — плюс к уверенности завтра." },
    ],
    reward: [
      { title: "Награда дня готова 👑", body: "Монеты ждут — забери их, пока день не закончился." },
      { title: "Твои монеты на месте", body: "Ежедневная награда ещё не забрана. Не теряй серию!" },
    ],
  },
  en: {
    practice: [
      { title: "The stage is waiting 🎤", body: "Five minutes of practice and your voice sounds surer. Drop in?" },
      { title: "Oscar misses you", body: "He has a new task ready. Time to train!" },
      { title: "A minute for your voice", body: "One tongue twister today, more confidence tomorrow." },
    ],
    reward: [
      { title: "Today's reward is ready 👑", body: "Your coins are waiting — grab them before the day ends." },
      { title: "Your coins are here", body: "You haven't claimed today's reward. Keep the streak going!" },
    ],
  },
  kk: {
    practice: [
      { title: "Сахна күтіп тұр 🎤", body: "Бес минут жаттығу — дауысыңыз сенімдірек естіледі. Кіресіз бе?" },
      { title: "Оскар сізді сағынды", body: "Ол жаңа тапсырма дайындады. Жаттығуға уақыт келді!" },
      { title: "Дауысқа бір минут", body: "Бүгін бір жаңылтпаш — ертең көбірек сенім." },
    ],
    reward: [
      { title: "Күн сыйлығы дайын 👑", body: "Тиындар күтіп тұр — күн біткенше алып үлгеріңіз." },
      { title: "Тиындарыңыз осында", body: "Бүгінгі сыйлық әлі алынған жоқ. Серияны үзбеңіз!" },
    ],
  },
};

// expo-notifications is a native module: load it lazily so a dev client built
// before it was added (or web) keeps running — reminders are then a no-op.
type NotifModule = typeof import("expo-notifications");
let mod: NotifModule | null | undefined;
function N(): NotifModule | null {
  if (mod !== undefined) return mod;
  if (Platform.OS === "web") return (mod = null);
  try {
    mod = require("expo-notifications") as NotifModule;
    mod.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    mod = null;
  }
  return mod;
}

async function ensureChannel(n: NotifModule) {
  if (Platform.OS !== "android") return;
  await n.setNotificationChannelAsync(CHANNEL, {
    name: "Напоминания",
    importance: n.AndroidImportance.DEFAULT,
  });
}

export type Permission = "granted" | "denied" | "undetermined" | "unavailable";

export async function notificationPermission(): Promise<Permission> {
  const n = N();
  if (!n) return "unavailable";
  try {
    const p = await n.getPermissionsAsync();
    return p.granted ? "granted" : p.canAskAgain ? "undetermined" : "denied";
  } catch {
    return "unavailable";
  }
}

/** Ask once; returns whether reminders can be shown. */
export async function requestNotificationPermission(): Promise<boolean> {
  const n = N();
  if (!n) return false;
  try {
    const cur = await n.getPermissionsAsync();
    if (cur.granted) return true;
    if (!cur.canAskAgain) return false;
    const res = await n.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
    return res.granted;
  } catch {
    return false;
  }
}

/** The player said no earlier — only the system settings can turn it back on. */
export function openSystemNotificationSettings() {
  Linking.openSettings().catch(() => {});
}

export async function cancelReminders() {
  const n = N();
  if (!n) return;
  try {
    await n.cancelAllScheduledNotificationsAsync();
  } catch {}
}

/**
 * Re-plan the next week of reminders. Never asks for permission itself —
 * without it the schedule is just cleared.
 */
export async function scheduleReminders(opts: {
  enabled: boolean;
  time: NotifyTime;
  /** the player's own "HH:MM" when time is «custom» */
  customTime?: string;
  lang: Lang;
  practicedToday: boolean;
  rewardClaimedToday: boolean;
}) {
  const n = N();
  if (!n) return;
  try {
    await n.cancelAllScheduledNotificationsAsync();
    if (!opts.enabled) return;
    if (!(await n.getPermissionsAsync()).granted) return;
    await ensureChannel(n);

    const texts = TEXTS[opts.lang] ?? TEXTS.ru;
    const { hour, minute } = clockOf(opts.time, opts.customTime);
    const now = new Date();
    // A different starting line each day of the year, so the order shifts.
    const seed = Math.floor(now.getTime() / 86400000);

    for (let d = 0; d < DAYS_AHEAD; d++) {
      const at = new Date(now);
      at.setDate(now.getDate() + d);
      at.setHours(hour, minute, 0, 0);
      if (at.getTime() <= now.getTime() + 60_000) continue;

      let kind: Kind = (seed + d) % 3 === 2 ? "reward" : "practice";
      if (d === 0) {
        // Today: remind only about what's still undone.
        if (opts.practicedToday && opts.rewardClaimedToday) continue;
        if (opts.practicedToday) kind = "reward";
        else if (opts.rewardClaimedToday) kind = "practice";
      }
      const pool = texts[kind];
      const line = pool[(seed + d) % pool.length];
      await n.scheduleNotificationAsync({
        content: { title: line.title, body: line.body, data: { kind } },
        trigger: {
          type: n.SchedulableTriggerInputTypes.DATE,
          date: at,
          ...(Platform.OS === "android" ? { channelId: CHANNEL } : {}),
        },
      });
    }
  } catch {}
}
