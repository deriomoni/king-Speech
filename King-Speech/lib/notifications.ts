// Local reminders: «пора позаниматься» and «забери ежедневную награду».
//
// Everything is scheduled on the device (no push server): every time the app
// starts, goes to the background or the player changes the setting, the next
// DAYS_AHEAD reminders are cancelled and scheduled again. If the player already
// practised and took the bonus today, today's reminder is skipped.
//
// Each day picks a scenario from what we know about the player — a streak at
// risk, a comeback after a break, the weekend, the time of day, a game mode —
// and a line from constants/notificationTexts that wasn't used on a nearby day.
import { Platform, Linking } from "react-native";
import type { Lang } from "@/context/LangContext";
import { REMINDER_TEXTS, type ReminderLine, type ReminderScenario } from "@/constants/notificationTexts";
import { gx } from "@/lib/gender";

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

/** Scenarios that rotate on an ordinary day (the rest depend on the player's state). */
const ROTATION: ReminderScenario[] = ["practice", "oscar", "showtime", "tongue", "interview", "reading", "practice", "oscar"];

export interface ReminderContext {
  lang: Lang;
  /** 0 = today, 1 = tomorrow… */
  dayOffset: number;
  date: Date;
  time: NotifyTime;
  practicedToday: boolean;
  rewardClaimedToday: boolean;
  /** consecutive practice days up to today (or yesterday) */
  streak: number;
  /** whole days since the last practice as of `date` (Infinity = never) */
  daysIdle: number;
  /** days counted from the epoch, shifts the rotation every day */
  seed: number;
}

/** Which scenario this day's reminder tells — null means skip the day. */
export function pickScenario(c: ReminderContext): ReminderScenario | null {
  if (c.dayOffset === 0) {
    if (c.practicedToday && c.rewardClaimedToday) return null;
    if (c.practicedToday) return "reward";
    if (c.streak >= 2) return "streak";
  }
  // tomorrow keeps today's streak going
  if (c.dayOffset === 1 && c.practicedToday && c.streak >= 2) return "streak";
  if (c.daysIdle >= 3 && Number.isFinite(c.daysIdle)) return "comeback";
  const day = c.seed + c.dayOffset;
  if (day % 4 === 3 && !(c.dayOffset === 0 && c.rewardClaimedToday)) return "reward";
  const weekday = c.date.getDay();
  if ((weekday === 0 || weekday === 6) && day % 2 === 0) return "weekend";
  if (day % 3 === 1) {
    const hour = c.date.getHours();
    return hour < 12 ? "morning" : hour < 17 ? "day" : "evening";
  }
  return ROTATION[((day % ROTATION.length) + ROTATION.length) % ROTATION.length];
}

/** Fill {name} / {n} and the gender forms. Null when the line needs a name we don't have. */
export function renderLine(line: ReminderLine, vars: { name?: string; streak: number }): { title: string; body: string } | null {
  const name = vars.name?.trim().split(/\s+/)[0] ?? "";
  const fill = (t: string) => gx(t.replace(/\{n\}/g, String(vars.streak)).replace(/\{name\}/g, name));
  if (!name && (line.title.includes("{name}") || line.body.includes("{name}"))) return null;
  return { title: fill(line.title), body: fill(line.body) };
}

/** A line of the scenario for this day; skips names we lack, adult jokes for kids and lines already used. */
export function pickLine(
  scenario: ReminderScenario,
  ctx: { lang: Lang; day: number; name?: string; streak: number; kid: boolean; used: Set<string> },
): { title: string; body: string } | null {
  const pool = (REMINDER_TEXTS[ctx.lang] ?? REMINDER_TEXTS.ru)[scenario].filter((l) => !(ctx.kid && l.adult));
  for (let i = 0; i < pool.length; i++) {
    const line = pool[(ctx.day * 7 + i) % pool.length];
    const key = `${scenario}:${line.title}`;
    if (ctx.used.has(key)) continue;
    const out = renderLine(line, ctx);
    if (!out) continue;
    ctx.used.add(key);
    return out;
  }
  return null;
}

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

const DAY_MS = 86_400_000;

function dayNumber(t: number | Date): number {
  const d = new Date(t);
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / DAY_MS);
}

/** Consecutive practice days ending today, or yesterday if today isn't done yet. */
export function practiceStreak(practiceTimes: number[], now = new Date()): number {
  const days = new Set(practiceTimes.map(dayNumber));
  let d = dayNumber(now);
  if (!days.has(d)) d -= 1;
  let n = 0;
  while (days.has(d)) { n++; d--; }
  return n;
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
  /** when the player practised (ms timestamps), for streaks and comebacks */
  practiceTimes?: number[];
  /** the player's name, for a few personal lines */
  name?: string;
  /** children get no grown-up jokes */
  kid?: boolean;
}) {
  const n = N();
  if (!n) return;
  try {
    await n.cancelAllScheduledNotificationsAsync();
    if (!opts.enabled) return;
    if (!(await n.getPermissionsAsync()).granted) return;
    await ensureChannel(n);

    const { hour, minute } = clockOf(opts.time, opts.customTime);
    const now = new Date();
    const seed = dayNumber(now);
    const times = opts.practiceTimes ?? [];
    const streak = practiceStreak(times, now);
    const lastDay = times.length ? Math.max(...times.map(dayNumber)) : -Infinity;
    const used = new Set<string>();

    for (let d = 0; d < DAYS_AHEAD; d++) {
      const at = new Date(now);
      at.setDate(now.getDate() + d);
      at.setHours(hour, minute, 0, 0);
      if (at.getTime() <= now.getTime() + 60_000) continue;

      const scenario = pickScenario({
        lang: opts.lang,
        dayOffset: d,
        date: at,
        time: opts.time,
        practicedToday: opts.practicedToday,
        rewardClaimedToday: opts.rewardClaimedToday,
        streak,
        daysIdle: dayNumber(at) - lastDay,
        seed,
      });
      if (!scenario) continue;
      const line =
        pickLine(scenario, { lang: opts.lang, day: seed + d, name: opts.name, streak, kid: !!opts.kid, used }) ??
        pickLine("practice", { lang: opts.lang, day: seed + d, name: opts.name, streak, kid: !!opts.kid, used });
      if (!line) continue;
      const kind = scenario === "reward" ? "reward" : "practice";
      await n.scheduleNotificationAsync({
        content: { title: line.title, body: line.body, data: { kind, scenario } },
        trigger: {
          type: n.SchedulableTriggerInputTypes.DATE,
          date: at,
          ...(Platform.OS === "android" ? { channelId: CHANNEL } : {}),
        },
      });
    }
  } catch {}
}
