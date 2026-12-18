/**
 * Calder's tiles, drawn on a 16 px grid and saved at scale 2 (32 px tiles).
 * Two sheets, in the order the maps already use (map-scripts keep their tile
 * numbers):
 *
 *   town.png    0 grass, 1 dirt, 2 sand, 3 wood floor, 4 honey-stone wall,
 *               5 still water (well, mere), 6 tree, 7 door, 8 stairs up,
 *               9 stairs down, 10 portal ring, 11 slate roof
 *   calder.png  0 cobbles, 1 flood water, 2 planks (bridge, jetty), 3 fence,
 *               4 stubble field, 5 river; 6-8 the river's other frames,
 *               9-11 the flood's
 *
 *   node art-scripts/town.mjs   -> data/art-out/town.png, calder.png
 *
 * Import commands are in docs/art-sources.md. Style: docs/art-and-audio.md
 * (warm slate greys, moss greens, honey stone, river blue-green; the flood
 * darker and greener with a pale foam edge).
 */
import { noise, tileSheet } from './lib/pixelkit.mjs';

// Palette: three tones per material (light, base, dark).
const MOSS = ['#8fa860', '#6f8c4e', '#58733f'];
const GRASS_FLOWER = ['#e8d77a', '#d9a0b8'];
const EARTH = ['#a8865e', '#8f7050', '#735a40'];
const SAND = ['#dcc898', '#cdb888', '#b9a274'];
const OAK = ['#a8804e', '#8c6a40', '#6b5030', '#4e3a24'];
const HONEY = ['#e0c488', '#cfae70', '#b49358', '#8a7048'];
const SLATE = ['#7c8594', '#626b7a', '#4c5462', '#3a404c'];
const COBBLE = ['#b2aca0', '#9a958a', '#827d74', '#5e5a54'];
const RIVER = ['#6aa4a0', '#4f8c8c', '#3e7678', '#2f6064'];
const FLOOD = ['#4c7a64', '#3a6652', '#2d5444', '#203f34'];
const FOAM = '#d8e0d0';
const LEAF = ['#5f8a4c', '#4a7240', '#365a32', '#264228'];
const STUBBLE = ['#cbbd7a', '#b8a868', '#a19256'];

const S = 16;
const ground = (t, tones, seed, amount = 0.08) => t.speckle(tones[1], tones[0], tones[2], seed, amount);

/** Water with ripples that move by `phase` (0..3) across four frames; wraps at the edges. */
const water = (t, tones, phase, foam) => {
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const n = noise(x, y, 40);
      t.set(x, y, n < 0.06 ? tones[2] : n > 0.97 ? tones[0] : tones[1]);
    }
  // ripple lines: short dashes that drift east one frame at a time
  for (const [x0, y] of [[1, 2], [9, 5], [4, 9], [12, 12], [7, 15]]) {
    for (let i = 0; i < 5; i++) t.set((x0 + i + phase * 2) % S, y, i === 0 || i === 4 ? tones[0] : foam ?? tones[0]);
    for (let i = 1; i < 4; i++) t.set((x0 + i + phase * 2) % S, (y + 1) % S, tones[2]);
  }
};

const town = tileSheet({ size: S, columns: 4, rows: 3 });
town.tile((t) => { // 0 grass
  ground(t, MOSS, 1);
  for (const [x, y, c] of [[3, 4, 0], [12, 10, 1], [8, 14, 0]]) t.set(x, y, GRASS_FLOWER[c]);
});
town.tile((t) => ground(t, EARTH, 2, 0.1)); // 1 dirt path
town.tile((t) => ground(t, SAND, 3)); // 2 sand
town.tile((t) => { // 3 wood floor: planks four pixels wide, staggered ends
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const n = noise(x, y, 4);
      t.set(x, y, y % 4 === 3 ? OAK[3] : n < 0.12 ? OAK[2] : n > 0.9 ? OAK[0] : OAK[1]);
    }
  for (const [x, y] of [[5, 0], [13, 4], [2, 8], [9, 12]]) t.rect(x, y, 1, 3, OAK[2]);
});
town.tile((t) => { // 4 honey-stone wall in courses (blocks movement and sight)
  t.rect(0, 0, S, S, HONEY[3]);
  for (let row = 0; row < 4; row++)
    for (let x = row % 2 === 0 ? 0 : -4; x < S; x += 8)
      for (let i = Math.max(0, x); i < Math.min(S, x + 7); i++) {
        const n = noise(i, row, 5);
        t.rect(i, row * 4, 1, 3, n < 0.2 ? HONEY[2] : HONEY[1]);
        t.set(i, row * 4, HONEY[0]);
      }
});
town.tile((t) => water(t, RIVER, 0)); // 5 still water
town.tile((t) => { // 6 tree: a round oak crown on grass, lit from the top left
  ground(t, MOSS, 6);
  t.rect(7, 11, 2, 5, OAK[3]);
  t.ellipse(7.5, 6.5, 7, 6.5, LEAF[3]);
  t.ellipse(7.5, 6, 6.2, 5.6, LEAF[2]);
  t.ellipse(6.5, 5, 5, 4.2, LEAF[1]);
  t.ellipse(5.5, 3.8, 2.6, 2, LEAF[0]);
  for (const [x, y] of [[10, 8], [4, 9], [11, 4]]) t.set(x, y, LEAF[3]);
});
town.tile((t) => { // 7 door in the wall
  t.rect(0, 0, S, S, HONEY[1]);
  t.rect(0, 0, S, 1, HONEY[0]);
  t.rect(3, 2, 10, 14, OAK[3]);
  t.rect(4, 3, 8, 13, OAK[2]);
  for (const x of [6, 9]) t.rect(x, 3, 1, 13, OAK[3]);
  t.rect(4, 3, 8, 1, OAK[1]);
  t.set(10, 9, '#d8b45a');
});
for (const up of [true, false]) // 8 stairs up, 9 stairs down
  town.tile((t) => {
    t.rect(0, 0, S, S, OAK[3]);
    for (let i = 0; i < 4; i++) {
      const tone = up ? OAK[i] ?? OAK[3] : OAK[3 - i];
      t.rect(2, i * 4, 12, 3, tone);
      t.rect(2, i * 4, 12, 1, up && i === 0 ? '#c49a62' : OAK[0]);
    }
    t.rect(0, 0, 2, S, OAK[2]);
    t.rect(14, 0, 2, S, OAK[2]);
  });
town.tile((t) => { // 10 portal: a worn ring of pale stones in the grass
  ground(t, MOSS, 10);
  for (let a = 0; a < 16; a++) {
    const x = Math.round(7.5 + Math.cos((a / 16) * Math.PI * 2) * 6);
    const y = Math.round(7.5 + Math.sin((a / 16) * Math.PI * 2) * 6);
    t.set(x, y, a % 2 ? COBBLE[0] : COBBLE[1]);
    t.set(x, y + 1, COBBLE[3]);
  }
});
town.tile((t) => { // 11 slate roof: rows of overlapping scales
  t.rect(0, 0, S, S, SLATE[3]);
  for (let row = 0; row < 4; row++)
    for (let x = row % 2 === 0 ? 0 : -2; x < S; x += 4)
      for (let i = Math.max(0, x); i < Math.min(S, x + 3); i++) {
        t.rect(i, row * 4, 1, 3, noise(i, row, 11) < 0.25 ? SLATE[2] : SLATE[1]);
        t.set(i, row * 4, SLATE[0]);
      }
});

const calder = tileSheet({ size: S, columns: 4, rows: 3 });
calder.tile((t) => { // 0 cobbles: rounded setts with dark joints
  t.rect(0, 0, S, S, COBBLE[3]);
  for (let row = 0; row < 4; row++)
    for (let x = row % 2 === 0 ? 0 : -2; x < S; x += 4) {
      const tone = COBBLE[Math.floor(noise(x + 2, row, 12) * 3)];
      for (let i = Math.max(0, x); i < Math.min(S, x + 3); i++) {
        t.rect(i, row * 4, 1, 3, tone);
        t.set(i, row * 4, COBBLE[0]);
      }
    }
});
calder.tile((t) => water(t, FLOOD, 0, FOAM)); // 1 flood water (frame 0)
calder.tile((t) => { // 2 planks: boards running north-south, with nails
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const n = noise(x, y, 13);
      t.set(x, y, x % 4 === 3 ? OAK[3] : n < 0.1 ? OAK[2] : n > 0.92 ? OAK[0] : OAK[1]);
    }
  for (let b = 0; b < 4; b++) {
    t.set(b * 4 + 1, 1, COBBLE[3]);
    t.set(b * 4 + 1, 14, COBBLE[3]);
  }
});
calder.tile((t) => { // 3 fence on grass (blocks movement)
  ground(t, MOSS, 14);
  for (const y of [5, 10]) {
    t.rect(0, y, S, 2, OAK[1]);
    t.rect(0, y, S, 1, OAK[0]);
    t.rect(0, y + 2, S, 1, OAK[3]);
  }
  for (const x of [2, 10]) {
    t.rect(x, 2, 3, 13, OAK[2]);
    t.rect(x, 2, 1, 13, OAK[1]);
    t.rect(x, 2, 3, 1, OAK[0]);
  }
});
calder.tile((t) => { // 4 stubble field after the harvest
  ground(t, STUBBLE, 15, 0.1);
  for (let y = 1; y < S; y += 3) for (let x = 0; x < S; x++) if (noise(x, y, 16) < 0.6) t.set(x, y, STUBBLE[2]);
});
calder.tile((t) => water(t, RIVER, 0)); // 5 river (frame 0)
for (const p of [1, 2, 3]) calder.tile((t) => water(t, RIVER, p)); // 6-8 river frames
for (const p of [1, 2, 3]) calder.tile((t) => water(t, FLOOD, p, FOAM)); // 9-11 flood frames

town.canvas.save('data/art-out/town.png', 2);
calder.canvas.save('data/art-out/calder.png', 2);
