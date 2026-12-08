// Interview «особое задание»: did the player weave every given word into the
// answer? Matching is by word stem (prefix), so inflected forms count:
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

/** Stem = word minus a short ending; never shorter than 4 letters (or the word). */
function stemOf(w: string): string {
  if (w.length <= 4) return w;
  const cut = w.length >= 8 ? 3 : 2;
  return w.slice(0, Math.max(4, w.length - cut));
}

export function matchChallengeWords(words: string[], transcript: string): ChallengeResult {
  const toks = tokens(transcript);
  const used = words.map((w) => {
    const parts = tokens(w);
    if (!parts.length) return false;
    // Multi-word items ("alarm clock") need every part present.
    return parts.every((p) => {
      const stem = stemOf(p);
      return toks.some((t) => t.startsWith(stem));
    });
  });
  const usedCount = used.filter(Boolean).length;
  const score10 = words.length ? Math.round((usedCount / words.length) * 100) / 10 : 0;
  return { words, used, usedCount, score10 };
}

/** Share of the challenge in the answer's final score. */
export const CHALLENGE_SHARE = 0.2;
