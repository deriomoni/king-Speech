import { readingAccuracy, lenientReadingRatio } from "@/services/textAccuracy";

const words = (n: number) => Array.from({ length: n }, (_, i) => `слово${String.fromCharCode(1072 + (i % 30))}${i}`);

describe("reading accuracy with the 15-word allowance", () => {
  const text = words(100).join(" ");

  it("a clean reading is 100%", () => {
    expect(readingAccuracy(text, text)).toBe(1);
  });

  it("up to 15 changed or skipped words still count as 100%", () => {
    const said = words(100);
    for (let i = 0; i < 10; i++) said[i * 5] = "другое";
    said.splice(90, 5);
    expect(readingAccuracy(text, said.join(" "))).toBe(1);
  });

  it("only slips beyond 15 lower the score", () => {
    const said = words(100).slice(0, 75); // 25 skipped → 10 over the allowance
    expect(readingAccuracy(text, said.join(" "))).toBeCloseTo(0.9, 5);
  });

  it("too little heard → null (fall back to the server)", () => {
    expect(readingAccuracy(text, words(100).slice(0, 10).join(" "))).toBeNull();
    expect(readingAccuracy(text, "")).toBeNull();
  });

  it("the server ratio gets the same allowance", () => {
    expect(lenientReadingRatio(0.88, text)).toBe(1);
    expect(lenientReadingRatio(0.75, text)).toBeCloseTo(0.9, 5);
  });
});
