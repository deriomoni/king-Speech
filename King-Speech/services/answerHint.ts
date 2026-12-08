import { fetch as expoFetch } from "expo/fetch";
import { getApiUrl } from "@/lib/query-client";
import type { Lang } from "@/context/LangContext";

// Interview: advice on how to build the answer to ONE specific question
// (server: /api/answer-hint, Claude). Cached per question for the session;
// any failure / timeout resolves to null and the UI keeps its generic hint.

export interface AnswerHint {
  title: string;
  body: string;
}

const cache = new Map<string, Promise<AnswerHint | null>>();

export function fetchAnswerHint(question: string, lang: Lang, timeoutMs = 9000): Promise<AnswerHint | null> {
  const q = (question || "").trim();
  if (q.length < 4) return Promise.resolve(null);
  const key = `${lang}|${q}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const request = (async (): Promise<AnswerHint | null> => {
    try {
      const url = new URL("/api/answer-hint", getApiUrl()).toString();
      const res = await expoFetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, lang }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data?.available || typeof data.title !== "string" || typeof data.body !== "string") return null;
      return { title: data.title, body: data.body };
    } catch {
      return null;
    }
  })();
  const raced = Promise.race([
    request,
    new Promise<AnswerHint | null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
  ]).then((r) => {
    if (!r) cache.delete(key); // retry next time
    return r;
  });
  cache.set(key, raced);
  return raced;
}
