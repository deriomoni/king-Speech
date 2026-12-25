import { useCallback, useRef } from "react";
import { Platform } from "react-native";
import { getSpeechRecognitionModule } from "@/lib/speechRecognition";
import type { Lang } from "@/context/LangContext";

// ─────────────────────────────────────────────────────────────────────────────
// useLiveTranscript — the words the player says, heard WHILE they read.
//
// Runs Apple's speech recognizer next to the reading recorder (which keeps
// recording the audio for Oscar exactly as before). At the end the reading
// is checked against the text word by word from this live transcript, so
// every misread or skipped word is known for sure — no second pass on the
// server's transcript.
//
// iOS only, Russian and English (Apple has no Kazakh model). Any failure —
// no permission, recognizer busy, an error mid-way — just leaves the
// transcript empty and the server's accuracy is used instead. The audio
// session is set exactly like the recorder's, so starting it never
// interrupts the recording.
// ─────────────────────────────────────────────────────────────────────────────

const LOCALE: Partial<Record<Lang, string>> = { ru: "ru-RU", en: "en-US" };
const IOS_SESSION = {
  category: "playAndRecord",
  categoryOptions: ["defaultToSpeaker", "allowBluetooth"],
  mode: "default",
};

type Sub = { remove: () => void };

export function useLiveTranscript() {
  const finalsRef = useRef<string[]>([]);
  const interimRef = useRef("");
  const subsRef = useRef<Sub[]>([]);
  const activeRef = useRef(false);
  const optsRef = useRef<Record<string, unknown> | null>(null);
  const endWaitRef = useRef<(() => void) | null>(null);

  const clear = () => {
    subsRef.current.forEach((s) => {
      try { s.remove(); } catch {}
    });
    subsRef.current = [];
  };

  /** Ask for speech-recognition access up front (before the countdown), so
   *  the system prompt never pops up in the middle of the reading. */
  const prepare = useCallback(async (lang: Lang): Promise<boolean> => {
    if (Platform.OS !== "ios" || !LOCALE[lang]) return false;
    const sr = getSpeechRecognitionModule();
    if (!sr) return false;
    try {
      if (!sr.isRecognitionAvailable()) return false;
      const p = await sr.requestPermissionsAsync();
      return !!p.granted;
    } catch {
      return false;
    }
  }, []);

  /** Start listening (call once the recorder is already running). */
  const start = useCallback((lang: Lang, hints: string[] = []) => {
    finalsRef.current = [];
    interimRef.current = "";
    activeRef.current = false;
    if (Platform.OS !== "ios" || !LOCALE[lang]) return;
    const sr = getSpeechRecognitionModule();
    if (!sr) return;
    clear();
    const opts: Record<string, unknown> = {
      lang: LOCALE[lang],
      interimResults: true,
      continuous: true,
      addsPunctuation: false,
      contextualStrings: hints.slice(0, 100),
      iosCategory: IOS_SESSION,
    };
    optsRef.current = opts;
    subsRef.current.push(
      sr.addListener("result", (e: any) => {
        const t = String(e?.results?.[0]?.transcript ?? "").trim();
        if (e?.isFinal) {
          if (t) finalsRef.current.push(t);
          interimRef.current = "";
        } else {
          interimRef.current = t;
        }
      }),
    );
    subsRef.current.push(
      sr.addListener("end", () => {
        // a session ended on its own (Apple caps them) — keep what it heard
        // and listen on; when we're stopping, this releases stop()
        if (interimRef.current) {
          finalsRef.current.push(interimRef.current);
          interimRef.current = "";
        }
        if (endWaitRef.current) { endWaitRef.current(); return; }
        if (activeRef.current && optsRef.current) {
          try { sr.start(optsRef.current); } catch { activeRef.current = false; }
        }
      }),
    );
    subsRef.current.push(
      sr.addListener("error", (e: any) => {
        const fatal = ["not-allowed", "service-not-allowed", "audio-capture", "language-not-supported"];
        if (fatal.includes(e?.error)) activeRef.current = false;
      }),
    );
    try {
      activeRef.current = true;
      sr.start(opts);
    } catch {
      activeRef.current = false;
      clear();
    }
  }, []);

  /** Stop and return everything heard (empty when recognition didn't run). */
  const stop = useCallback(async (): Promise<string> => {
    const sr = getSpeechRecognitionModule();
    const wasActive = activeRef.current;
    activeRef.current = false;
    if (sr && wasActive) {
      await new Promise<void>((resolve) => {
        const t = setTimeout(resolve, 1500);
        endWaitRef.current = () => { clearTimeout(t); resolve(); };
        try { sr.stop(); } catch { clearTimeout(t); resolve(); }
      });
      endWaitRef.current = null;
    }
    clear();
    const text = [...finalsRef.current, interimRef.current].join(" ").replace(/\s+/g, " ").trim();
    finalsRef.current = [];
    interimRef.current = "";
    return text;
  }, []);

  const cancel = useCallback(() => {
    const sr = getSpeechRecognitionModule();
    const wasActive = activeRef.current;
    activeRef.current = false;
    clear();
    finalsRef.current = [];
    interimRef.current = "";
    if (sr && wasActive) {
      try { sr.abort(); } catch {}
    }
  }, []);

  return { prepare, start, stop, cancel };
}
