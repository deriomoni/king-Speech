import OpenAI, { toFile } from "openai";
import { Buffer } from "node:buffer";
import { spawn } from "child_process";
import { writeFile, unlink, readFile } from "fs/promises";
import { randomUUID } from "crypto";
import { tmpdir } from "os";
import { join } from "path";

let _openai: OpenAI | null = null;
export function getOpenAI(): OpenAI {
  if (!_openai) {
    // Prefer a direct OpenAI key (OPENAI_API_KEY → default api.openai.com).
    // Falls back to the legacy Replit AI Integrations proxy if only those vars
    // are set, so existing Replit deploys keep working.
    const useDirectOpenAI = !!process.env.OPENAI_API_KEY;
    _openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY ?? process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
      baseURL: useDirectOpenAI ? undefined : process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
    });
  }
  return _openai;
}
export const openai = new Proxy({} as OpenAI, {
  get(_target, prop) {
    return (getOpenAI() as any)[prop];
  },
});

export type AudioFormat = "wav" | "mp3" | "webm" | "mp4" | "ogg" | "unknown";

/**
 * Detect audio format from buffer magic bytes.
 * Supports: WAV, MP3, WebM (Chrome/Firefox), MP4/M4A/MOV (Safari/iOS), OGG
 */
export function detectAudioFormat(buffer: Buffer): AudioFormat {
  if (buffer.length < 12) return "unknown";

  // WAV: RIFF....WAVE
  if (buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46) {
    return "wav";
  }
  // WebM: EBML header
  if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) {
    return "webm";
  }
  // MP3: ID3 tag or frame sync
  if (
    (buffer[0] === 0xff && (buffer[1] === 0xfb || buffer[1] === 0xfa || buffer[1] === 0xf3)) ||
    (buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33)
  ) {
    return "mp3";
  }
  // MP4/M4A/MOV: ....ftyp (Safari/iOS records in these containers)
  if (buffer[4] === 0x66 && buffer[5] === 0x74 && buffer[6] === 0x79 && buffer[7] === 0x70) {
    return "mp4";
  }
  // OGG: OggS
  if (buffer[0] === 0x4f && buffer[1] === 0x67 && buffer[2] === 0x67 && buffer[3] === 0x53) {
    return "ogg";
  }
  return "unknown";
}

/**
 * Convert any audio/video format to WAV using ffmpeg.
 * Uses temp files instead of pipes because video containers (MP4/MOV)
 * require seeking to find the audio track.
 */
export async function convertToWav(audioBuffer: Buffer): Promise<Buffer> {
  const inputPath = join(tmpdir(), `input-${randomUUID()}`);
  const outputPath = join(tmpdir(), `output-${randomUUID()}.wav`);

  try {
    // Write input to temp file (required for video containers that need seeking)
    await writeFile(inputPath, audioBuffer);

    // Run ffmpeg with file paths
    await new Promise<void>((resolve, reject) => {
      const ffmpeg = spawn("ffmpeg", [
        "-i", inputPath,
        "-vn",              // Extract audio only (ignore video track)
        "-f", "wav",
        "-ar", "16000",     // 16kHz sample rate (good for speech)
        "-ac", "1",         // Mono
        "-acodec", "pcm_s16le",
        "-y",               // Overwrite output
        outputPath,
      ]);

      ffmpeg.stderr.on("data", () => {}); // Suppress logs
      ffmpeg.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg exited with code ${code}`));
      });
      ffmpeg.on("error", reject);
    });

    // Read converted audio
    return await readFile(outputPath);
  } finally {
    // Clean up temp files
    await unlink(inputPath).catch(() => {});
    await unlink(outputPath).catch(() => {});
  }
}

/**
 * Auto-detect and convert audio to OpenAI-compatible format.
 * - WAV/MP3: Pass through (already compatible)
 * - WebM/MP4/OGG: Convert to WAV via ffmpeg
 */
export async function ensureCompatibleFormat(
  audioBuffer: Buffer
): Promise<{ buffer: Buffer; format: "wav" | "mp3" }> {
  const detected = detectAudioFormat(audioBuffer);
  if (detected === "wav") return { buffer: audioBuffer, format: "wav" };
  if (detected === "mp3") return { buffer: audioBuffer, format: "mp3" };
  // Convert WebM, MP4, OGG, or unknown to WAV
  const wavBuffer = await convertToWav(audioBuffer);
  return { buffer: wavBuffer, format: "wav" };
}

/**
 * Real audio loudness measured by ffmpeg's `volumedetect` filter.
 *
 * `meanVolumeDb` and `maxVolumeDb` are in dBFS (0 dBFS = full-scale digital
 * peak). For valid silence both are -Infinity and the linear `rms` / `peak`
 * are 0.
 *
 * `ok` is `false` when ffmpeg failed to decode or produced no parseable
 * `volumedetect` output. Callers should treat `ok=false` as "no loudness
 * signal" (omit it from the response) rather than "silence", so downstream
 * scorers fall back to their heuristics instead of awarding 0.
 *
 * `rms` and `peak` are the same numbers re-expressed on a 0..1 linear scale
 * (10^(dB/20)) so callers can score loudness without doing log math.
 */
export interface AudioLoudness {
  ok: boolean;
  rms: number;
  peak: number;
  meanVolumeDb: number;
  maxVolumeDb: number;
  /**
   * Speech-gated loudness (EBU R128 integrated, LUFS): pauses and silence are
   * gated out, so it reflects how loud the VOICE was, unlike `meanVolumeDb`
   * which pauses drag down. Missing when ffmpeg gave no value.
   */
  speechLufs?: number;
  /** Momentary loudness (LUFS) every 0.1 s, for "where did the voice drop". */
  momentary?: number[];
  /** Pauses of 1.2 s+ inside the take: start time and length, seconds. */
  pauses?: { start: number; dur: number }[];
}

/**
 * Run ffmpeg's `volumedetect` filter and parse mean / peak volume out of
 * stderr. Works on any container ffmpeg can decode (WAV, MP3, WebM, MP4…),
 * so it can be called on the raw upload before format conversion.
 *
 * Same input → same numbers (deterministic), so the resulting volume score
 * is stable across retries of the same recording.
 *
 * On any failure (ffmpeg crash, non-zero exit, no parseable output, empty
 * buffer) returns `{ ok: false, ... }` so the caller can distinguish
 * "analysis failed" from "audio really was silent".
 */
export async function computeLoudness(
  audioBuffer: Buffer,
  /**
   * Measure the audio the way it used to be measured after conversion — mono,
   * 16 kHz, 16-bit — straight from the original upload. Lets the server skip
   * writing an intermediate WAV while keeping the loudness numbers (and so the
   * volume scores) the same as before.
   */
  opts: { asSpeechWav?: boolean } = {},
): Promise<AudioLoudness> {
  const failed: AudioLoudness = {
    ok: false,
    rms: 0,
    peak: 0,
    meanVolumeDb: -Infinity,
    maxVolumeDb: -Infinity,
  };
  if (!audioBuffer || audioBuffer.length < 200) return failed;

  const inputPath = join(tmpdir(), `loudness-${randomUUID()}`);
  try {
    await writeFile(inputPath, audioBuffer);

    const result = await new Promise<{ code: number | null; stderr: string }>((resolve, reject) => {
      const ffmpeg = spawn("ffmpeg", [
        "-i", inputPath,
        "-vn", "-sn", "-dn",        // ignore video / subtitle / data tracks
        "-af", opts.asSpeechWav
          ? "aformat=sample_fmts=s16:channel_layouts=mono:sample_rates=16000,volumedetect,silencedetect=n=-42dB:d=1.2,ebur128"
          : "volumedetect,silencedetect=n=-42dB:d=1.2,ebur128",
        "-f", "null",
        "-",
      ]);
      let buf = "";
      ffmpeg.stderr.on("data", (d) => { buf += d.toString(); });
      ffmpeg.on("close", (code) => resolve({ code, stderr: buf }));
      ffmpeg.on("error", reject);
    });

    // Non-zero exit → decode/filter failed. Don't masquerade as silence.
    if (result.code !== 0) return failed;

    const meanMatch = result.stderr.match(/mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/);
    const maxMatch = result.stderr.match(/max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/);
    // No parseable output at all → also a failure (volumedetect not run).
    // `volumedetect` always emits both lines on success; for true silence
    // ffmpeg prints `mean_volume: -inf dB`, which doesn't match our regex,
    // so we additionally accept the explicit `-inf` form here.
    const hasInf = /mean_volume:\s*-inf\s*dB/i.test(result.stderr);
    if (!meanMatch && !maxMatch && !hasInf) return failed;

    const meanVolumeDb = meanMatch ? parseFloat(meanMatch[1]) : -Infinity;
    const maxVolumeDb = maxMatch ? parseFloat(maxMatch[1]) : -Infinity;
    const dbToLinear = (db: number) => Number.isFinite(db) ? Math.pow(10, db / 20) : 0;

    // EBU R128 summary ("Integrated loudness: I: -23.0 LUFS") and the
    // per-frame momentary values ("t: 0.4 ... M: -21.8 ...").
    const iMatch = result.stderr.match(/Integrated loudness:\s*\n\s*I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/);
    const speechLufs = iMatch ? parseFloat(iMatch[1]) : undefined;
    const momentary: number[] = [];
    for (const m of result.stderr.matchAll(/\bt:\s*[\d.]+\s+TARGET:[^M]*M:\s*(-?\d+(?:\.\d+)?)/g)) momentary.push(parseFloat(m[1]));
    const pauses: { start: number; dur: number }[] = [];
    for (const m of result.stderr.matchAll(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/g)) {
      const end = parseFloat(m[1]);
      const dur = parseFloat(m[2]);
      pauses.push({ start: Math.max(0, end - dur), dur });
    }

    return {
      ok: true,
      rms: dbToLinear(meanVolumeDb),
      peak: dbToLinear(maxVolumeDb),
      meanVolumeDb,
      maxVolumeDb,
      speechLufs: speechLufs != null && Number.isFinite(speechLufs) && speechLufs > -69 ? speechLufs : undefined,
      momentary,
      pauses,
    };
  } catch {
    return failed;
  } finally {
    await unlink(inputPath).catch(() => {});
  }
}

/**
 * Voice Chat: User speaks, LLM responds with audio (audio-in, audio-out).
 * Uses gpt-audio model via Replit AI Integrations.
 * Note: Browser records WebM/opus - convert to WAV using ffmpeg before calling this.
 */
export async function voiceChat(
  audioBuffer: Buffer,
  voice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer" = "alloy",
  inputFormat: "wav" | "mp3" = "wav",
  outputFormat: "wav" | "mp3" = "mp3"
): Promise<{ transcript: string; audioResponse: Buffer }> {
  const audioBase64 = audioBuffer.toString("base64");
  const response = await openai.chat.completions.create({
    model: "gpt-audio",
    modalities: ["text", "audio"],
    audio: { voice, format: outputFormat },
    messages: [{
      role: "user",
      content: [
        { type: "input_audio", input_audio: { data: audioBase64, format: inputFormat } },
      ],
    }],
  });
  const message = response.choices[0]?.message as any;
  const transcript = message?.audio?.transcript || message?.content || "";
  const audioData = message?.audio?.data ?? "";
  return {
    transcript,
    audioResponse: Buffer.from(audioData, "base64"),
  };
}

/**
 * Streaming Voice Chat: For real-time audio responses.
 * Note: Streaming only supports pcm16 output format.
 *
 * @example
 * // Converting browser WebM to WAV before calling:
 * const webmBuffer = Buffer.from(req.body.audio, "base64");
 * const wavBuffer = await convertWebmToWav(webmBuffer);
 * for await (const chunk of voiceChatStream(wavBuffer)) { ... }
 */
export async function voiceChatStream(
  audioBuffer: Buffer,
  voice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer" = "alloy",
  inputFormat: "wav" | "mp3" = "wav"
): Promise<AsyncIterable<{ type: "transcript" | "audio"; data: string }>> {
  const audioBase64 = audioBuffer.toString("base64");
  const stream = await openai.chat.completions.create({
    model: "gpt-audio",
    modalities: ["text", "audio"],
    audio: { voice, format: "pcm16" },
    messages: [{
      role: "user",
      content: [
        { type: "input_audio", input_audio: { data: audioBase64, format: inputFormat } },
      ],
    }],
    stream: true,
  });

  return (async function* () {
    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta as any;
      if (!delta) continue;
      if (delta?.audio?.transcript) {
        yield { type: "transcript", data: delta.audio.transcript };
      }
      if (delta?.audio?.data) {
        yield { type: "audio", data: delta.audio.data };
      }
    }
  })();
}

/**
 * Text-to-Speech: Converts text to speech verbatim.
 * Uses gpt-audio model via Replit AI Integrations.
 */
export async function textToSpeech(
  text: string,
  voice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer" = "alloy",
  format: "wav" | "mp3" | "flac" | "opus" | "pcm16" = "wav"
): Promise<Buffer> {
  const response = await openai.chat.completions.create({
    model: "gpt-audio",
    modalities: ["text", "audio"],
    audio: { voice, format },
    messages: [
      { role: "system", content: "You are an assistant that performs text-to-speech." },
      { role: "user", content: `Repeat the following text verbatim: ${text}` },
    ],
  });
  const audioData = (response.choices[0]?.message as any)?.audio?.data ?? "";
  return Buffer.from(audioData, "base64");
}

/**
 * Streaming Text-to-Speech: Converts text to speech with real-time streaming.
 * Uses gpt-audio model via Replit AI Integrations.
 * Note: Streaming only supports pcm16 output format.
 */
export async function textToSpeechStream(
  text: string,
  voice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer" = "alloy"
): Promise<AsyncIterable<string>> {
  const stream = await openai.chat.completions.create({
    model: "gpt-audio",
    modalities: ["text", "audio"],
    audio: { voice, format: "pcm16" },
    messages: [
      { role: "system", content: "You are an assistant that performs text-to-speech." },
      { role: "user", content: `Repeat the following text verbatim: ${text}` },
    ],
    stream: true,
  });

  return (async function* () {
    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta as any;
      if (!delta) continue;
      if (delta?.audio?.data) {
        yield delta.audio.data;
      }
    }
  })();
}

/** Containers the transcription API accepts as-is (no ffmpeg needed). */
export type SttFormat = "wav" | "mp3" | "webm" | "m4a" | "ogg";

// Speech-to-text model. Overridable per deploy (STT_MODEL) so a faster model
// can be trialled without a code change; the default stays the accurate one.
export const STT_MODEL = process.env.STT_MODEL || "gpt-4o-transcribe";

/**
 * Speech-to-Text: Transcribes audio using the dedicated transcription model.
 */
export async function speechToText(
  audioBuffer: Buffer,
  format: SttFormat = "wav",
  /**
   * Optional ISO-639-1 hint ("ru" | "en" | "kk"). Omitted → auto-detect (old
   * behaviour). Passing it notably improves accuracy, especially for Kazakh.
   */
  language?: string,
): Promise<string> {
  const file = await toFile(audioBuffer, `audio.${format}`);
  const response = await openai.audio.transcriptions.create({
    file,
    model: STT_MODEL,
    ...(language ? { language } : {}),
  });
  return response.text;
}

/**
 * Transcribe the upload as it arrived — the phone's m4a, the browser's webm —
 * instead of converting it to WAV first: the API accepts these containers, so
 * the ffmpeg round-trip (temp files + a process spawn) is skipped. Unknown
 * formats, or an upload the API refuses, fall back to the old WAV path, so
 * the result is never worse than before.
 */
export async function speechToTextFast(raw: Buffer, language?: string): Promise<string> {
  const detected = detectAudioFormat(raw);
  const direct: SttFormat | null =
    detected === "mp4" ? "m4a" : detected === "unknown" ? null : detected;
  if (direct) {
    try {
      return await speechToText(raw, direct, language);
    } catch (err: any) {
      // A rejected file (4xx) → retry converted. Anything else (network,
      // 5xx, auth) would fail the same way again, so let it surface.
      const status = err?.status ?? err?.response?.status;
      if (!(typeof status === "number" && status >= 400 && status < 500)) throw err;
      console.warn(`[stt] direct ${direct} rejected (${status}) — retrying as WAV`);
    }
  }
  const { buffer, format } = await ensureCompatibleFormat(raw);
  return speechToText(buffer, format, language);
}

/**
 * Streaming Speech-to-Text: Transcribes audio with real-time streaming.
 * Uses gpt-4o-mini-transcribe for accurate transcription.
 */
export async function speechToTextStream(
  audioBuffer: Buffer,
  format: "wav" | "mp3" | "webm" = "wav",
  language?: string,
): Promise<AsyncIterable<string>> {
  const file = await toFile(audioBuffer, `audio.${format}`);
  const stream = await openai.audio.transcriptions.create({
    file,
    model: "gpt-4o-transcribe",
    stream: true,
    ...(language ? { language } : {}),
  });

  return (async function* () {
    for await (const event of stream) {
      if (event.type === "transcript.text.delta") {
        yield event.delta;
      }
    }
  })();
}
