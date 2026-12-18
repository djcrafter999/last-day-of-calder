/**
 * The game's sound effects and ambience, synthesized (docs/art-and-audio.md,
 * Audio). Writes data/audio-out/<id>.wav; sound-scripts/build.sh encodes
 * them into content/sounds/<id>.ogg.
 *
 *   node sound-scripts/sounds.mjs
 */
import {
  BELL, CHIME, RATE, bandpass, buffer, highpass, hz, lowpass, mix, noise, normalize, partials, reverb, rng, seamless, shape, wav,
} from './lib/synth.mjs';

const out = (id, buf, peak) => wav(`data/audio-out/${id}.wav`, normalize(buf, peak));
// The Tide Bell is tuned to a slightly flat E3 (the hum an octave under): heavy, a little detuned.
const BELL_HZ = hz('E3') * 0.985;

/** The strike of a clapper: a short, dull thump. */
const strike = (seconds, seed, cutoff) => shape(lowpass(noise(seconds, seed), cutoff), (t) => Math.exp(-t * 60));

{ // bell_toll: the hour bell, a long tail
  const b = buffer(9);
  partials(b, 0, BELL_HZ, BELL, { gain: 0.5 });
  mix(b, strike(0.2, 1, 900), 0, 0.5);
  out('bell_toll', reverb(b, { size: 1.6, wet: 0.35 }));
}
{ // bell_clunk: the jammed bell, struck and choked at once
  const b = buffer(1.6);
  partials(b, 0, BELL_HZ, BELL.map(([r, a, d, dt]) => [r, a, Math.min(d, 0.12) * (1 + 1 / r), dt]), { gain: 0.6 });
  mix(b, strike(0.3, 2, 400), 0, 1);
  out('bell_clunk', reverb(b, { size: 1.2, wet: 0.2 }));
}
{ // wake_chime: three small bells rising, morning
  const b = buffer(3);
  ['B5', 'E6', 'G#6'].forEach((n, i) => partials(b, i * 0.22, hz(n), CHIME, { gain: 0.35 }));
  out('wake_chime', reverb(b, { wet: 0.35 }), 0.7);
}
{ // memory_chime: two notes, a fifth apart, soft
  const b = buffer(2.2);
  partials(b, 0, hz('E6'), CHIME, { gain: 0.3 });
  partials(b, 0.16, hz('B6'), CHIME, { gain: 0.25 });
  out('memory_chime', reverb(b, { wet: 0.4 }), 0.6);
}
{ // warning_chime: 19:00, three notes falling in a minor key over a low bell
  const b = buffer(4);
  ['A5', 'F5', 'D5'].forEach((n, i) => partials(b, i * 0.35, hz(n), CHIME, { gain: 0.3 }));
  partials(b, 0, BELL_HZ / 2, BELL, { gain: 0.25 });
  out('warning_chime', reverb(b, { size: 1.3, wet: 0.35 }), 0.75);
}
{ // mended_sting: a warm major chord that swells, with chimes on top
  const b = buffer(4.5);
  ['E4', 'G#4', 'B4', 'E5'].forEach((n, i) => partials(b, i * 0.08, hz(n), [[1, 0.5, 1.8], [2, 0.15, 0.8]], { gain: 0.25, attack: 0.05 }));
  ['B5', 'E6', 'G#6', 'B6'].forEach((n, i) => partials(b, 0.4 + i * 0.12, hz(n), CHIME, { gain: 0.2 }));
  out('mended_sting', reverb(b, { size: 1.2, wet: 0.4 }), 0.8);
}
{ // flood_roar: the weir breaks; a rising rumble with a crack in front
  const rumble = lowpass(noise(7, 3, 'brown'), 180);
  shape(rumble, (t) => Math.min(1, t / 0.8) * (t > 5 ? Math.max(0, 1 - (t - 5) / 2) : 1));
  const rush = shape(bandpass(noise(7, 4), 700, 0.6), (t) => Math.min(1, t / 1.5) * 0.4 * (t > 5 ? Math.max(0, 1 - (t - 5) / 2) : 1));
  const crack = shape(highpass(noise(0.4, 5), 300), (t) => Math.exp(-t * 14));
  const b = mix(mix(rumble, rush), crack, 0, 1.2);
  out('flood_roar', b);
}
{ // water_rise: one wave coming in, a swell of moving water
  const b = mix(lowpass(noise(4, 6, 'brown'), 250), shape(bandpass(noise(4, 7), 500, 0.8), () => 0.5));
  shape(b, (t) => Math.sin(Math.PI * Math.min(1, t / 4)) ** 1.5);
  out('water_rise', b, 0.7);
}
{ // splash: something small falls into the river
  const b = shape(bandpass(noise(1.4, 8), 1200, 0.9), (t) => Math.exp(-t * 9));
  const r = rng(9);
  for (let i = 0; i < 9; i++) partials(b, 0.12 + (r() + 1) * 0.35, 900 + (r() + 1) * 900, [[1, 0.15, 0.04]], { gain: 0.6 }); // droplets
  out('splash', b, 0.7);
}

/** A seamless ambient loop from a generator of `seconds + 1` seconds. */
const loop = (id, seconds, make, peak = 0.6) => out(id, seamless(make(seconds + 1), 1), peak);

loop('river', 10, (s) => { // river: a steady chuckle of water over stones
  const body = bandpass(noise(s, 10), 450, 0.5);
  const bubbles = bandpass(noise(s, 11), 1600, 3);
  shape(bubbles, (t) => 0.25 + 0.25 * Math.sin(t * 7.1) * Math.sin(t * 2.3));
  return mix(lowpass(body, 1400), bubbles, 0, 0.6);
});
loop('mill_wheel', 6, (s) => { // mill_wheel: water slapping the paddles, the axle creaking, one turn every 3 s
  const b = lowpass(bandpass(noise(s, 12), 350, 0.7), 900);
  for (let t = 0; t < s; t += 0.375) mix(b, shape(bandpass(noise(0.2, 13 + Math.round(t * 8)), 600, 1.5), (u) => Math.exp(-u * 25)), t, 1.4);
  for (let t = 0.5; t < s; t += 3) partials(b, t, 140, [[1, 0.2, 0.25], [2.7, 0.1, 0.15], [4.1, 0.06, 0.1]], { gain: 0.6, attack: 0.08 });
  return b;
});
loop('crowd_murmur', 12, (s) => { // crowd_murmur: many low voices at a market, no words
  const b = buffer(s);
  const r = rng(14);
  for (let t = 0; t < s; t += 0.07 + (r() + 1) * 0.08) {
    const len = 0.12 + (r() + 1) * 0.12;
    const f = 180 + (r() + 1) * 260; // a vowel's first formant
    const syllable = shape(bandpass(noise(len, 15 + Math.round(t * 100)), f, 4), (u) => Math.sin((Math.PI * u) / len));
    mix(b, bandpass(syllable, f * 2.4, 2), t, 0.5);
    mix(b, syllable, t, 0.6);
  }
  return reverb(lowpass(b, 2200), { wet: 0.3 });
});
{ // door: a latch, a creak, the thud of an old door
  const b = buffer(1.2);
  mix(b, shape(highpass(noise(0.05, 16), 2000), (t) => Math.exp(-t * 80)), 0, 0.6); // the latch
  for (let i = 0; i < 2600; i++) b[2000 + i] += Math.sin((Math.PI * 2 * (210 + i * 0.05) * i) / RATE) * Math.sin((Math.PI * i) / 2600) * 0.15 * (1 + Math.sin(i / 40)); // the creak
  mix(b, strike(0.4, 17, 220), 0.55, 1.4); // the thud
  out('door', reverb(b, { wet: 0.2 }), 0.7);
}
{ // page_turn: a page of the journal
  const b = shape(bandpass(noise(0.45, 18), 3200, 0.7), (t) => Math.sin(Math.PI * Math.min(1, t / 0.45)) * (0.6 + 0.4 * Math.sin(t * 60)));
  out('page_turn', b, 0.5);
}
