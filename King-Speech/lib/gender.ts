// Russian is the only app language with grammatical gender. Content strings
// mark the player's gendered words as `{masculine|feminine}` or
// `{masculine|feminine|neutral}`; this resolves them for the current player.
// «Prefer not to say» is addressed in the masculine (Russian's generic form);
// the third, neutral variant in templates is ignored.

export type PlayerGender = "male" | "female" | "unspecified";

let current: PlayerGender = "unspecified";

export function setPlayerGender(g: string | null | undefined): void {
  current = g === "male" || g === "female" ? g : "unspecified";
}

export function playerGender(): PlayerGender {
  return current;
}

const TEMPLATE = /\{([^{}|]*)\|([^{}|]*)(?:\|([^{}|]*))?\}/g;

/** Resolve `{m|f}` / `{m|f|n}` templates for the player's gender. */
export function gx(text: string, g: PlayerGender = current): string {
  if (!text || text.indexOf("{") < 0) return text;
  return text.replace(TEMPLATE, (_, m: string, f: string) =>
    g === "female" ? f : m,
  );
}
