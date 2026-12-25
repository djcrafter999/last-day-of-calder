/**
 * Calder's buildings from outside (#105): slate roofs in three tints, honey
 * stone and timber walls with their windows and doors, chimneys, and the
 * Tide Tower's top with its tide dial.
 *
 *   node art-scripts/buildings.mjs && node art-scripts/import-tiles.mjs buildings
 *
 * Roofs go on the map's roof floor, over everything but the south wall, so
 * the wall a player walks up to shows its door and windows (see
 * map-scripts/lib/houses.ts). A roof is lit from the top left: a pale north
 * slope, a ridge, a darker south slope and a gutter.
 */
import { BLUE, BRASS, CREAM, GLASS, GREEN, HONEY, INK, OAK, PETALS, PLASTER, RED, SLATE, SLATE_MOSS, SLATE_WARM } from './lib/palette.mjs';
import { namedSheet } from './lib/named-sheet.mjs';
import { noise } from './lib/pixelkit.mjs';

const S = 16;
const sheet = namedSheet('buildings');
const WALL = { blocks: true, opaque: true };
const ROOF = { blocks: true };

// ---- Roofs ---------------------------------------------------------------

/** Rows of overlapping slates; `shift` 0 is the lit north slope, 1 the south one. */
const slates = (cv, tones, shift, seed, x0 = 0, y0 = 0, w = S, h = S) => {
  const [light, base, dark] = shift === 0 ? [tones[0], tones[0], tones[1]] : [tones[0], tones[1], tones[2]];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const row = Math.floor(y / 4);
      const off = (x + (row % 2) * 2) % 4;
      const slate = Math.floor((x + (row % 2) * 2) / 4);
      const n = noise(slate % 4, row % 4, seed);
      const edge = off === 3 || y % 4 === 3;
      cv.set(x0 + x, y0 + y, edge ? dark : y % 4 === 0 && shift === 1 ? light : n < 0.22 ? dark : base);
    }
};

const roof = (name, tones) => {
  const side = { l: 0, m: 1, r: 2 };
  const verge = (cv, k) => {
    // the bargeboard on a gable end
    if (k === side.l) {
      cv.rect(0, 0, 1, S, OAK[1]);
      cv.rect(1, 0, 1, S, OAK[3]);
    } else if (k === side.r) {
      cv.rect(14, 0, 1, S, OAK[2]);
      cv.rect(15, 0, 1, S, OAK[3]);
    }
  };
  for (const [suffix, k] of Object.entries(side)) {
    const add = (part, paint) =>
      sheet.add(`roof_${name}_${part}_${suffix}`, ROOF, (cv) => {
        paint(cv);
        verge(cv, k);
      });
    add('top', (cv) => { // the far edge
      slates(cv, tones, 0, 11);
      cv.rect(0, 0, S, 1, tones[3]);
      cv.rect(0, 1, S, 1, tones[1]);
    });
    add('north', (cv) => slates(cv, tones, 0, 11));
    add('ridge', (cv) => {
      slates(cv, tones, 0, 11, 0, 0, S, 8);
      slates(cv, tones, 1, 11, 0, 8, S, 8);
      cv.rect(0, 6, S, 3, tones[1]);
      cv.rect(0, 5, S, 1, tones[0]);
      cv.rect(0, 9, S, 1, tones[3]);
      for (const x of [3, 11]) cv.rect(x, 6, 1, 3, tones[2]);
    });
    add('south', (cv) => slates(cv, tones, 1, 11));
    add('eave', (cv) => {
      slates(cv, tones, 1, 11, 0, 0, S, 12);
      cv.rect(0, 12, S, 1, tones[3]);
      cv.rect(0, 13, S, 2, OAK[2]); // the gutter board
      cv.rect(0, 13, S, 1, OAK[1]);
      cv.rect(0, 15, S, 1, OAK[3]);
    });
  }
  sheet.add(`roof_${name}_patched`, ROOF, (cv) => { // a few new slates and some moss
    slates(cv, tones, 1, 11);
    for (const [x, y] of [[4, 4], [8, 4], [6, 8]]) cv.rect(x, y, 3, 3, tones[0]);
    for (const [x, y] of [[1, 13], [2, 12], [2, 13], [12, 2], [13, 2], [13, 1]]) cv.set(x, y, '#7f9458');
  });
  sheet.add(`roof_${name}_skylight`, ROOF, (cv) => {
    slates(cv, tones, 1, 11);
    cv.rect(3, 3, 10, 10, OAK[3]);
    cv.rect(4, 4, 8, 8, GLASS[2]);
    cv.rect(4, 4, 8, 3, GLASS[1]);
    cv.rect(5, 5, 3, 1, GLASS[0]);
    cv.rect(7, 4, 1, 8, OAK[2]);
    cv.rect(3, 13, 10, 1, tones[3]);
  });
  sheet.add(`roof_${name}_chimney`, ROOF, (cv) => {
    slates(cv, tones, 1, 11);
    cv.rect(11, 6, 3, 9, tones[3]); // its shadow
    cv.rect(3, 2, 9, 12, INK);
    cv.rect(4, 6, 7, 7, HONEY[2]);
    for (const y of [8, 11]) cv.rect(4, y, 7, 1, HONEY[3]);
    cv.rect(4, 3, 7, 3, HONEY[1]);
    cv.rect(4, 3, 7, 1, HONEY[0]);
    cv.rect(6, 4, 3, 1, INK); // the flue
  });
};
roof('slate', SLATE);
roof('warm', SLATE_WARM);
roof('moss', SLATE_MOSS);

// ---- Walls ---------------------------------------------------------------

const stone = (cv, w = S, h = S, seed = 5) => {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const row = Math.floor(y / 4);
      const bx = (x + (row % 2) * 4) % 8;
      const n = noise(Math.floor((x + (row % 2) * 4) / 8) % 2, row % 4, seed);
      cv.set(x, y, bx === 7 || y % 4 === 3 ? HONEY[3] : y % 4 === 0 ? HONEY[0] : n < 0.3 ? HONEY[2] : HONEY[1]);
    }
};
const timber = (cv) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) cv.set(x, y, noise(x, y, 31) < 0.07 ? PLASTER[2] : noise(x, y, 31) > 0.94 ? PLASTER[0] : PLASTER[1]);
  cv.rect(0, 0, S, 2, OAK[2]);
  cv.rect(0, 0, S, 1, OAK[1]);
  cv.rect(0, 2, S, 1, PLASTER[3]);
  cv.rect(0, 0, 2, S, OAK[2]);
  cv.rect(0, 0, 1, S, OAK[1]);
  cv.rect(0, 13, S, 3, HONEY[2]); // the stone sill
  cv.rect(0, 13, S, 1, HONEY[0]);
  for (const x of [5, 11]) cv.rect(x, 14, 1, 2, HONEY[3]);
};
const glass = (cv, x, y, w, h) => {
  cv.rect(x - 1, y - 1, w + 2, h + 2, OAK[3]);
  cv.rect(x, y, w, h, GLASS[2]);
  cv.rect(x, y, w, Math.ceil(h / 2), GLASS[1]);
  for (let i = 0; i < 3; i++) cv.set(x + 1 + i, y + 3 - i, GLASS[0]);
  cv.rect(x + Math.floor(w / 2), y, 1, h, OAK[2]);
  cv.rect(x, y + Math.floor(h / 2), w, 1, OAK[2]);
};
const shutters = (cv, tones) => {
  for (const x of [1, 12]) {
    cv.rect(x, 3, 3, 8, tones[1]);
    cv.rect(x, 3, 3, 1, tones[0]);
    for (const y of [5, 7, 9]) cv.rect(x, y, 3, 1, tones[2]);
  }
};
const flowers = (cv) => {
  cv.rect(2, 12, 12, 3, OAK[3]);
  cv.rect(3, 12, 10, 2, OAK[1]);
  for (let x = 2; x < 14; x++) {
    cv.set(x, 11, GREEN[x % 3 === 0 ? 0 : 1]);
    if (noise(x, 1, 8) < 0.7) cv.set(x, 10, noise(x, 2, 8) < 0.55 ? PETALS[Math.floor(noise(x, 3, 8) * 4)] : GREEN[1]);
  }
};
const doorway = (cv, tones) => {
  cv.rect(3, 1, 10, 15, OAK[3]);
  cv.rect(4, 2, 8, 14, tones[2]);
  cv.rect(4, 2, 8, 1, tones[0]);
  for (const x of [4, 7, 10]) cv.rect(x, 3, 1, 13, tones[1]);
  for (const y of [5, 12]) cv.rect(4, y, 6, 1, INK);
  cv.rect(10, 9, 1, 2, BRASS[0]);
};
const DOOR = { tags: ['door'] };

for (const [name, base, paint] of [['stone', stone, GREEN], ['timber', timber, BLUE]]) {
  sheet.add(`${name}_wall`, WALL, (cv) => base(cv));
  sheet.add(`${name}_window`, WALL, (cv) => {
    base(cv);
    glass(cv, 5, 4, 6, 7);
    shutters(cv, paint);
  });
  sheet.add(`${name}_flowers`, WALL, (cv) => {
    base(cv);
    glass(cv, 5, 3, 6, 7);
    shutters(cv, paint);
    flowers(cv);
  });
}
sheet.add('timber_brace', WALL, (cv) => {
  timber(cv);
  for (let i = 0; i < 10; i++) cv.rect(3 + i, 12 - i, 2, 1, OAK[2]);
});
sheet.add('timber_shop', WALL, (cv) => { // a wide shop window: the post office, the workshop
  timber(cv);
  glass(cv, 3, 4, 11, 7);
  cv.rect(2, 11, 13, 2, OAK[1]);
  for (const [x, c] of [[4, RED[1]], [6, CREAM[0]], [10, BRASS[1]], [12, BLUE[1]]]) cv.rect(x, 9, 1, 2, c);
});
sheet.add('stone_lancet', WALL, (cv) => { // the chapel's coloured glass
  stone(cv);
  cv.rect(4, 3, 8, 11, HONEY[3]);
  cv.rect(5, 2, 6, 1, HONEY[3]);
  cv.rect(5, 4, 6, 9, BLUE[2]);
  cv.rect(6, 3, 4, 1, BLUE[2]);
  for (const [x, y, c] of [[5, 5, RED[0]], [6, 5, RED[1]], [9, 5, BRASS[0]], [10, 5, BRASS[1]], [5, 8, BRASS[1]], [6, 8, GREEN[0]], [9, 8, BLUE[0]], [10, 8, RED[1]], [5, 11, BLUE[0]], [6, 11, BRASS[0]], [9, 11, RED[0]], [10, 11, GREEN[0]]]) cv.rect(x, y, 1, 2, c);
  cv.rect(7, 3, 2, 10, INK);
  cv.rect(7, 5, 2, 1, BRASS[1]);
  cv.rect(5, 7, 6, 1, INK);
  cv.rect(4, 14, 8, 1, HONEY[0]);
});
sheet.add('stone_slit', WALL, (cv) => { // the tower's narrow light
  stone(cv);
  cv.rect(6, 3, 4, 10, HONEY[3]);
  cv.rect(7, 4, 2, 8, INK);
  cv.rect(6, 13, 4, 1, HONEY[0]);
});
sheet.add('stone_hoist', WALL, (cv) => { // the mill's loading hatch, dusty with flour
  stone(cv);
  cv.rect(2, 2, 12, 12, OAK[3]);
  for (const x of [3, 8]) {
    cv.rect(x, 3, 5, 10, OAK[1]);
    cv.rect(x, 3, 5, 1, OAK[0]);
    cv.rect(x, 7, 5, 1, OAK[2]);
  }
  for (let x = 0; x < S; x++) if (noise(x, 9, 3) < 0.6) cv.set(x, 14 + (x % 2), CREAM[0]);
});
for (const [name, base, tones] of [['stone', stone, OAK], ['timber', timber, GREEN], ['chapel', stone, RED], ['pike', timber, RED], ['post', timber, BLUE]])
  sheet.add(`${name}_door`, DOOR, (cv) => {
    base(cv);
    doorway(cv, tones);
  });

// ---- The Tide Tower's top: five tiles wide, four deep -----------------------

sheet.block('tower', 5, 4, ROOF, (cv) => {
  const W = 80;
  // the hipped roof, seen from the south
  for (let y = 0; y < 34; y++)
    for (let x = 0; x < W; x++) {
      const u = Math.abs(x - 39.5) / 40;
      const v = Math.abs(y - 15) / 17;
      const face = v > u ? (y < 15 ? 0 : 1) : x < 40 ? 2 : 3;
      const row = Math.floor(y / 4);
      const slate = (x + (row % 2) * 2) % 4 === 3 || y % 4 === 3;
      const tones = [[SLATE[0], SLATE[1]], [SLATE[1], SLATE[2]], ['#8d95a4', SLATE[1]], [SLATE[2], SLATE[3]]][face];
      cv.set(x, y, slate ? tones[1] : tones[0]);
    }
  for (let i = 0; i < 40; i++) { // the hips
    const y = Math.round((i / 40) * 16);
    for (const [x, yy] of [[i, y], [79 - i, y], [i, 32 - y], [79 - i, 32 - y]]) cv.set(x, yy, i % 8 < 7 ? SLATE[0] : SLATE[3]);
  }
  cv.rect(0, 33, W, 1, INK);
  cv.rect(0, 34, W, 2, HONEY[0]); // the cornice
  cv.rect(0, 36, W, 1, HONEY[3]);
  for (let y = 37; y < 64; y++)
    for (let x = 0; x < W; x++) {
      const row = Math.floor(y / 4);
      const bx = (x + (row % 2) * 4) % 8;
      const n = noise(Math.floor((x + (row % 2) * 4) / 8), row, 5);
      cv.set(x, y, bx === 7 || y % 4 === 3 ? HONEY[3] : y % 4 === 0 ? HONEY[0] : n < 0.3 ? HONEY[2] : HONEY[1]);
    }
  for (const x of [0, 76]) for (let y = 37; y < 64; y++) cv.rect(x, y, 4, 1, y % 6 === 5 ? HONEY[3] : HONEY[0]);
  for (const x of [9, 61]) { // the belfry's louvres
    cv.rect(x, 41, 10, 18, HONEY[3]);
    cv.rect(x + 1, 40, 8, 1, HONEY[3]);
    cv.rect(x + 1, 42, 8, 16, INK);
    for (let y = 43; y < 58; y += 3) {
      cv.rect(x + 1, y, 8, 1, OAK[1]);
      cv.rect(x + 1, y + 1, 8, 1, OAK[3]);
    }
  }
  // the dial
  cv.ellipse(39.5, 50, 13, 12.5, INK);
  cv.ellipse(39.5, 50, 12, 11.5, BRASS[2]);
  cv.ellipse(39.5, 49.6, 11, 10.5, BRASS[0]);
  cv.ellipse(39.5, 50, 10, 9.5, CREAM[0]);
  // A tide dial, not a clock: a painted clock would tell the wrong time all day (the HUD has the hour).
  for (let x = 30; x < 50; x++)
    for (let y = 51; y < 60; y++) {
      if (((x - 39.5) / 10) ** 2 + ((y - 50) / 9.5) ** 2 > 1) continue;
      const crest = 51 + ((x + 1) % 5 < 2 ? 1 : 0);
      if (y >= crest) cv.set(x, y, y === crest ? BLUE[0] : y > 56 ? BLUE[2] : BLUE[1]);
    }
  for (const [x, y, w] of [[33, 54, 4], [41, 55, 4], [37, 57, 3]]) cv.rect(x, y, w, 1, BLUE[0]);
  cv.ellipse(39.5, 46, 2.6, 2.6, BRASS[1]); // the bell over the water
  cv.rect(36, 48, 8, 1, BRASS[2]);
  cv.rect(39, 42, 2, 2, BRASS[3]);
  cv.set(38, 45, BRASS[0]);
  // the weathercock
  cv.rect(39, 4, 2, 12, INK);
  cv.rect(35, 8, 10, 1, BRASS[1]);
  cv.rect(36, 4, 6, 3, BRASS[1]);
  cv.rect(42, 3, 2, 2, BRASS[0]);
  cv.rect(35, 3, 2, 3, BRASS[2]);
  cv.set(44, 4, RED[1]);
});

sheet.save();
