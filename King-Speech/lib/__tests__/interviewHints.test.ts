import { hintForQuestion, questionKind, QUESTION_HINTS } from "@/constants/interviewHints";
import { PUP_HINT } from "@/constants/speechTips";
import { gx } from "@/lib/gender";

describe("questionKind", () => {
  const cases: [string, string | null][] = [
    ["Расскажи немного о себе — чем занимаешься?", "about"],
    ["Tell us a little about yourself.?", "about"],
    ["Кто вызывает у тебя искреннее уважение и почему?", "opinion"],
    ["Как ты заботишься о себе в такие дни?", "method"],
    ["Что важнее — результат или сам процесс?", "choice"],
    ["Соцсети тебе больше помогают или отвлекают?", "choice"],
    ["Какая песня, мультик или книжка тебе очень нравится?", "favourite"],
    ["What cartoon or TV show do you like best?", "favourite"],
    ["Если бы можно было на один день стать другим человеком — кем и почему?", "hypothetical"],
    ["Какой совет ты дашь тому, кто волнуется выступать?", "advice"],
    ["Что для тебя значит приносить пользу другим?", "definition"],
    ["Как ты относишься к неудачам?", "struggle"],
    ["Какой случай тебя чему-то научил?", "story"],
    ["Почему важно говорить чётко и не торопиться?", "opinion"],
    ["Что помогает тебе сосредоточиться?", "method"],
    ["С кем ты любишь проводить свободное время?", "people"],
    ["Чему ты хочешь научиться в этом году?", "future"],
    ["Неге қателесу қалыпты нәрсе?", "struggle"],
    ["Сіз үшін жақсы із қалдыру деген не?", "definition"],
  ];
  it.each(cases)("%s → %s", (q, kind) => expect(questionKind(q)).toBe(kind));
});

describe("hintForQuestion", () => {
  it("gives ПУП for «о себе» and nothing for unknown kinds", () => {
    expect(hintForQuestion("Расскажи о себе")).toBe(PUP_HINT);
    expect(hintForQuestion("Как обычно проходит твой день")).toBeNull();
  });
  it("has full texts in every language with resolvable gender forms", () => {
    for (const tip of Object.values(QUESTION_HINTS)) {
      for (const lang of ["ru", "en", "kk"] as const) {
        expect(tip.title[lang].length).toBeGreaterThan(3);
        expect(gx(tip.body[lang])).not.toMatch(/[{}|]/);
      }
    }
  });
});
