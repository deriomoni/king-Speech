import { DIARY_QUESTIONS, diaryQuestionText, randomQuestionId, todayQuestionIds } from "@/lib/diaryPrompts";

const themesOf = (ids: number[]) => ids.map((i) => DIARY_QUESTIONS[i].theme);

describe("todayQuestionIds", () => {
  it("gives three questions from three different themes, stable for the day", () => {
    for (let d = 1; d <= 28; d++) {
      const morning = new Date(2027, 1, d, 8);
      const ids = todayQuestionIds(morning, false);
      expect(ids).toHaveLength(3);
      expect(new Set(themesOf(ids)).size).toBe(3);
      expect(todayQuestionIds(new Date(2027, 1, d, 22), false)).toEqual(ids);
    }
  });
  it("opens the week on Monday and wraps it up on Friday", () => {
    expect(themesOf(todayQuestionIds(new Date(2027, 0, 4), false))).toContain("weekStart"); // Monday
    expect(themesOf(todayQuestionIds(new Date(2027, 0, 8), false))).toContain("weekEnd"); // Friday
    expect(themesOf(todayQuestionIds(new Date(2027, 0, 9), false))).toContain("weekend"); // Saturday
    expect(themesOf(todayQuestionIds(new Date(2027, 0, 6), false))).not.toContain("weekStart"); // Wednesday
  });
  it("keeps children and grown-ups apart", () => {
    for (let d = 1; d <= 60; d++) {
      const date = new Date(2027, 0, d);
      for (const i of todayQuestionIds(date, true)) expect(DIARY_QUESTIONS[i].for).not.toBe("adult");
      for (const i of todayQuestionIds(date, false)) expect(DIARY_QUESTIONS[i].for).not.toBe("kid");
    }
  });
});

describe("diary questions", () => {
  it("resolve gender forms", () => {
    for (let i = 0; i < DIARY_QUESTIONS.length; i++) {
      for (const lang of ["ru", "en", "kk"] as const) expect(diaryQuestionText(i, lang)).not.toMatch(/[{}|]/);
    }
  });
  it("shuffle never repeats the current question", () => {
    for (let k = 0; k < 50; k++) expect(randomQuestionId(5, false)).not.toBe(5);
  });
});
