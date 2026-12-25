// Oscar v6.7 — client side of the deep review (server/oscarDeep.ts).
// Royal / Emperor only: the caller decides (useRoyalAccess) whether to run it.
import { fetch as expoFetch } from "expo/fetch";
import { postJson } from "@/lib/apiFetch";
import { ageGroupParam } from "@/lib/audience";
import { playerGender } from "@/lib/gender";
import type { Lang } from "@/context/LangContext";

export type OscarEventKind = "filler" | "pause" | "rush" | "quiet" | "accent" | "slip";
export type OscarLevelKind = "interview" | "tongue" | "reading" | "showtime" | "studio";

export interface OscarEvent {
  clip: number;
  t: number;
  dur: number;
  kind: OscarEventKind;
  word?: string;
  /** accent only: the key word was stressed (true) or not (false) */
  good?: boolean;
  severity: 1 | 2 | 3;
}

export interface OscarWord {
  w: string;
  s: number;
  e: number;
  f?: "filler" | "slip" | "accent" | "miss";
}

export interface OscarReport {
  version: "6.7";
  kind: OscarLevelKind;
  /** the four kinds this level is checked on, in display order */
  kinds: OscarEventKind[];
  score: number;
  summary: string;
  clips: { label: string; durationSec: number; envelope: number[]; words: OscarWord[] }[];
  events: OscarEvent[];
  advice: string;
  task: { title: string; text: string };
  stats: { durationSec: number; words: number; wpm: number; counts: Partial<Record<OscarEventKind, number>> };
}

/** One recorded take to review: base64 audio (preferred) or a file uri. */
export interface OscarClip {
  base64?: string;
  uri?: string;
  /** audio/m4a, audio/webm… (for playback of base64 takes) */
  mime?: string;
  label: string;
  /** the text the player was meant to say (tongue twister, poem…) */
  text?: string;
}

async function toBase64(c: OscarClip): Promise<string | null> {
  if (c.base64) return c.base64;
  if (!c.uri) return null;
  try {
    if (c.uri.startsWith("blob:") || c.uri.startsWith("data:") || c.uri.startsWith("http")) {
      const blob = await (await fetch(c.uri)).blob();
      return await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
        r.onerror = reject;
        r.readAsDataURL(blob);
      });
    }
    const FileSystem = require("expo-file-system/legacy");
    return await FileSystem.readAsStringAsync(c.uri, { encoding: "base64" });
  } catch {
    return null;
  }
}

/** Run the deep review. Throws on network / server failure (the screen shows a retry). */
export async function runOscarDeep(params: { clips: OscarClip[]; lang: Lang; kind: OscarLevelKind }): Promise<OscarReport> {
  const clips = (
    await Promise.all(
      params.clips.slice(0, 8).map(async (c) => {
        const audioBase64 = await toBase64(c);
        return audioBase64 && audioBase64.length > 300 ? { audioBase64, label: c.label, text: c.text } : null;
      }),
    )
  ).filter(Boolean);
  if (!clips.length) throw new Error("no audio");
  const report = await postJson<OscarReport>(
    "/api/oscar/deep",
    { clips, lang: params.lang, kind: params.kind, ageGroup: ageGroupParam(), gender: playerGender() },
    // several takes are transcribed + reviewed server-side: allow time for it
    { timeoutMs: 120_000, retries: 1, fetchImpl: expoFetch as any },
  );
  if (!isReport(report)) throw new Error("oscar: malformed report");
  return report;
}

/** The screen renders clips/events/stats directly — reject anything else. */
function isReport(r: unknown): r is OscarReport {
  const o = r as OscarReport | null;
  return (
    !!o &&
    typeof o === "object" &&
    Array.isArray(o.clips) &&
    Array.isArray(o.events) &&
    Array.isArray(o.kinds) &&
    typeof o.score === "number" &&
    !!o.stats &&
    !!o.task
  );
}
