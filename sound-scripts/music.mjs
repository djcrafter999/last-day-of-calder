/**
 * The seven music cues, composed in code from one theme (docs/art-and-audio.md,
 * Audio): a lullaby in 3/4 in D. Dawn is the theme on a lone piano, morning
 * the same with plucked strings and a pipe, afternoon warmer and slower,
 * dusk the theme in D minor over a ticking pulse, the flood low drones at
 * the Tide Bell's pitch, the ending the dawn theme in full, and the mere a
 * quiet piano over water.
 *
 *   node sound-scripts/music.mjs   -> data/audio-out/music_*.wav
 */
import { PIANO, BELL, RATE, buffer, hz, lowpass, mix, noise, normalize, partials, reverb, seamless, shape, voice, wav, bandpass } from './lib/synth.mjs';

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const D4 = hz('D4');

/** Hz of a scale degree (1-7, may run past 7 or below 1) in a mode, from a tonic. */
const deg = (d, mode, tonic = D4) => {
  const i = d - 1;
  const oct = Math.floor(i / 7);
  return tonic * 2 ** ((mode[((i % 7) + 7) % 7] + oct * 12) / 12);
};

// The theme: [degree, beats] per bar, and the chord root of each bar.
const A = {
  melody: [
    [[5, 2], [3, 1]], [[4, 1], [3, 1], [2, 1]], [[1, 2], [2, 1]], [[3, 3]],
    [[5, 2], [6, 1]], [[5, 1], [3, 1], [1, 1]], [[2, 2], [3, 1]], [[1, 3]],
  ],
  chords: [1, 4, 1, 5, 1, 6, 5, 1],
};
const B = {
  melody: [
    [[6, 2], [5, 1]], [[4, 2], [3, 1]], [[4, 1], [5, 1], [6, 1]], [[5, 3]],
    [[3, 2], [4, 1]], [[5, 1], [4, 1], [3, 1]], [[2, 2], [0, 1]], [[1, 3]],
  ],
  chords: [4, 1, 4, 5, 6, 4, 5, 1],
};

/** Calls `note(t, degree, beats)` for each melody note and `bar(t, root)` for each bar of the sections. */
const play = (sections, bpm, { note, bar }) => {
  const beat = 60 / bpm;
  let t = 0;
  for (const s of sections)
    s.melody.forEach((notes, i) => {
      bar?.(t, s.chords[i], beat);
      for (const [d, beats] of notes) {
        note?.(t, d, beats * beat);
        t += beats * beat;
      }
    });
  return t;
};
const triad = (root) => [root, root + 2, root + 4];

/** Renders a cue `length` seconds long (plus a tail for the seamless loop) and writes it. */
const cue = (id, seconds, render, { loop = true, wet = 0.3, size = 1.4 } = {}) => {
  const b = buffer(seconds + (loop ? 2 : 4));
  render(b);
  reverb(b, { wet, size });
  wav(`data/audio-out/${id}.wav`, normalize(loop ? seamless(b, 2) : b, 0.8, 0.5));
};

const piano = (b, t, f, gain = 0.3) => partials(b, t, f, PIANO, { gain, attack: 0.006 });
const pluck = (b, t, f, gain = 0.2) => partials(b, t, f, [[1, 0.6, 0.25], [2, 0.3, 0.12], [3, 0.12, 0.06]], { gain });
const pipe = (b, t, dur, f, gain = 0.12) => voice(b, t, dur * 0.9, f, { harmonics: [[1, 1], [2, 0.18], [3, 0.08]], gain, attack: 0.06, release: 0.2, vibrato: 0.006 });
const strings = (b, t, dur, f, gain = 0.06) => voice(b, t, dur, f, { harmonics: [[1, 1], [2, 0.5], [3, 0.3], [4, 0.15], [5, 0.1]], gain, attack: 0.5, release: 0.8, vibrato: 0.004 });

// Dawn, 06:00-09:00: a lone piano, hopeful. The theme twice.
cue('music_dawn', play([A, B, A], 72, {}) , (b) =>
  play([A, B, A], 72, {
    note: (t, d, dur) => piano(b, t, deg(d, MAJOR) * 2, 0.32),
    bar: (t, r, beat) => {
      const [x, y, z] = triad(r);
      piano(b, t, deg(x, MAJOR) / 2, 0.22);
      piano(b, t + beat, deg(y, MAJOR), 0.13);
      piano(b, t + 2 * beat, deg(z, MAJOR), 0.13);
    },
  }),
);

// Morning, 09:00-13:00: plucked strings and a pipe, a little quicker.
cue('music_morning', play([A, B, A, B], 96, {}), (b) =>
  play([A, B, A, B], 96, {
    note: (t, d, dur) => pipe(b, t, dur, deg(d, MAJOR) * 2),
    bar: (t, r, beat) => {
      const [x, y, z] = triad(r);
      pluck(b, t, deg(x, MAJOR) / 2, 0.3);
      for (const k of [1, 2]) for (const n of [y, z]) pluck(b, t + k * beat, deg(n, MAJOR), 0.12);
    },
  }),
);

// Afternoon, 13:00-17:00: warmer, slower, in G (the theme a fourth higher), strings under a piano.
const G4 = hz('G4');
cue('music_afternoon', play([A, B], 60, {}), (b) =>
  play([A, B], 60, {
    note: (t, d) => piano(b, t, deg(d, MAJOR, G4), 0.3),
    bar: (t, r, beat) => {
      for (const n of triad(r)) strings(b, t, 3 * beat, deg(n, MAJOR, G4) / 2, 0.05);
      piano(b, t, deg(r, MAJOR, G4) / 4, 0.2);
    },
  }),
);

// Dusk, 17:00-flood: the morning theme in a minor key over a ticking pulse.
cue('music_dusk', play([A, B], 72, {}), (b) =>
  play([A, B], 72, {
    note: (t, d) => piano(b, t, deg(d, MINOR) * 2, 0.28),
    bar: (t, r, beat) => {
      for (const n of triad(r)) strings(b, t, 3 * beat, deg(n, MINOR) / 2, 0.045);
      for (let k = 0; k < 6; k++) // the clockwork tick, on every half beat
        mix(b, shape(bandpass(noise(0.03, 900 + Math.round(t * 10) + k), 3500, 4), (u) => Math.exp(-u * 300)), t + (k * beat) / 2, k % 2 ? 0.25 : 0.4);
    },
  }),
  { wet: 0.25 },
);

// The flood: low drones on the bell's pitch, a slow bell, the water underneath.
const BELL_HZ = hz('E3') * 0.985;
cue('music_flood', 40, (b) => {
  for (const [f, g] of [[BELL_HZ / 2, 0.09], [BELL_HZ, 0.06], [BELL_HZ * 1.19, 0.03], [BELL_HZ * 1.5 / 2, 0.05]])
    voice(b, 0, 42, f, { harmonics: [[1, 1], [2, 0.4], [3, 0.2]], gain: g, attack: 3, release: 2, vibrato: 0.002, vrate: 0.2 });
  for (let t = 1; t < 40; t += 10) partials(b, t, BELL_HZ / 2, BELL, { gain: 0.2 });
  mix(b, shape(lowpass(noise(42, 31, 'brown'), 160), (t) => 0.5 + 0.3 * Math.sin(t * 0.4)), 0, 0.5);
}, { wet: 0.4, size: 1.8 });

// The ending: the dawn theme in full (piano, strings, pipe), played once.
cue('music_ending', play([A, B, A], 66, {}) + 4, (b) => {
  const end = play([A, B, A], 66, {
    note: (t, d, dur) => {
      piano(b, t, deg(d, MAJOR) * 2, 0.28);
      pipe(b, t, dur, deg(d, MAJOR) * 2, 0.06);
    },
    bar: (t, r, beat) => {
      for (const n of triad(r)) strings(b, t, 3 * beat, deg(n, MAJOR) / 2, 0.05);
      piano(b, t, deg(r, MAJOR) / 4, 0.22);
    },
  });
  for (const n of [1, 3, 5, 8]) piano(b, end, deg(n, MAJOR), 0.18); // the last chord
}, { loop: false, wet: 0.35 });

// Calder Mere: a quiet piano, the theme's opening bars far apart, over still water.
cue('music_mere', 48, (b) => {
  const phrase = [[5, 0], [3, 1.2], [4, 2.4], [3, 3.2], [2, 4]];
  for (const start of [1, 17, 33]) {
    for (const [d, dt] of phrase) piano(b, start + dt, deg(d, MAJOR) * 2, 0.22);
    for (const [r, dt] of [[1, 0], [4, 5]]) for (const n of triad(r)) piano(b, start + dt + 0.05 * n, deg(n, MAJOR) / 2, 0.08);
  }
  mix(b, shape(lowpass(bandpass(noise(50, 41), 500, 0.5), 900), (t) => 0.2 + 0.1 * Math.sin(t * 0.7)), 0, 0.3);
}, { wet: 0.45, size: 1.6 });

console.log(`(${RATE} Hz)`);
