/**
 * A small deterministic synthesizer for the game's sounds and music: no
 * samples, no dependencies, the same bytes on every run (seeded noise, no
 * Math.random). Everything is mono 44.1 kHz float, written as 16-bit WAV.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const RATE = 44100;
const TAU = Math.PI * 2;

/** A buffer `seconds` long. */
export const buffer = (seconds) => new Float32Array(Math.ceil(seconds * RATE));

/** Seeded white noise in [-1, 1). */
export const rng = (seed) => {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 2 ** 32) * 2 - 1;
  };
};

/** Note name ('A4', 'F#3', 'Bb2') to Hz. */
export const hz = (note) => {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(note);
  if (!m) throw new Error(`bad note ${note}`);
  const semis = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * 2 ** ((semis + (Number(m[3]) - 4) * 12) / 12);
};

/**
 * Adds a sum of decaying sine partials at `t` seconds: partials are
 * [ratio, amplitude, decaySeconds, detuneHz?]. `attack` softens the start.
 */
export const partials = (buf, t, freq, parts, { gain = 1, attack = 0.004, length } = {}) => {
  const start = Math.floor(t * RATE);
  const longest = length ?? Math.max(...parts.map((p) => p[2])) * 5;
  const n = Math.min(buf.length - start, Math.ceil(longest * RATE));
  for (const [ratio, amp, decay, detune = 0] of parts) {
    const w = (TAU * (freq * ratio + detune)) / RATE;
    const k = Math.exp(-1 / (decay * RATE));
    let env = 1;
    for (let i = 0; i < n; i++) {
      const a = i < attack * RATE ? i / (attack * RATE) : 1;
      buf[start + i] += Math.sin(w * i) * amp * env * a * gain;
      env *= k;
      if (env < 1e-4) break;
    }
  }
};

/** A church bell: hum, prime, minor-third tierce, quint, nominal and upper partials, with beating. */
export const BELL = [
  [0.5, 0.55, 3.2, 0.25],
  [1, 0.5, 2.2, -0.3],
  [1.19, 0.35, 1.6, 0.2],
  [1.5, 0.22, 1.2],
  [2, 0.4, 1.0, 0.4],
  [2.51, 0.18, 0.6],
  [2.66, 0.12, 0.5],
  [3.01, 0.12, 0.4],
  [4.17, 0.08, 0.25],
  [5.43, 0.05, 0.15],
];
/** A soft piano-like tone: a few harmonics that fade faster as they rise. */
export const PIANO = [
  [1, 0.6, 1.4],
  [2, 0.25, 0.7, 0.3],
  [3, 0.1, 0.35],
  [4, 0.05, 0.2],
];
/** A small glassy chime. */
export const CHIME = [
  [1, 0.6, 0.9],
  [2.76, 0.2, 0.35],
  [5.4, 0.08, 0.15],
];

/** A sustained voice (strings, pipe, pad): `harmonics` [n, amp], slow attack and release, vibrato. */
export const voice = (buf, t, dur, freq, { harmonics = [[1, 1]], gain = 0.2, attack = 0.3, release = 0.6, vibrato = 0, vrate = 5 } = {}) => {
  const start = Math.floor(t * RATE);
  const n = Math.min(buf.length - start, Math.ceil((dur + release) * RATE));
  const phase = harmonics.map(() => 0);
  for (let i = 0; i < n; i++) {
    const s = i / RATE;
    const env = Math.min(1, s / attack) * (s > dur ? Math.max(0, 1 - (s - dur) / release) : 1);
    const f = freq * (1 + vibrato * Math.sin(TAU * vrate * s) * Math.min(1, s / 0.6));
    let v = 0;
    harmonics.forEach(([h, a], j) => {
      phase[j] += (TAU * f * h) / RATE;
      v += Math.sin(phase[j]) * a;
    });
    buf[start + i] += v * env * gain;
  }
};

/** A one-pole low-pass (or high-pass) filter in place; cutoff in Hz, may be a function of time. */
export const lowpass = (buf, cutoff) => {
  let y = 0;
  for (let i = 0; i < buf.length; i++) {
    const c = typeof cutoff === 'function' ? cutoff(i / RATE) : cutoff;
    const a = 1 - Math.exp((-TAU * c) / RATE);
    y += a * (buf[i] - y);
    buf[i] = y;
  }
  return buf;
};
export const highpass = (buf, cutoff) => {
  const low = lowpass(Float32Array.from(buf), cutoff);
  for (let i = 0; i < buf.length; i++) buf[i] -= low[i];
  return buf;
};

/** A two-pole band-pass (RBJ biquad) in place. */
export const bandpass = (buf, centre, q = 1) => {
  const w = (TAU * centre) / RATE;
  const alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha;
  const [b0, b2, a1, a2] = [alpha / a0, -alpha / a0, (-2 * Math.cos(w)) / a0, (1 - alpha) / a0];
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const x = buf[i];
    const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    buf[i] = y;
  }
  return buf;
};

/** Seeded noise, white or brown (integrated, for rumble and water). */
export const noise = (seconds, seed, kind = 'white') => {
  const b = buffer(seconds);
  const r = rng(seed);
  let last = 0;
  for (let i = 0; i < b.length; i++) {
    if (kind === 'brown') {
      last = (last + r() * 0.02) * 0.998;
      b[i] = last * 6;
    } else b[i] = r();
  }
  return b;
};

/** Multiplies by an envelope function of time in seconds. */
export const shape = (buf, env) => {
  for (let i = 0; i < buf.length; i++) buf[i] *= env(i / RATE);
  return buf;
};

/** Adds `src` into `dst` at `t` seconds, times `gain`. */
export const mix = (dst, src, t = 0, gain = 1) => {
  const start = Math.floor(t * RATE);
  for (let i = 0; i < src.length && start + i < dst.length; i++) dst[start + i] += src[i] * gain;
  return dst;
};

/** A small room/hall reverb (Schroeder: four combs, two all-passes); `wet` 0..1. */
export const reverb = (buf, { size = 1, wet = 0.25, damp = 0.4 } = {}) => {
  const combs = [1557, 1617, 1491, 1422].map((d) => ({ d: Math.round(d * size), b: null, i: 0, f: 0 }));
  const out = new Float32Array(buf.length);
  for (const c of combs) {
    c.b = new Float32Array(c.d);
    for (let i = 0; i < buf.length; i++) {
      const y = c.b[c.i];
      c.f = y * (1 - damp) + c.f * damp;
      c.b[c.i] = buf[i] + c.f * 0.84;
      c.i = (c.i + 1) % c.d;
      out[i] += y / 4;
    }
  }
  for (const d of [225, 556].map((x) => Math.round(x * size))) {
    const b = new Float32Array(d);
    let j = 0;
    for (let i = 0; i < out.length; i++) {
      const y = b[j];
      const x = out[i] + y * 0.5;
      b[j] = x;
      out[i] = y - x * 0.5;
      j = (j + 1) % d;
    }
  }
  for (let i = 0; i < buf.length; i++) buf[i] = buf[i] * (1 - wet) + out[i] * wet * 1.6;
  return buf;
};

/** Fades the last `seconds` of a loop into its start, so it repeats without a seam. Returns the shorter loop. */
export const seamless = (buf, seconds) => {
  const n = Math.floor(seconds * RATE);
  const out = buf.slice(0, buf.length - n);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    out[i] = buf[i] * k + buf[buf.length - n + i] * (1 - k);
  }
  return out;
};

/** Scales to a peak of `peak` and fades the first and last few milliseconds. */
export const normalize = (buf, peak = 0.89, fade = 0.005) => {
  let m = 0;
  for (const v of buf) m = Math.max(m, Math.abs(v));
  const g = m > 0 ? peak / m : 1;
  const f = Math.floor(fade * RATE);
  for (let i = 0; i < buf.length; i++) {
    let e = 1;
    if (i < f) e = i / f;
    if (i > buf.length - f) e = (buf.length - i) / f;
    buf[i] *= g * e;
  }
  return buf;
};

/** Writes a 16-bit mono WAV. */
export const wav = (file, buf) => {
  mkdirSync(dirname(file), { recursive: true });
  const data = Buffer.alloc(buf.length * 2);
  for (let i = 0; i < buf.length; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i])) * 32767), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  writeFileSync(file, Buffer.concat([h, data]));
  console.log(`${file}: ${(buf.length / RATE).toFixed(1)} s`);
};
