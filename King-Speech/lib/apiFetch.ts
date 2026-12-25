/**
 * POST JSON to the speech server with a timeout and a couple of retries.
 *
 * Speech analysis and Oscar's review are the core of the game, so a single
 * dropped connection or a cold-starting server must not cost the player their
 * take. Retries only what is safe to retry: network errors, timeouts, 408/429
 * and 5xx. A 4xx means the request itself is wrong — retrying won't help.
 */
import { getApiUrl } from "@/lib/query-client";

type FetchLike = (url: string, init: any) => Promise<{ ok: boolean; status: number; json(): Promise<any> }>;

export interface PostJsonOptions {
  /** Per-attempt timeout. */
  timeoutMs?: number;
  /** Extra attempts after the first one. */
  retries?: number;
  /** Fetch implementation (expo/fetch for large bodies on native). */
  fetchImpl?: FetchLike;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function postJson<T>(path: string, body: unknown, opts: PostJsonOptions = {}): Promise<T> {
  const { timeoutMs = 60_000, retries = 2, fetchImpl = fetch as unknown as FetchLike } = opts;
  const url = new URL(path, getApiUrl()).toString();
  const payload = JSON.stringify(body);
  let lastError: ApiError = new ApiError("request not sent", null);

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await wait(800 * 2 ** (attempt - 1));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        signal: controller.signal,
      });
      if (res.ok) return (await res.json()) as T;
      lastError = new ApiError(`${path} ${res.status}`, res.status);
      if (!RETRYABLE_STATUS.has(res.status)) throw lastError;
    } catch (e) {
      if (e instanceof ApiError && e.status !== null && !RETRYABLE_STATUS.has(e.status)) throw e;
      lastError = e instanceof ApiError ? e : new ApiError(`${path}: ${String((e as Error)?.message ?? e)}`, null);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}
