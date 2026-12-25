jest.mock("react-native", () => ({ Platform: { OS: "ios" }, Linking: { openSettings: jest.fn() } }));

import { REMINDER_TEXTS } from "@/constants/notificationTexts";
import { pickLine, pickScenario, practiceStreak, type ReminderContext } from "@/lib/notifications";

const DAY = 86_400_000;
const base = (over: Partial<ReminderContext> = {}): ReminderContext => ({
  lang: "ru",
  dayOffset: 2,
  date: new Date(2026, 11, 23, 19, 30), // Wednesday evening
  time: "evening",
  practicedToday: false,
  rewardClaimedToday: false,
  streak: 0,
  daysIdle: 1,
  seed: 20_000,
  ...over,
});

describe("practiceStreak", () => {
  const now = new Date(2026, 11, 25, 12);
  it("counts consecutive days ending today", () => {
    expect(practiceStreak([now.getTime(), now.getTime() - DAY, now.getTime() - 2 * DAY], now)).toBe(3);
  });
  it("keeps yesterday's streak alive before today's practice", () => {
    expect(practiceStreak([now.getTime() - DAY, now.getTime() - 2 * DAY], now)).toBe(2);
  });
  it("is zero after a gap", () => {
    expect(practiceStreak([now.getTime() - 3 * DAY], now)).toBe(0);
  });
});

describe("pickScenario", () => {
  it("skips today when everything is done", () => {
    expect(pickScenario(base({ dayOffset: 0, practicedToday: true, rewardClaimedToday: true }))).toBeNull();
  });
  it("reminds about the reward once practice is done", () => {
    expect(pickScenario(base({ dayOffset: 0, practicedToday: true }))).toBe("reward");
  });
  it("protects a streak at risk", () => {
    expect(pickScenario(base({ dayOffset: 0, streak: 5 }))).toBe("streak");
  });
  it("calls the player back after a break", () => {
    expect(pickScenario(base({ daysIdle: 4 }))).toBe("comeback");
  });
  it("varies over a week", () => {
    const seen = new Set(Array.from({ length: 7 }, (_, d) => pickScenario(base({ dayOffset: d, seed: 20_001 }))));
    expect(seen.size).toBeGreaterThanOrEqual(3);
  });
});

describe("pickLine", () => {
  it("fills the streak and never repeats a line", () => {
    const used = new Set<string>();
    const a = pickLine("streak", { lang: "ru", day: 1, streak: 6, kid: false, used });
    const b = pickLine("streak", { lang: "ru", day: 1, streak: 6, kid: false, used });
    expect(a?.title).not.toEqual(b?.title);
    expect(`${a?.title} ${a?.body}`).not.toMatch(/\{n\}/);
  });
  it("skips lines with {name} when the name is unknown", () => {
    const used = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const l = pickLine("practice", { lang: "en", day: i, streak: 0, kid: false, used });
      if (l) expect(`${l.title}${l.body}`).not.toMatch(/\{name\}/);
    }
  });
  it("gives children no grown-up jokes", () => {
    const adult = new Set(REMINDER_TEXTS.ru.interview.filter((l) => l.adult).map((l) => l.title));
    for (let day = 0; day < 20; day++) {
      const l = pickLine("interview", { lang: "ru", day, streak: 0, kid: true, used: new Set() });
      expect(adult.has(l!.title)).toBe(false);
    }
  });
  it("has every scenario in every language", () => {
    for (const lang of ["ru", "en", "kk"] as const) {
      for (const lines of Object.values(REMINDER_TEXTS[lang])) expect(lines.length).toBeGreaterThanOrEqual(4);
    }
  });
});
