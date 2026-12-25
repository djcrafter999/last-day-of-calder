/**
 * Calder's objects, drawn on a 32 x 32 grid per frame and saved at scale 2
 * (64 x 64 frames, standing on their bottom edge), and the sign icons for
 * the browser panels.
 *
 *   0 board       the Wakers' Board: a chalk slate on an easel
 *   1 bench       the gear bench (and the hill bench)
 *   2 bell        the Tide Bell, still (a 2 x 2 object)
 *   3 bell_swing  the Tide Bell, swung
 *   4 lamp        Maren's window lamp
 *   5 cart        the Hollis cart, with flour sacks
 *   6 stone       a plain memorial stone
 *   7-13          the stones carved with the seven signs:
 *                 wheel, letter, lamp, hands, weir, bell, clock
 *   14-15         Biscuit the cat, asleep (breathing out and in)
 *
 *   node art-scripts/objects.mjs   -> data/art-out/objects.png, modules/loop/icons.ts
 */
import { writeFileSync } from 'node:fs';
import { Canvas, noise } from './lib/pixelkit.mjs';
import { SIGNS } from './signs.mjs';

const F = 32;
const INK = '#2a2124';
const OAK = ['#b08a56', '#8c6a40', '#6b5030', '#4e3a24'];
const SLATE = ['#5c6a70', '#465258', '#343e44'];
const CHALK = '#e6e2d6';
const BRASS = ['#f0d080', '#d4a84a', '#a87c30', '#7a5620'];
const STONE = ['#b8b8b0', '#9c9c96', '#80807c', '#5e5e5c'];
const MOSS = ['#8fa860', '#6f8c4e'];
const GLOW = ['#fff4c8', '#ffd878', '#f0a848'];
const SACK = ['#f0eadc', '#d4ccba'];

const SIGNS_ORDER = ['wheel', 'letter', 'lamp', 'hands', 'weir', 'bell', 'clock'];
const sheet = new Canvas(F * (9 + SIGNS_ORDER.length), F);
let frame = 0;
const draw = (paint) => {
  const cv = new Canvas(F, F);
  paint(cv);
  outline(cv);
  sheet.blit(cv, 0, 0, F, F, frame * F, 0);
  frame++;
};

/** One-pixel ink outline around every object pixel. */
function outline(cv) {
  const solid = (x, y) => cv.get(x, y)[3] === 255;
  const add = [];
  for (let y = 0; y < F; y++)
    for (let x = 0; x < F; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) add.push([x, y]);
  for (const [x, y] of add) cv.set(x, y, INK);
}

const shadow = (cv, x, w) => cv.rect(x, 30, w, 1, '#1a141a50');

draw((cv) => { // 0 the Wakers' Board
  for (const [x, dx] of [[9, -1], [22, 1]]) for (let y = 12; y < 31; y++) cv.set(x + Math.round(((y - 12) / 18) * dx * 3), y, OAK[2]);
  cv.rect(15, 6, 2, 25, OAK[3]);
  cv.rect(5, 8, 22, 14, OAK[2]);
  cv.rect(6, 9, 20, 12, SLATE[1]);
  cv.rect(6, 9, 20, 1, SLATE[0]);
  for (const [x, y, w] of [[8, 12, 9], [8, 15, 6], [8, 18, 11]]) cv.rect(x, y, w, 1, CHALK);
  cv.rect(20, 11, 4, 4, '#d8c898'); // a pinned note
  cv.set(21, 11, '#b83a2a');
  cv.rect(11, 22, 10, 1, OAK[1]); // the chalk ledge
  cv.rect(13, 21, 2, 1, CHALK);
});

draw((cv) => { // 1 bench, with a few brass gears on it
  shadow(cv, 3, 26);
  cv.rect(3, 19, 26, 4, OAK[1]);
  cv.rect(3, 19, 26, 1, OAK[0]);
  cv.rect(3, 22, 26, 1, OAK[2]);
  for (const x of [5, 25]) cv.rect(x, 23, 2, 7, OAK[3]);
  for (const [cx, cy, r] of [[10, 17, 2.5], [16, 17, 2], [21, 18, 1.5]]) {
    cv.ellipse(cx, cy, r, r, BRASS[1]);
    cv.set(Math.round(cx), Math.round(cy), BRASS[3]);
    cv.set(Math.round(cx - 1), Math.round(cy - 1), BRASS[0]);
  }
});

/** The Tide Bell under its headstock; `lean` tips the mouth sideways. */
const bell = (cv, lean) => {
  cv.rect(3, 2, 26, 3, OAK[2]);
  cv.rect(3, 2, 26, 1, OAK[1]);
  cv.rect(14, 5, 4, 3, OAK[3]);
  for (let y = 8; y < 28; y++) {
    const t = (y - 8) / 19;
    const half = Math.round(5 + t * t * 8);
    const cx = 16 + Math.round(lean * t);
    for (let x = cx - half; x <= cx + half; x++) {
      const u = (x - (cx - half)) / (2 * half);
      cv.set(x, y, u < 0.22 ? BRASS[0] : u < 0.62 ? BRASS[1] : u < 0.86 ? BRASS[2] : BRASS[3]);
    }
  }
  const lip = 16 + lean;
  cv.rect(lip - 13, 27, 27, 1, BRASS[3]);
  cv.ellipse(lip, 29, 2, 1.5, '#5a4020'); // the clapper
  cv.rect(12, 14, 8, 1, BRASS[2]); // a cast band
};
draw((cv) => bell(cv, 0)); // 2 still
draw((cv) => bell(cv, 3)); // 3 swung

draw((cv) => { // 4 the window lamp on its sill
  cv.ellipse(16, 15, 9, 9, '#ffd87828');
  cv.ellipse(16, 15, 6, 6, '#ffd87840');
  cv.rect(15, 4, 2, 3, BRASS[3]);
  cv.rect(12, 7, 8, 2, BRASS[1]);
  cv.rect(12, 9, 8, 11, BRASS[3]);
  cv.rect(13, 10, 6, 9, GLOW[1]);
  cv.rect(14, 12, 4, 5, GLOW[0]);
  cv.rect(11, 20, 10, 2, BRASS[2]);
  cv.rect(8, 22, 16, 3, OAK[1]);
  cv.rect(8, 22, 16, 1, OAK[0]);
});

draw((cv) => { // 5 the Hollis cart with flour sacks
  shadow(cv, 1, 30);
  cv.rect(2, 12, 24, 10, OAK[2]);
  for (const y of [13, 17]) {
    cv.rect(3, y, 22, 3, OAK[1]);
    cv.rect(3, y, 22, 1, OAK[0]);
  }
  cv.rect(25, 19, 7, 2, OAK[3]); // the shaft
  for (const x of [5, 12, 18]) {
    cv.ellipse(x + 2.5, 9, 3.5, 3.2, SACK[0]);
    cv.rect(x + 3, 8, 3, 3, SACK[1]);
  }
  for (const cx of [7, 21]) {
    cv.ellipse(cx, 25, 5, 5, OAK[3]);
    cv.ellipse(cx, 25, 3.4, 3.4, OAK[1]);
    cv.ellipse(cx, 25, 2.2, 2.2, OAK[3]);
    cv.rect(cx - 3, 25, 7, 1, OAK[2]);
    cv.rect(cx, 22, 1, 7, OAK[2]);
  }
});

/** A memorial stone with moss at its foot, and the sign carved in its face. */
const stone = (cv, sign) => {
  shadow(cv, 7, 18);
  for (let y = 5; y < 28; y++) {
    const inset = y < 9 ? [3, 1, 0, 0][y - 5] ?? 0 : 0;
    for (let x = 9 + inset; x < 23 - inset; x++) {
      const n = noise(x, y, 70);
      cv.set(x, y, x < 11 ? STONE[0] : x > 20 ? STONE[2] : n < 0.08 ? STONE[2] : n > 0.94 ? STONE[0] : STONE[1]);
    }
  }
  cv.rect(7, 27, 18, 3, STONE[3]);
  cv.rect(7, 27, 18, 1, STONE[2]);
  for (const [x, w] of [[8, 4], [18, 5], [13, 2]]) cv.rect(x, 26, w, 1, MOSS[(x + w) % 2]);
  if (sign) {
    const rows = SIGNS[sign];
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (c === '.') return;
        cv.set(11 + i, 11 + j, STONE[3]); // the cut
        if (j + 1 < rows.length && rows[j + 1][i] === '.') cv.set(11 + i, 12 + j, STONE[0]); // its lit lower edge
      }),
    );
  }
};
draw((cv) => stone(cv, null)); // 6
for (const s of SIGNS_ORDER) draw((cv) => stone(cv, s)); // 7-13

/** Biscuit, a ginger cat curled up asleep; `breath` lifts his back a pixel. */
const cat = (cv, breath) => {
  const [LIGHT, GINGER, STRIPE, SHADE] = ['#f0b070', '#d98a44', '#b0642c', '#8a4a22'];
  cv.ellipse(17, 23 - breath / 2, 7.5, 4.5 + breath / 2, GINGER); // the curl of his back
  cv.ellipse(17, 21 - breath, 5, 1.6, LIGHT);
  for (const [x, y, h] of [[14, 20, 3], [17, 19, 4], [20, 20, 4]]) for (let i = 0; i < h; i++) cv.set(x + (i > 1 ? 1 : 0), y - breath + i, STRIPE);
  for (let x = 13; x < 25; x++) cv.rect(x, 26, 1, 2, x % 4 === 0 ? STRIPE : GINGER); // the tail, round to his nose
  cv.rect(13, 26, 9, 1, SHADE);
  cv.ellipse(10, 24, 4.6, 3.8, SHADE); // his head, on his paws
  cv.ellipse(10, 24, 4, 3.2, GINGER);
  for (const [x, tip] of [[7, 0], [12, 1]]) {
    cv.rect(x, 20, 2, 2, GINGER);
    cv.set(x + tip, 19, GINGER);
    cv.set(x + 1 - tip, 21, '#e0a0a0');
  }
  cv.rect(10, 21, 1, 2, STRIPE);
  cv.rect(7, 24, 2, 1, INK); // eyes shut
  cv.rect(12, 24, 2, 1, INK);
  cv.set(10, 25, '#c86a6a');
  cv.rect(9, 26, 3, 1, '#f4ead0');
  cv.rect(12, 27, 3, 1, '#f4ead0'); // the tip of the tail
};
draw((cv) => cat(cv, 0)); // 14
draw((cv) => cat(cv, 1)); // 15

sheet.save('data/art-out/objects.png', 2);

// The icons for the browser panels: art rows and their two colours.
const lines = [
  '// Generated by art-scripts/objects.mjs from art-scripts/signs.mjs. Do not edit.',
  '/** 11 x 11 art rows: k ink, a accent, . empty. */',
  'export const ICONS: Record<string, readonly string[]> = {',
  ...Object.entries(SIGNS).map(([n, rows]) => `  ${n}: [${rows.map((r) => `'${r}'`).join(', ')}],`),
  '};',
  '',
];
writeFileSync('modules/loop/icons.ts', lines.join('\n'));
console.log('modules/loop/icons.ts');
