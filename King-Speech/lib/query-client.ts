import { AiConsentError, getAiConsent, hasAiConsent, requestAiConsent } from "@/lib/aiConsent";
import { fetch } from "expo/fetch";
import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { Platform } from "react-native";
import Constants from "expo-constants";

/** Dev only: the API server (npm run server, port 5000) on the machine running Metro. */
function devApiUrl(): string | null {
  if (!__DEV__) return null;
  if (Platform.OS === "web") {
    const h = (globalThis as any).location?.hostname;
    return h ? `http://${h}:5000/` : null;
  }
  const hostUri = Constants.expoConfig?.hostUri ?? (Constants as any).expoGoConfig?.debuggerHost;
  const host = typeof hostUri === "string" ? hostUri.split(":")[0] : "";
  return host ? `http://${host}:5000/` : null;
}

/**
 * Resolves the HTTPS API base URL for TestFlight / production builds.
 * Prefer EXPO_PUBLIC_API_URL (full URL). Legacy: EXPO_PUBLIC_DOMAIN (host only).
 */
export function getApiUrl(): string {
  // Everything the server gets goes on to the AI services: nothing is sent
  // until the player allows it. Not asked yet → the consent card opens; a
  // «no» stands until the player changes it in Settings.
  if (!hasAiConsent()) {
    if (getAiConsent() === null) requestAiConsent().catch(() => {});
    throw new AiConsentError();
  }
  const explicit = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (explicit) {
    const normalized = explicit.replace(/\/$/, "");
    const url = normalized.includes("://")
      ? new URL(normalized)
      : new URL(`https://${normalized}`);
    if (url.protocol !== "https:" && !__DEV__) {
      throw new Error("EXPO_PUBLIC_API_URL must use HTTPS in production builds");
    }
    return `${url.origin}/`;
  }

  const host = process.env.EXPO_PUBLIC_DOMAIN?.trim();
  if (!host) {
    const dev = devApiUrl();
    if (dev) return dev;
    throw new Error(
      "Set EXPO_PUBLIC_API_URL (recommended) or EXPO_PUBLIC_DOMAIN for the API server",
    );
  }

  const url = new URL(`https://${host.replace(/^https?:\/\//, "")}`);
  return url.href;
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  route: string,
  data?: unknown | undefined,
): Promise<Response> {
  const baseUrl = getApiUrl();
  const url = new URL(route, baseUrl);

  const res = await fetch(url.toString(), {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const baseUrl = getApiUrl();
    const url = new URL(queryKey.join("/") as string, baseUrl);

    const res = await fetch(url.toString(), {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
