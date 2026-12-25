// Who the player is, from the sign-up answers (age + survey), so content can
// be personalised: Royal-manners questions, interview questions and Show Time
// speeches. Kept deliberately coarse — a handful of groups, never guesses
// beyond what the player told us.
import type { UserProfile } from "@/context/AuthContext";

/** kid < 14 · teen 14–17 · young 18–24 · adult 25–54 · senior 55+ */
export type AgeGroup = "kid" | "teen" | "young" | "adult" | "senior";
/** What the player mostly needs speaking for. */
export type Focus = "work" | "study" | "public" | "social";

export type Audience = { age: AgeGroup | null; focus: Focus[] };

const AGE_MAP: Record<string, AgeGroup> = {
  under14: "kid",
  "14-17": "teen",
  "18-24": "young",
  "25-34": "adult",
  "35-44": "adult",
  "45-54": "adult",
  "55-66": "senior",
  "67plus": "senior",
};

/** Age-range ids the sign-up and Settings → Age offer. */
export const AGE_IDS = ["under14", "14-17", "18-24", "25-34", "35-44", "45-54", "55-66", "67plus"] as const;

/** Full years on a YYYY-MM-DD birthday, or null when it isn't a real past date. */
export function yearsFromBirthday(iso: string | undefined | null, now = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d || date > now) return null;
  let years = now.getFullYear() - y;
  if (now.getMonth() < mo - 1 || (now.getMonth() === mo - 1 && now.getDate() < d)) years--;
  return years >= 3 && years <= 120 ? years : null;
}

/** The age-range id a number of years falls into. */
export function ageIdForYears(years: number): (typeof AGE_IDS)[number] {
  if (years < 14) return "under14";
  if (years <= 17) return "14-17";
  if (years <= 24) return "18-24";
  if (years <= 34) return "25-34";
  if (years <= 44) return "35-44";
  if (years <= 54) return "45-54";
  if (years <= 66) return "55-66";
  return "67plus";
}

/** The player's age-range id: from the birthday when given (so it grows up
 *  with them), otherwise the range they picked. */
export function ageIdOf(user: Pick<UserProfile, "age" | "birthday"> | null | undefined): string | null {
  const years = yearsFromBirthday(user?.birthday);
  if (years != null) return ageIdForYears(years);
  return user?.age ?? null;
}

/** The player's age in years: exact from the birthday, otherwise the lower
 *  end of the range they picked (so age-gated content never shows too early). */
export function playerYears(user: Pick<UserProfile, "age" | "birthday"> | null | undefined): number | null {
  const years = yearsFromBirthday(user?.birthday);
  if (years != null) return years;
  const id = user?.age;
  if (!id) return null;
  if (id === "under14") return 10;
  if (id === "67plus") return 67;
  const lo = parseInt(id, 10);
  return Number.isFinite(lo) ? lo : null;
}

export function audienceOf(user: Pick<UserProfile, "age" | "birthday" | "survey"> | null | undefined): Audience {
  const ageId = ageIdOf(user);
  const age = ageId ? AGE_MAP[ageId] ?? null : null;
  const why = user?.survey?.why ?? [];
  const where = user?.survey?.where ?? [];
  const focus = new Set<Focus>();
  if (why.includes("work") || why.includes("interviews") || where.includes("meetings") || where.includes("presentations")) focus.add("work");
  if (why.includes("study") || where.includes("classes")) focus.add("study");
  if (why.includes("public") || why.includes("blog") || where.includes("events")) focus.add("public");
  if (why.includes("confidence") || why.includes("self") || where.includes("daily")) focus.add("social");
  // sensible defaults by age when the survey says little
  if (focus.size === 0) {
    if (age === "kid" || age === "teen") focus.add("study");
    else if (age === "young") { focus.add("study"); focus.add("work"); }
    else focus.add("social");
  }
  // children and teens don't get workplace content
  if (age === "kid" || age === "teen") focus.delete("work");
  return { age, focus: [...focus] };
}

/**
 * Content tag: which ages an item suits (undefined = every age except kids,
 * i.e. general adult-friendly content) and which focus it serves.
 */
export type AudienceTag = { ages?: AgeGroup[]; focus?: Focus[] };

const NON_KID: AgeGroup[] = ["teen", "young", "adult", "senior"];

/** Does an item fit the player at all? Unknown age → everything but kid-only. */
export function fitsAudience(tag: AudienceTag | undefined, a: Audience): boolean {
  const ages = tag?.ages ?? NON_KID;
  if (!a.age) return !(ages.length === 1 && ages[0] === "kid");
  if (!ages.includes(a.age)) return false;
  // 55+ who didn't say work matters to them: no office-only content
  if (a.age === "senior" && !a.focus.includes("work") && tag?.focus?.length && tag.focus.every((f) => f === "work")) {
    return false;
  }
  return true;
}

/** How relevant an item is (higher = show earlier): focus overlap. */
export function audienceScore(tag: AudienceTag | undefined, a: Audience): number {
  if (!tag?.focus?.length) return 0;
  return tag.focus.filter((f) => a.focus.includes(f)).length;
}

// ── The current player's audience ──────────────────────────────────────────
// Content loaders (manners, interview, Show Time) are plain functions called
// from many screens, so the root layout keeps this in sync with the signed-in
// profile (see syncAudience in app/_layout.tsx) instead of threading it
// through every call.
let current: Audience = { age: null, focus: [] };
let currentKey = "";

/** Set from the root layout on every render — cheap and idempotent. */
export function syncAudience(user: Pick<UserProfile, "age" | "birthday" | "survey"> | null | undefined): void {
  const next = audienceOf(user);
  const key = `${next.age ?? "-"}|${next.focus.slice().sort().join(",")}`;
  if (key === currentKey) return;
  current = next;
  currentKey = key;
}

export function currentAudience(): Audience {
  return current;
}

/** Short key of the current audience, for caches keyed by it. */
export function currentAudienceKey(): string {
  return currentKey;
}

/** Children get their own content set (kids' speeches, questions, manners). */
export function isKid(a: Audience = current): boolean {
  return a.age === "kid";
}

/** 55+ — no student/office-starter questions. */
export function isSenior(a: Audience = current): boolean {
  return a.age === "senior";
}

/** Sent with every speech-analysis request: the server grades under-14s gently. */
export function ageGroupParam(): AgeGroup | undefined {
  return current.age ?? undefined;
}

/**
 * Kids' scale for locally computed 0..10 scores: the gap to 10 shrinks by 40%
 * and a real attempt never drops below 5 (0 — silence — stays 0).
 */
export function kidLift10(v: number): number {
  if (!isKid() || v <= 0) return v;
  return Math.min(10, Math.max(5, 10 - (10 - v) * 0.6));
}
