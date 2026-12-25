import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Platform,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "@/lib/haptics";
import { useTheme } from "@/context/ThemeContext";
import { useLang, pickLang } from "@/context/LangContext";
import WaveformRecorder from "@/components/WaveformRecorder";
import { useWaveformBars, WAVEFORM_BAR_MIN, WAVEFORM_BAR_MAX } from "@/hooks/useWaveformBars";
import { RecDot } from "@/components/RecButton";
import { rs } from "@/lib/responsive";
import { speechRecordingOptions } from "@/lib/speechRecording";

let Audio: any = null;
if (Platform.OS !== "web") {
  Audio = require("@/lib/av").Audio;
}

export type RecordingPhase =
  | "idle"
  | "recording"
  | "paused"
  | "analyzing"
  | "done";

interface RecordingSession {
  id: number;
  mediaRecorder: MediaRecorder | null;
  stream: MediaStream | null;
  chunks: Blob[];
  blob: Blob | null;
  stopPromise: Promise<void> | null;
  resolveStop: (() => void) | null;
}

interface Props {
  /**
   * Called when the user stops recording. `audioBase64` is the recorded
   * audio encoded as base64 (no data: prefix). May be undefined if the mic
   * was unavailable; consumers must handle that gracefully.
   */
  onRecordingComplete: (
    durationSeconds: number,
    audioBase64?: string,
    mimeType?: string,
    /** Normalized (0..1) amplitude bars of the take, for a replay waveform. */
    waveform?: number[],
  ) => void;
  colors: import("@/constants/colors").AppColors;
  /** Overrides the idle start-button label (default: "Начать запись"). */
  startLabel?: string;
  /** Only a «Стоп» button while recording (no restart / pause). */
  stopOnly?: boolean;
  /** Every phase change (idle → recording → …), e.g. to lock hints once a take starts. */
  onPhaseChange?: (phase: RecordingPhase) => void;
}

export default function WaveformVoiceRecorder({
  onRecordingComplete,
  colors: _colors,
  startLabel,
  stopOnly,
  onPhaseChange,
}: Props) {
  const { lang } = useLang();
  const { theme } = useTheme();
  const [phase, setPhase] = useState<RecordingPhase>("idle");
  useEffect(() => {
    onPhaseChange?.(phase);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- report phase changes only
  }, [phase]);

  const [webStream, setWebStream] = useState<MediaStream | null>(null);
  const [nativeRecording, setNativeRecording] = useState<any | null>(null);

  // Each call to startRecording bumps the session id. Promise resolvers and
  // stream handlers are bound to a session so a stale onstop from a previous
  // session can never resolve the active session's stop promise.
  const sessionRef = useRef<RecordingSession | null>(null);
  const sessionCounterRef = useRef(0);

  const recordingRef = useRef<any>(null);
  const audioUriRef = useRef<string | null>(null);

  const isRecording = phase === "recording";
  const isPaused = phase === "paused";

  const { bars, elapsedSeconds, reset } = useWaveformBars({
    isRecording: isRecording || isPaused,
    isPaused,
    recording: nativeRecording,
    webStream,
  });

  useEffect(() => {
    return () => {
      // Final cleanup so the mic isn't left hot when the screen unmounts.
      const s = sessionRef.current;
      try {
        s?.stream?.getTracks().forEach((tr) => tr.stop());
      } catch {}
      try {
        if (s?.mediaRecorder && s.mediaRecorder.state !== "inactive") {
          s.mediaRecorder.stop();
        }
      } catch {}
      sessionRef.current = null;
      if (recordingRef.current) {
        try {
          recordingRef.current.stopAndUnloadAsync?.();
        } catch {}
        recordingRef.current = null;
      }
    };
  }, []);

  // Wait for a specific session's MediaRecorder to flush. Safe to call even
  // if it has already stopped — the resolver will short-circuit.
  const awaitSessionStop = useCallback(
    async (session: RecordingSession | null): Promise<void> => {
      if (!session) return;
      const mr = session.mediaRecorder;
      if (!mr || mr.state === "inactive") return;
      try {
        await Promise.race([
          session.stopPromise ?? Promise.resolve(),
          new Promise<void>((resolve) => setTimeout(resolve, 1500)),
        ]);
      } catch {}
    },
    [],
  );

  const startRecording = useCallback(async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    reset();
    audioUriRef.current = null;

    if (Platform.OS === "web") {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        // Pick a mimeType the browser actually supports. Without this,
        // `new MediaRecorder(stream)` with no options can fall back to a
        // codec the server's ffmpeg can't parse (or produce no chunks at
        // all in some Chromium-in-iframe situations).
        const candidateMimes = [
          "audio/webm;codecs=opus",
          "audio/webm",
          "audio/ogg;codecs=opus",
          "audio/mp4",
        ];
        let chosenMime: string | undefined;
        for (const m of candidateMimes) {
          if (
            typeof (MediaRecorder as any).isTypeSupported === "function" &&
            (MediaRecorder as any).isTypeSupported(m)
          ) {
            chosenMime = m;
            break;
          }
        }
        const mr = chosenMime
          ? new MediaRecorder(stream, { mimeType: chosenMime })
          : new MediaRecorder(stream);
        console.log(
          "[WaveRec] start mimeType=",
          chosenMime ?? "(default)",
          " actual=",
          mr.mimeType,
        );
        const sessionId = ++sessionCounterRef.current;
        const session: RecordingSession = {
          id: sessionId,
          mediaRecorder: mr,
          stream,
          chunks: [],
          blob: null,
          stopPromise: null,
          resolveStop: null,
        };
        session.stopPromise = new Promise<void>((resolve) => {
          session.resolveStop = resolve;
        });
        mr.ondataavailable = (e) => {
          if (e.data.size > 0) session.chunks.push(e.data);
        };
        mr.onstop = () => {
          // Use the recorder's actual mimeType so we don't relabel an mp4
          // blob as webm and confuse ffmpeg downstream.
          const blobType = mr.mimeType || chosenMime || "audio/webm";
          session.blob = new Blob(session.chunks, { type: blobType });
          console.log(
            "[WaveRec] onstop chunks=",
            session.chunks.length,
            " blobSize=",
            session.blob.size,
            " type=",
            blobType,
          );
          try {
            session.stream?.getTracks().forEach((t) => t.stop());
          } catch {}
          // Resolve only this session's promise — never touch another.
          session.resolveStop?.();
          session.resolveStop = null;
        };
        mr.onerror = (ev: any) => {
          console.warn("[WaveRec] MediaRecorder error", ev?.error ?? ev);
        };
        sessionRef.current = session;
        // Periodic timeslice forces ondataavailable to fire while recording.
        // Some Chromium-in-iframe setups never deliver chunks otherwise.
        mr.start(250);
        setWebStream(stream);
        setPhase("recording");
      } catch (err) {
        console.warn("[WaveRec] Microphone not available on web:", err);
        setPhase("idle");
      }
    } else {
      try {
        await Audio.requestPermissionsAsync();
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });
        // Speech preset (mono, 22 kHz, 48 kbps) — a smaller upload, same analysis.
        const meteringOpts = speechRecordingOptions(Audio.RecordingOptionsPresets.HIGH_QUALITY);
        const { recording } = await Audio.Recording.createAsync(meteringOpts);
        recordingRef.current = recording;
        setNativeRecording(recording);
        setPhase("recording");
      } catch (e) {
        console.warn("Recording error:", e);
        setPhase("idle");
      }
    }
  }, [reset]);

  const handlePause = useCallback(async () => {
    if (Platform.OS === "web") {
      try {
        sessionRef.current?.mediaRecorder?.pause();
      } catch {}
    } else {
      try {
        await recordingRef.current?.pauseAsync?.();
      } catch {}
    }
    setPhase("paused");
  }, []);

  const handleResume = useCallback(async () => {
    if (Platform.OS === "web") {
      try {
        sessionRef.current?.mediaRecorder?.resume();
      } catch {}
    } else {
      try {
        await recordingRef.current?.startAsync?.();
      } catch {}
    }
    setPhase("recording");
  }, []);

  const handleRestart = useCallback(async () => {
    // Capture the current session, fully drain it (await onstop), then
    // start a fresh one. This avoids stale callbacks from the old recorder
    // overwriting state owned by the new session.
    const oldSession = sessionRef.current;
    if (Platform.OS === "web") {
      try {
        if (
          oldSession?.mediaRecorder &&
          oldSession.mediaRecorder.state !== "inactive"
        ) {
          oldSession.mediaRecorder.stop();
        }
      } catch {}
      await awaitSessionStop(oldSession);
      try {
        oldSession?.stream?.getTracks().forEach((tr) => tr.stop());
      } catch {}
      sessionRef.current = null;
      setWebStream(null);
    } else {
      try {
        if (recordingRef.current) {
          await recordingRef.current.stopAndUnloadAsync?.();
        }
      } catch {}
      recordingRef.current = null;
      setNativeRecording(null);
    }
    audioUriRef.current = null;
    reset();
    await startRecording();
  }, [awaitSessionStop, reset, startRecording]);

  const handleStop = useCallback(async () => {
    const durationSec = elapsedSeconds;
    const waveform = bars.map((b) =>
      Math.max(0, Math.min(1, (b.height - WAVEFORM_BAR_MIN) / (WAVEFORM_BAR_MAX - WAVEFORM_BAR_MIN))),
    );
    setPhase("analyzing");

    let audioBase64: string | undefined;
    let mimeType: string | undefined;

    if (Platform.OS === "web") {
      const session = sessionRef.current;
      const mr = session?.mediaRecorder ?? null;
      // Ask the recorder to flush a final chunk before we stop it. This is
      // what makes browsers fire one last `ondataavailable` synchronously
      // before the `stop()` transition, so we don't lose the tail.
      try {
        if (mr && mr.state !== "inactive") {
          try {
            (mr as any).requestData?.();
          } catch {}
          mr.stop();
        }
      } catch (e) {
        console.warn("[WaveRec] mr.stop() threw:", e);
      }
      // Give the browser a tick to deliver the final dataavailable event.
      // We do NOT rely on `onstop` firing — some Chromium-in-iframe builds
      // never call it. Wait briefly, then build the blob from chunks
      // ourselves.
      await awaitSessionStop(session);
      await new Promise((r) => setTimeout(r, 80));
      setWebStream(null);

      try {
        // Stop the mic stream ourselves in case onstop never ran.
        try {
          session?.stream?.getTracks().forEach((t) => t.stop());
        } catch {}

        let blob = session?.blob ?? null;
        if (!blob || blob.size === 0) {
          // Fallback: assemble the blob directly from collected chunks.
          // This is the path that fires when `mr.onstop` didn't run.
          const chunks = session?.chunks ?? [];
          if (chunks.length > 0) {
            const blobType =
              mr?.mimeType ||
              (chunks[0] && (chunks[0] as Blob).type) ||
              "audio/webm";
            blob = new Blob(chunks, { type: blobType });
            console.log(
              "[WaveRec] handleStop fallback blob from chunks=",
              chunks.length,
              " size=",
              blob.size,
              " type=",
              blobType,
            );
          }
        }

        if (blob && blob.size > 0) {
          mimeType = blob.type || "audio/webm";
          audioBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const result = reader.result as string;
              resolve(result.split(",")[1] ?? "");
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          console.log(
            "[WaveRec] handleStop blobSize=",
            blob.size,
            " base64Len=",
            audioBase64?.length ?? 0,
          );
        } else {
          console.warn(
            "[WaveRec] handleStop: empty blob (size=",
            blob?.size ?? "null",
            ", chunks=",
            session?.chunks.length ?? 0,
            "). Mic likely produced no audio in this preview.",
          );
        }
      } catch (e) {
        console.warn("[WaveRec] could not read blob", e);
      }
      // Only clear the active session pointer.
      if (sessionRef.current?.id === session?.id) {
        sessionRef.current = null;
      }
    } else {
      try {
        if (recordingRef.current) {
          await recordingRef.current.stopAndUnloadAsync();
          audioUriRef.current = recordingRef.current.getURI?.() ?? null;
          recordingRef.current = null;
        }
        await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      } catch (e) {
        console.warn("Stop recording error:", e);
      }
      setNativeRecording(null);
      try {
        const uri = audioUriRef.current;
        if (uri) {
          const FileSystem = require("expo-file-system/legacy");
          audioBase64 = await FileSystem.readAsStringAsync(uri, {
            encoding: "base64",
          });
          const ext = (uri.split(".").pop() || "m4a").toLowerCase();
          mimeType = "audio/" + ext;
        }
      } catch (e) {
        console.warn("VoiceRecorder: could not read uri", e);
      }
    }

    onRecordingComplete(Math.max(1, durationSec), audioBase64, mimeType, waveform);
    // Reset to idle so a follow-up retry from the parent shows the start pill.
    setPhase("idle");
    reset();
  }, [awaitSessionStop, bars, elapsedSeconds, onRecordingComplete, reset]);

  if (phase === "idle" || phase === "done" || phase === "analyzing") {
    const label = startLabel ?? (pickLang(lang, { ru: "Начать запись", en: "Start recording", kk: "Жазуды бастау" }));
    const disabled = phase === "analyzing";
    return (
      <View style={styles.container}>
        <Pressable
          onPress={disabled ? undefined : startRecording}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled }}
          testID="voice-recorder-start"
          style={({ pressed }) => [
            styles.startPillWrap,
            {
              backgroundColor: theme.accent,
              borderColor: theme.ctaStroke,
              opacity: disabled ? 0.5 : pressed ? 0.9 : 1,
            },
          ]}
        >
          <RecDot size={rs(15)} />
          <Text style={[styles.startPillText, { color: theme.accentText }]}>{label}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WaveformRecorder
        isRecording={isRecording}
        isPaused={isPaused}
        elapsedSeconds={elapsedSeconds}
        bars={bars}
        onStop={handleStop}
        onPause={handlePause}
        onResume={handleResume}
        onRestart={handleRestart}
        lang={lang}
        stopOnly={stopOnly}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    paddingVertical: 8,
  },
  // Figma voice-recorder-start (141:2086): 220x51 gold pill, 4pt CTA stroke.
  startPillWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 28,
    height: 51,
    borderRadius: 32,
    borderWidth: 4,
    minWidth: 220,
    justifyContent: "center",
  },
  startPillText: {
    fontFamily: "Geologica_700Bold",
    fontSize: 16,
  },
});
