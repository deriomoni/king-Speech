// Interview «особое задание»: did the player weave every given word into the
// answer? Matching is by word stem (prefix) plus a few irregular stems
// («семя» ← «семена»), so inflected forms count:
// «кактус» ← «кактусом», «ипотека» ← «ипотеку», «қарбыз» ← «қарбызды».

export interface ChallengeResult {
  words: string[];
  used: boolean[];
  usedCount: number;
  /** 0..10 — 10 only when every word was used. */
  score10: number;
}

const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е");

function tokens(text: string): string[] {
  return norm(text)
    .split(/[^\p{L}\p{N}-]+/u)
    .flatMap((t) => t.split("-"))
    .filter(Boolean);
}

const VOWEL_END = /[аеиоуыэюяьйәіөүұ]$/;

/**
 * Stem = the word minus its ending, so other case / number forms match:
 * long words lose 2–3 letters (min 4), short ones ending in a vowel / ь / й
 * lose that letter (min 3): «окно» → «окн» (окна, окном), «нить» → «нит».
 */
function stemOf(w: string): string {
  if (w.length <= 4) return VOWEL_END.test(w) && w.length > 3 ? w.slice(0, -1) : w;
  const cut = w.length >= 8 ? 3 : 2;
  return w.slice(0, Math.max(4, w.length - cut));
}

/** Forms whose stem changes and a plain stem can't catch. */
const IRREGULAR: Record<string, string[]> = {
  семя: ["семен", "семечк"],
  время: ["времен"],
  дерево: ["деревь"],
  камень: ["камн", "каменн"],
  окно: ["окон"],
  часы: ["час"],
  весы: ["вес"],
};

/** Every stem a spoken word may start with to count as this part. */
function stemsOf(p: string): string[] {
  return [stemOf(p), ...(IRREGULAR[p] ?? [])];
}

export function matchChallengeWords(words: string[], transcript: string): ChallengeResult {
  const toks = tokens(transcript);
  const used = words.map((w) => {
    const parts = tokens(w);
    if (!parts.length) return false;
    // Multi-word items ("alarm clock") need every part present.
    return parts.every((p) => {
      const stems = stemsOf(p);
      return toks.some((t) => stems.some((st) => t.startsWith(st)));
    });
  });
  const usedCount = used.filter(Boolean).length;
  const score10 = words.length ? Math.round((usedCount / words.length) * 100) / 10 : 0;
  return { words, used, usedCount, score10 };
}

/** Share of the challenge in the answer's final score. */
export const CHALLENGE_SHARE = 0.2;
