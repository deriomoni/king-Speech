// Generates the background beat for the warm-up syllable drills
// («Убираем кашу во рту», ГБДА/ТПКА, ПРА–ТРА–КРА).
// 90 BPM, 4 bars, seamless loop: kick on 1 & 3, snare on 2 & 4, 8th-note hats,
// a soft bass line. Syllables in the app advance one per beat (BEAT_MS = 666.67).
// Run: node scripts/gen-syllable-beat.mjs
import { writeFileSync, mkdirSync } from "fs";

const SR = 22050;
const BPM = 90;
const BEAT = (60 / BPM) * SR; // samples per beat
const BARS = 4;
const N = Math.round(BEAT * 4 * BARS);
const out = new Float32Array(N);

let seed = 7;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 0xffffffff) * 2 - 1;

function add(start, len, fn) {
  for (let i = 0; i < len; i++) {
    const idx = (Math.round(start) + i) % N; // wrap tails into the loop start
    out[idx] += fn(i / SR);
  }
}

function kick(t0) {
  let phase = 0;
  add(t0, SR * 0.35, (t) => {
    const f = 45 + 110 * Math.exp(-t * 28);
    phase += (2 * Math.PI * f) / SR;
    return Math.sin(phase) * Math.exp(-t * 9) * 0.9;
  });
}

function snare(t0) {
  let lp = 0;
  add(t0, SR * 0.22, (t) => {
    const n = rand();
    lp += 0.35 * (n - lp);
    const body = Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 30) * 0.35;
    return ((n - lp) * 0.45 * Math.exp(-t * 18) + body) * 0.8;
  });
}

function hat(t0, amp) {
  let lp = 0;
  add(t0, SR * 0.05, (t) => {
    const n = rand();
    lp += 0.6 * (n - lp);
    return (n - lp) * Math.exp(-t * 90) * amp;
  });
}

function bass(t0, freq, beats) {
  const len = BEAT * beats * 0.92;
  add(t0, len, (t) => {
    const env = Math.min(1, t * 60) * Math.exp(-t * 1.6);
    return (Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(4 * Math.PI * freq * t)) * env * 0.28;
  });
}

const roots = [55, 55, 65.41, 49]; // A1 A1 C2 G1
for (let bar = 0; bar < BARS; bar++) {
  const b0 = bar * 4 * BEAT;
  kick(b0);
  kick(b0 + 2 * BEAT);
  if (bar % 2 === 1) kick(b0 + 2.5 * BEAT);
  snare(b0 + BEAT);
  snare(b0 + 3 * BEAT);
  for (let e = 0; e < 8; e++) hat(b0 + e * BEAT * 0.5, e % 2 ? 0.18 : 0.3);
  bass(b0, roots[bar], 2);
  bass(b0 + 2 * BEAT, roots[bar], 2);
}

// normalise
let peak = 0;
for (const v of out) peak = Math.max(peak, Math.abs(v));
const gain = 0.85 / peak;

const buf = Buffer.alloc(44 + N * 2);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + N * 2, 4);
buf.write("WAVE", 8);
buf.write("fmt ", 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 2, 28);
buf.writeUInt16LE(2, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round(out[i] * gain * 32767), 44 + i * 2);

mkdirSync("assets/sounds/music", { recursive: true });
writeFileSync("assets/sounds/music/syllable-beat.wav", buf);
console.log(`syllable-beat.wav: ${(N / SR).toFixed(2)}s, ${(buf.length / 1024).toFixed(0)} KB`);
