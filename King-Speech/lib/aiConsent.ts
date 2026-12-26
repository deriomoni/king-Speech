/**
 * Speech analysis: the player's choice to have their speech analysed by
 * outside services (OpenAI, Anthropic, Apple) — App Review 5.1.2. After
 * signing in a calm card says Oscar is an AI helper and offers «Узнать
 * подробнее»; the «Анализ речи» screen has «Принять» / «Не принимать», and
 * the same switch lives in Settings. Until it's accepted, getApiUrl()
 * refuses and nothing is sent.
 *
 *   null  — not decided yet
 *   true  — accepted
 *   false — declined / turned off
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "@kingspeech_ai_consent_v1";
type State = boolean | null;

let state: State = null;
let loaded = false;
const listeners = new Set<(s: State) => void>();
let askListener: (() => void) | null = null;
let waiters: ((ok: boolean) => void)[] = [];

export async function loadAiConsent(): Promise<State> {
  if (loaded) return state;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    state = raw === "1" ? true : raw === "0" ? false : null;
  } catch {}
  loaded = true;
  listeners.forEach((l) => l(state));
  return state;
}

export function aiConsentLoaded(): boolean {
  return loaded;
}

export function getAiConsent(): State {
  return state;
}

export function hasAiConsent(): boolean {
  return state === true;
}

export async function setAiConsent(ok: boolean): Promise<void> {
  state = ok;
  listeners.forEach((l) => l(state));
  const w = waiters;
  waiters = [];
  w.forEach((r) => r(ok));
  await AsyncStorage.setItem(KEY, ok ? "1" : "0").catch(() => {});
}

/** Forget the choice (account deletion / sign-out): the next player is asked. */
export async function clearAiConsent(): Promise<void> {
  state = null;
  listeners.forEach((l) => l(state));
  await AsyncStorage.removeItem(KEY).catch(() => {});
}

export function onAiConsent(l: (s: State) => void): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Registered by AiConsentHost. */
export function setAiConsentAsker(l: (() => void) | null) {
  askListener = l;
}

/** Show the consent card (if not allowed yet) and resolve with the answer. */
export function requestAiConsent(): Promise<boolean> {
  if (state === true) return Promise.resolve(true);
  return new Promise((resolve) => {
    waiters.push(resolve);
    if (askListener) askListener();
    else resolve(false);
  });
}

export class AiConsentError extends Error {
  constructor() {
    super("AI processing not allowed by the player");
    this.name = "AiConsentError";
  }
}
