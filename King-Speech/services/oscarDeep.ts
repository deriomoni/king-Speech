// Oscar v6.7 — client side of the deep review (server/oscarDeep.ts).
// Royal / Emperor only: the caller decides (useRoyalAccess) whether to run it.
import { fetch as expoFetch } from "expo/fetch";
import { getApiUrl } from "@/lib/query-client";
import { ageGroupParam } from "@/lib/audience";
import { playerGender } from "@/lib/gender";
import type { Lang } from "@/context/LangContext";

export type OscarEventKind = "break" | "quiet" | "unstable" | "pause" | "filler" | "rush";

export interface OscarEvent {
  clip: number;
  t: number;
  dur: number;
  kind: OscarEventKind;
  word?: string;
  severity: 1 | 2 | 3;
}

export interface OscarDrill {
  type: "breathing" | "tongue" | "voice";
  title: string;
  text: string;
  why: string;
}

export interface OscarReport {
  version: "6.7";
  clips: { label: string; durationSec: number; envelope: number[]; transcript: string }[];
  events: OscarEvent[];
  stats: {
    durationSec: number;
    words: number;
    wpm: number;
    fillers: number;
    fillerWords: { word: string; count: number }[];
    pauses: number;
    breaks: number;
    quietSpots: number;
    unsteady: number;
    pitchRangeSt: number;
    steadiness: number;
  };
  summary: string;
  strengths: string[];
  tips: string[];
  drills: OscarDrill[];
  voiceScore: number;
}

/** One recorded take to review: base64 audio (preferred) or a file uri. */
export interface OscarClip {
  base64?: string;
  uri?: string;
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
export async function runOscarDeep(params: { clips: OscarClip[]; lang: Lang; kind: string }): Promise<OscarReport> {
  const clips = (
    await Promise.all(
      params.clips.slice(0, 8).map(async (c) => {
        const audioBase64 = await toBase64(c);
        return audioBase64 && audioBase64.length > 300 ? { audioBase64, label: c.label, text: c.text } : null;
      }),
    )
  ).filter(Boolean);
  if (!clips.length) throw new Error("no audio");
  const url = new URL("/api/oscar/deep", getApiUrl()).toString();
  const res = await expoFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clips, lang: params.lang, kind: params.kind, ageGroup: ageGroupParam(), gender: playerGender() }),
  });
  if (!res.ok) throw new Error(`oscar ${res.status}`);
  return (await res.json()) as OscarReport;
}
