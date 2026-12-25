/**
 * Calder's streets, river and hill (#105): grass, cobble and dirt with worn
 * edges, the river bank, bridge rails, fences, trees, the market, the well,
 * the mill wheel, and what people leave lying about.
 *
 *   node art-scripts/outdoors.mjs && node art-scripts/import-tiles.mjs outdoors
 *
 * Ground tiles (grass_*, cobble_*, dirt_*, bank_*, planks_*, fence_*, weir_*
 * and the milestone) are solid pictures that replace the plain tile on the
 * ground layer.
 * Everything else is see-through, stands on the `objects` layer and blocks
 * the way. An edge tile's number says which sides meet grass (or, for
 * bank_*, the river): 1 north + 2 east + 4 south + 8 west.
 */
import { BLUE, BRASS, COBBLE, CREAM, EARTH, FOAM, GLASS, GRASS_FLOWER, GREEN, HONEY, INK, LEAF, MOSS, OAK, PETALS, RED, RIVER, SHADE, STUBBLE } from './lib/palette.mjs';
import { namedSheet } from './lib/named-sheet.mjs';
import { noise } from './lib/pixelkit.mjs';

const S = 16;
const sheet = namedSheet('outdoors');
const SOLID = { blocks: true };

const ground = (cv, tones, seed, amount = 0.08) => cv.speckle(0, 0, S, S, tones[1], tones[0], tones[2], seed, amount);
const grass = (cv, seed = 1) => ground(cv, MOSS, seed);
const cobble = (cv, seed = 12) => {
  cv.rect(0, 0, S, S, COBBLE[3]);
  for (let row = 0; row < 4; row++)
    for (let x = row % 2 === 0 ? 0 : -2; x < S; x += 4) {
      const tone = COBBLE[Math.floor(noise(((x + 16) % 16) + 2, row, seed) * 3)];
      for (let i = Math.max(0, x); i < Math.min(S, x + 3); i++) {
        cv.rect(i, row * 4, 1, 3, tone);
        cv.set(i, row * 4, COBBLE[0]);
      }
    }
};
const dirt = (cv) => ground(cv, EARTH, 2, 0.1);
const shadow = (cv, x, w, y = 14) => {
  cv.rect(x, y, w, 1, SHADE);
  cv.rect(x + 1, y + 1, w - 2, 1, SHADE);
};
const tuft = (cv, x, y) => {
  for (const [dx, dy, c] of [[0, 0, 0], [0, 1, 1], [1, 1, 0], [2, 0, 1], [2, 1, 2], [-1, 1, 2]]) cv.set(x + dx, y + dy, LEAF[c]);
};

// ---- Ground --------------------------------------------------------------

sheet.add('grass_tufts', {}, (cv) => {
  grass(cv);
  tuft(cv, 3, 3);
  tuft(cv, 11, 9);
});
sheet.add('grass_flowers', {}, (cv) => {
  grass(cv);
  for (let i = 0; i < 7; i++) {
    const x = 1 + Math.floor(noise(i, 1, 90) * 13);
    const y = 1 + Math.floor(noise(i, 2, 90) * 13);
    cv.set(x, y + 1, LEAF[1]);
    cv.set(x, y, [...GRASS_FLOWER, PETALS[3]][i % 3]);
  }
});
sheet.add('grass_leaves', {}, (cv) => { // the first of autumn
  grass(cv);
  for (let i = 0; i < 6; i++) cv.rect(1 + Math.floor(noise(i, 3, 91) * 13), 1 + Math.floor(noise(i, 4, 91) * 14), 1 + (i % 2), 1, ['#c88a3c', '#b0603a', '#d8b050'][i % 3]);
});
sheet.add('cobble_worn', {}, (cv) => {
  cobble(cv, 21);
  for (const [x, y] of [[5, 5], [6, 5], [10, 9]]) cv.set(x, y, COBBLE[2]);
});
sheet.add('cobble_weeds', {}, (cv) => {
  cobble(cv, 22);
  for (const [x, y] of [[3, 3], [3, 4], [7, 7], [8, 7], [13, 11], [13, 12], [5, 15]]) cv.set(x, y, MOSS[(x + y) % 3]);
});

const edged = (name, base) => {
  for (let mask = 1; mask < 16; mask++)
    sheet.add(`${name}_edge_${mask}`, {}, (cv) => {
      base(cv);
      for (let i = 0; i < S; i++) {
        const deep = (side) => 1 + Math.floor(noise(i, side, 60) * 3);
        for (let d = 0; d < 4; d++) {
          const tone = (side) => (d === deep(side) ? MOSS[2] : MOSS[noise(i, d, 61) < 0.8 ? 1 : 0]);
          if (mask & 1 && d <= deep(1)) cv.set(i, d, tone(1));
          if (mask & 2 && d <= deep(2)) cv.set(S - 1 - d, i, tone(2));
          if (mask & 4 && d <= deep(4)) cv.set(i, S - 1 - d, tone(4));
          if (mask & 8 && d <= deep(8)) cv.set(d, i, tone(8));
        }
      }
    });
};
edged('cobble', cobble);
edged('dirt', dirt);
for (let mask = 1; mask < 16; mask++)
  sheet.add(`bank_${mask}`, {}, (cv) => { // earth and stones where the grass meets the river
    grass(cv);
    for (let i = 0; i < S; i++)
      for (let d = 0; d < 5; d++) {
        const tone = d === 0 ? RIVER[3] : d < 3 ? EARTH[noise(i, d, 62) < 0.5 ? 1 : 2] : noise(i, d, 63) < 0.45 ? EARTH[1] : null;
        if (tone === null) continue;
        const c = d === 1 && noise(i >> 1, 1, 64) < 0.25 ? COBBLE[0] : tone;
        if (mask & 1) cv.set(i, d, c);
        if (mask & 2) cv.set(S - 1 - d, i, c);
        if (mask & 4) cv.set(i, S - 1 - d, c);
        if (mask & 8) cv.set(d, i, c);
      }
  });

const planks = (cv) => {
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const n = noise(x, y, 13);
      cv.set(x, y, x % 4 === 3 ? OAK[3] : n < 0.1 ? OAK[2] : n > 0.92 ? OAK[0] : OAK[1]);
    }
};
/** Bridge timber with a handrail along one side; people still walk on the tile. */
for (const [side, x] of [['w', 0], ['e', 12]])
  sheet.add(`planks_rail_${side}`, {}, (cv) => {
    planks(cv);
    cv.rect(side === 'w' ? 4 : 11, 0, 1, S, OAK[3]);
    cv.rect(x, 0, 4, S, OAK[2]);
    cv.rect(x, 0, 1, S, OAK[0]);
    cv.rect(x + 3, 0, 1, S, OAK[3]);
    cv.rect(x, 5, 4, 5, OAK[1]);
    cv.rect(x, 5, 4, 1, OAK[0]);
    cv.rect(x, 9, 4, 1, OAK[3]);
  });
sheet.add('planks_edge', {}, (cv) => { // the landing's river side: piles and a rope
  planks(cv);
  cv.rect(0, 12, S, 1, OAK[3]);
  cv.rect(0, 13, S, 3, OAK[2]);
  for (const x of [1, 10]) {
    cv.rect(x, 9, 4, 7, OAK[3]);
    cv.rect(x, 9, 4, 2, OAK[0]);
  }
  for (let x = 5; x < 10; x++) cv.set(x, 11 + (x === 7 ? 1 : 0), CREAM[2]);
});

// ---- Water ---------------------------------------------------------------

for (let f = 0; f < 4; f++) // white water under the weir
  sheet.add(`weir_foam${f ? `_f${f}` : ''}`, { blocks: true, ...(f === 0 ? { frames: ['weir_foam', 'weir_foam_f1', 'weir_foam_f2', 'weir_foam_f3'], ms: 180, tags: ['water'] } : {}) }, (cv) => {
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const n = noise(x, (y - f * 4 + 32) % S, 77);
        cv.set(x, y, n < 0.32 ? '#f0f4ec' : n < 0.6 ? FOAM : n < 0.85 ? RIVER[0] : RIVER[1]);
      }
  });
sheet.add('weir_stone', { blocks: true, opaque: true }, (cv) => { // wet, dressed blocks
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const row = y >> 3;
      const bx = (x + row * 5) % 10;
      cv.set(x, y, bx === 9 || y % 8 === 7 ? COBBLE[3] : y % 8 === 0 ? COBBLE[0] : noise(x, y, 78) < 0.12 ? MOSS[2] : noise(x, y, 78) > 0.85 ? COBBLE[2] : COBBLE[1]);
    }
});
sheet.add('reeds', SOLID, (cv) => {
  for (const [x, h] of [[2, 9], [4, 12], [6, 8], [9, 11], [11, 7], [13, 10]]) {
    cv.rect(x, 15 - h, 1, h, LEAF[x % 3 === 0 ? 0 : 1]);
    if (h > 8) cv.rect(x, 14 - h, 1, 3, OAK[2]);
    cv.set(x + 1, 15 - h + 5, LEAF[1]);
  }
  for (const x of [1, 5, 8, 12]) cv.rect(x, 15, 3, 1, RIVER[0]);
});
sheet.add('lilies', SOLID, (cv) => {
  for (const [x, y, r] of [[4, 5, 3], [11, 9, 3], [5, 12, 2]]) {
    cv.ellipse(x, y, r, r * 0.7, LEAF[1]);
    cv.ellipse(x - 0.5, y - 0.5, r * 0.6, r * 0.4, LEAF[0]);
    cv.rect(x, y, r, 1, RIVER[2]);
  }
  cv.rect(10, 7, 2, 2, PETALS[3]);
  cv.set(11, 7, PETALS[1]);
});
sheet.block('boat', 2, 1, SOLID, (cv) => {
  cv.ellipse(15.5, 9, 14.5, 5.5, INK);
  cv.ellipse(15.5, 8.5, 13.5, 4.8, OAK[1]);
  cv.ellipse(15.5, 9, 11.5, 3.4, OAK[3]);
  for (const x of [9, 15, 21]) {
    cv.rect(x, 6, 2, 6, OAK[1]);
    cv.rect(x, 6, 2, 1, OAK[0]);
  }
  cv.rect(6, 4, 20, 1, OAK[0]);
  for (let i = 0; i < 14; i++) cv.set(12 + i, 13 - (i >> 1), CREAM[2]); // an oar
  cv.rect(3, 15, 26, 1, RIVER[0]);
});
for (let f = 0; f < 4; f++) // the mill's undershot wheel, from the bank
  sheet.block(`mill_wheel${f ? `_f${f}` : ''}`, 2, 3, (x, y) => ({ blocks: true, ...(f === 0 ? { frames: [0, 1, 2, 3].map((i) => `mill_wheel${i ? `_f${i}` : ''}_${x}_${y}`), ms: 220 } : {}) }), (cv) => {
    cv.rect(4, 2, 24, 44, SHADE);
    for (const x of [5, 23]) { // the two rims
      cv.rect(x, 1, 4, 45, INK);
      cv.rect(x + 1, 2, 2, 43, OAK[1]);
      cv.rect(x + 1, 2, 1, 43, OAK[0]);
    }
    for (let i = -1; i < 7; i++) { // paddles going round
      const y = 2 + i * 8 + f * 2;
      for (let d = 0; d < 4; d++) if (y + d > 1 && y + d < 45) cv.rect(9, y + d, 14, 1, d === 0 ? OAK[0] : d === 3 ? INK : OAK[2]);
      if (y > 1 && y < 44 && i % 2 === 0) cv.rect(11 + f, y + 1, 4, 1, RIVER[0]);
    }
    cv.rect(0, 22, 32, 4, INK); // the axle
    cv.rect(0, 23, 32, 2, OAK[2]);
    cv.rect(0, 23, 32, 1, OAK[1]);
    for (let x = 6; x < 27; x++) if (noise(x, f, 79) < 0.6) cv.rect(x, 45 + (x % 2), 1, 2, FOAM);
  });
sheet.add('sluice_grate', SOLID, (cv) => {
  cv.rect(0, 2, S, 3, INK);
  cv.rect(0, 3, S, 1, COBBLE[1]);
  for (let x = 1; x < S; x += 4) {
    cv.rect(x, 4, 2, 11, INK);
    cv.rect(x, 4, 1, 11, COBBLE[2]);
  }
  cv.rect(0, 10, S, 1, COBBLE[3]);
});
sheet.add('sluice_wheel', SOLID, (cv) => { // the wheel Hal turns, on its post
  cv.rect(6, 9, 4, 7, OAK[2]);
  cv.rect(6, 9, 1, 7, OAK[1]);
  cv.ellipse(7.5, 6, 6.5, 5.8, INK);
  cv.ellipse(7.5, 6, 5.5, 4.8, COBBLE[1]);
  cv.ellipse(7.5, 6, 4, 3.4, RIVER[1]);
  cv.rect(2, 5, 12, 2, COBBLE[2]);
  cv.rect(7, 1, 2, 11, COBBLE[2]);
  cv.rect(6, 5, 4, 2, BRASS[1]);
});

// ---- Trees and plants ----------------------------------------------------

const crown = (cv, cx, cy, r, tones) => {
  cv.ellipse(cx, cy + 0.5, r, r * 0.92, tones[3]);
  cv.ellipse(cx, cy, r * 0.9, r * 0.82, tones[2]);
  cv.ellipse(cx - r * 0.14, cy - r * 0.14, r * 0.72, r * 0.62, tones[1]);
  for (let y = Math.floor(cy - r); y < cy + r; y++)
    for (let x = Math.floor(cx - r); x < cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy) / r;
      const n = noise(x >> 1, y >> 1, 80);
      if (d < 0.85 && n < 0.16) cv.set(x, y, tones[2]);
      if (d < 0.7 && x + y < cx + cy - 1 && n > 0.72) cv.set(x, y, tones[0]);
    }
};
const GOLD = ['#e6c060', '#c89a40', '#a0742e', '#6e4c22'];
const RUST = ['#d08a50', '#b0663a', '#88482c', '#5c301f'];
for (const [name, tones] of [['oak', LEAF], ['oak_gold', GOLD], ['oak_rust', RUST]])
  sheet.block(name, 2, 2, { blocks: true, opaque: true }, (cv) => {
    cv.ellipse(16, 29, 9, 2, SHADE);
    cv.rect(14, 22, 5, 8, OAK[3]);
    cv.rect(14, 22, 2, 8, OAK[2]);
    crown(cv, 15.5, 13, 13.5, tones);
  });
for (const [name, tones] of [['tree_gold', GOLD], ['tree_rust', RUST]])
  sheet.add(name, { blocks: true, opaque: true }, (cv) => {
    cv.rect(7, 11, 2, 5, OAK[3]);
    crown(cv, 7.5, 6.5, 7, tones);
  });
sheet.add('pine', { blocks: true, opaque: true }, (cv) => {
  cv.rect(7, 13, 2, 3, OAK[3]);
  for (const [y, w] of [[1, 2], [4, 4], [8, 6]])
    for (let j = 0; j < 6; j++) {
      const half = Math.min(w, 1 + Math.round((j / 5) * w));
      cv.rect(8 - half, y + j, half * 2, 1, j === 5 ? LEAF[3] : LEAF[2]);
      cv.rect(8 - half, y + j, Math.max(1, half - 1), 1, LEAF[j < 2 ? 0 : 1]);
    }
});
sheet.add('bush', SOLID, (cv) => {
  shadow(cv, 2, 12);
  crown(cv, 7.5, 9, 6.5, LEAF);
});
sheet.add('bush_berries', SOLID, (cv) => {
  shadow(cv, 2, 12);
  crown(cv, 7.5, 9, 6.5, LEAF);
  for (const [x, y] of [[4, 7], [7, 5], [10, 8], [6, 11], [11, 11], [9, 10]]) cv.set(x, y, RED[0]);
});
sheet.add('roses', SOLID, (cv) => { // Lettice's roses, in the chapel yard
  shadow(cv, 1, 14);
  crown(cv, 7.5, 9, 7, LEAF);
  for (const [x, y, c] of [[3, 7, 1], [7, 4, 2], [11, 7, 1], [5, 11, 2], [9, 10, 3], [12, 11, 1]]) {
    cv.rect(x, y, 2, 2, PETALS[c]);
    cv.set(x, y, PETALS[3]);
  }
});
sheet.add('planter', SOLID, (cv) => {
  shadow(cv, 1, 14);
  cv.rect(1, 9, 14, 6, INK);
  cv.rect(2, 9, 12, 5, OAK[1]);
  cv.rect(2, 9, 12, 1, OAK[0]);
  for (const x of [5, 10]) cv.rect(x, 9, 1, 5, OAK[3]);
  for (let x = 1; x < 15; x++) {
    cv.rect(x, 6 + (x % 3 === 0 ? 0 : 1), 1, 3, GREEN[x % 2]);
    if (noise(x, 1, 81) < 0.6) cv.rect(x, 5 + (x % 2), 1, 2, PETALS[Math.floor(noise(x, 2, 81) * 4)]);
  }
});
sheet.add('stump', SOLID, (cv) => {
  shadow(cv, 2, 12);
  cv.rect(3, 8, 10, 6, OAK[3]);
  cv.ellipse(7.5, 8, 5, 3, OAK[1]);
  cv.ellipse(7.5, 8, 3, 1.6, OAK[0]);
  cv.rect(7, 8, 1, 1, OAK[2]);
});

// ---- Fences --------------------------------------------------------------

const post = (cv, x, y = 2) => {
  cv.rect(x, y, 3, 15 - y, OAK[2]);
  cv.rect(x, y, 1, 15 - y, OAK[1]);
  cv.rect(x, y, 3, 1, OAK[0]);
};
const rails = (cv, x, w) => {
  for (const y of [5, 10]) {
    cv.rect(x, y, w, 2, OAK[1]);
    cv.rect(x, y, w, 1, OAK[0]);
    cv.rect(x, y + 2, w, 1, OAK[3]);
  }
};
const upright = (cv, y, h) => { // a fence running away from the viewer
  cv.rect(6, y, 1, h, OAK[0]);
  cv.rect(7, y, 2, h, OAK[1]);
  cv.rect(9, y, 1, h, OAK[3]);
};
sheet.add('fence_v', SOLID, (cv) => {
  grass(cv, 14);
  upright(cv, 0, S);
  post(cv, 6, 3);
});
for (const [name, x, w, y, h] of [['nw', 8, 8, 6, 10], ['ne', 0, 8, 6, 10], ['sw', 8, 8, 0, 8], ['se', 0, 8, 0, 8]])
  sheet.add(`fence_${name}`, SOLID, (cv) => {
    grass(cv, 14);
    rails(cv, x, w);
    upright(cv, y, h);
    post(cv, 6);
  });
for (const [name, x, w] of [['end_e', 0, 11], ['end_w', 5, 11]]) // beside a gap: a tall gatepost
  sheet.add(`fence_${name}`, SOLID, (cv) => {
    grass(cv, 14);
    rails(cv, x, w);
    const px = name === 'end_e' ? 11 : 1;
    cv.rect(px, 0, 4, 15, INK);
    cv.rect(px, 1, 3, 13, OAK[1]);
    cv.rect(px, 0, 4, 2, HONEY[1]);
    cv.rect(px, 1, 1, 13, OAK[0]);
  });

// ---- The market and the yards ----------------------------------------------

const crate = (cv, x, y, w, h) => {
  cv.rect(x, y, w, h, INK);
  cv.rect(x + 1, y + 1, w - 2, h - 2, OAK[1]);
  cv.rect(x + 1, y + 1, w - 2, 1, OAK[0]);
  for (let i = y + 3; i < y + h - 1; i += 3) cv.rect(x + 1, i, w - 2, 1, OAK[3]);
};
const GOODS = {
  red: [['#e0a860', '#c88840'], ['#d8b070', '#b88848']], // bread
  green: [[GREEN[0], GREEN[1]], [RED[0], RED[1]]], // cabbages and apples
  blue: [[CREAM[0], CREAM[2]], [BLUE[0], BLUE[1]]], // eggs, cheese and cloth
};
for (const [name, tones] of [['red', RED], ['green', GREEN], ['blue', BLUE]])
  sheet.block(`stall_${name}`, 2, 2, SOLID, (cv) => {
    cv.rect(2, 30, 28, 2, SHADE);
    for (const x of [2, 28]) cv.rect(x, 8, 2, 22, OAK[3]);
    cv.rect(4, 14, 24, 4, INK); // the shade under the awning
    for (let i = 0; i < 7; i++) { // striped awning
      const c = i % 2 ? CREAM : tones;
      cv.rect(2 + i * 4, 1, 4, 13, c[i % 2 ? 0 : 1]);
      cv.rect(2 + i * 4, 1, 4, 2, c[0]);
      cv.rect(2 + i * 4, 11, 4, 3, c[2]);
      cv.rect(3 + i * 4, 14, 2, 1, c[2]);
    }
    cv.rect(1, 20, 30, 10, INK); // the counter
    cv.rect(2, 21, 28, 8, OAK[1]);
    cv.rect(2, 25, 28, 1, OAK[3]);
    cv.rect(2, 21, 28, 1, OAK[0]);
    for (let i = 0; i < 9; i++) {
      const [light, dark] = GOODS[name][i < 5 ? 0 : 1];
      cv.ellipse(4.5 + i * 2.9, 19, 1.8, 1.8, dark);
      cv.rect(4 + Math.round(i * 2.9), 17, 1, 1, light);
      cv.rect(4 + Math.round(i * 2.9), 18, 2, 1, light);
    }
  });
sheet.add('well', { blocks: true, tags: ['water'] }, (cv) => {
  shadow(cv, 1, 14);
  cv.ellipse(7.5, 9.5, 7.5, 5.5, INK);
  cv.ellipse(7.5, 9, 6.8, 4.8, COBBLE[1]);
  cv.ellipse(7.5, 8.5, 6.4, 4, COBBLE[0]);
  cv.ellipse(7.5, 9, 4.6, 2.8, RIVER[3]);
  cv.ellipse(7.5, 9.6, 4, 1.8, RIVER[1]);
  for (const x of [1, 13]) cv.rect(x, 1, 2, 9, OAK[2]);
  cv.rect(0, 1, S, 2, OAK[1]);
  cv.rect(0, 1, S, 1, OAK[0]);
  cv.rect(7, 3, 1, 4, CREAM[2]);
  cv.rect(6, 6, 4, 3, OAK[3]);
  cv.rect(6, 6, 4, 1, BRASS[2]);
});
sheet.add('barrel', SOLID, (cv) => {
  shadow(cv, 2, 12);
  cv.rect(3, 3, 10, 12, INK);
  cv.rect(2, 5, 12, 8, INK);
  cv.rect(4, 4, 8, 10, OAK[1]);
  cv.rect(3, 6, 10, 6, OAK[1]);
  cv.rect(4, 4, 2, 10, OAK[0]);
  cv.rect(10, 4, 2, 10, OAK[2]);
  cv.ellipse(7.5, 4, 4, 1.6, OAK[2]);
  for (const y of [6, 11]) cv.rect(3, y, 10, 1, COBBLE[3]);
});
sheet.add('crates', SOLID, (cv) => {
  shadow(cv, 0, 16);
  crate(cv, 0, 6, 10, 9);
  crate(cv, 8, 9, 8, 6);
  crate(cv, 2, 0, 8, 7);
});
sheet.add('sacks', SOLID, (cv) => {
  shadow(cv, 1, 14);
  for (const [x, y] of [[4, 10], [11, 11], [7.5, 5]]) {
    cv.ellipse(x, y, 4.2, 4, INK);
    cv.ellipse(x, y, 3.4, 3.2, CREAM[1]);
    cv.ellipse(x - 1, y - 1, 1.6, 1.4, CREAM[0]);
    cv.rect(Math.round(x) - 1, Math.round(y) - 4, 3, 1, OAK[2]);
  }
});
sheet.add('hay', SOLID, (cv) => {
  shadow(cv, 1, 14);
  cv.rect(1, 4, 14, 11, INK);
  cv.rect(2, 5, 12, 9, STUBBLE[1]);
  for (let y = 5; y < 14; y++) for (let x = 2; x < 14; x++) if (noise(x, y, 82) < 0.3) cv.set(x, y, noise(x, y, 83) < 0.5 ? STUBBLE[0] : STUBBLE[2]);
  for (const x of [5, 10]) cv.rect(x, 5, 1, 9, OAK[2]);
});
sheet.add('stook', SOLID, (cv) => { // sheaves on Rookery Hill
  shadow(cv, 2, 12);
  for (let y = 2; y < 15; y++) {
    const half = y < 7 ? 5 - (y >> 1) : 2 + ((y - 6) >> 1);
    for (let x = 8 - half; x < 8 + half; x++) cv.set(x, y, noise(x, y >> 2, 84) < 0.35 ? STUBBLE[2] : noise(x, y, 85) > 0.7 ? '#e0d290' : STUBBLE[0]);
  }
  cv.rect(6, 6, 4, 2, OAK[1]);
});
sheet.add('woodpile', SOLID, (cv) => {
  shadow(cv, 0, 16);
  for (const [x, y] of [[3, 12], [8, 12], [13, 12], [5, 8], [10, 8], [8, 4]]) {
    cv.ellipse(x, y, 2.9, 2.5, OAK[3]);
    cv.ellipse(x, y, 2, 1.7, OAK[0]);
    cv.set(x, y, OAK[2]);
  }
});
sheet.add('wheels', SOLID, (cv) => { // cart wheels waiting to be mended
  shadow(cv, 0, 16);
  for (const [x, y] of [[10, 7], [5, 9]]) {
    cv.ellipse(x, y, 5.6, 5.6, INK);
    cv.ellipse(x, y, 4.8, 4.8, OAK[1]);
    cv.ellipse(x, y, 3.4, 3.4, EARTH[2]);
    cv.rect(x - 4, y, 9, 1, OAK[1]);
    cv.rect(x, y - 4, 1, 9, OAK[1]);
    cv.rect(x - 1, y - 1, 3, 3, OAK[3]);
  }
});
sheet.block('handcart', 2, 1, SOLID, (cv) => {
  cv.rect(2, 14, 26, 1, SHADE);
  cv.rect(1, 3, 21, 8, INK);
  cv.rect(2, 4, 19, 6, OAK[1]);
  cv.rect(2, 4, 19, 1, OAK[0]);
  cv.rect(2, 7, 19, 1, OAK[3]);
  cv.rect(21, 8, 10, 2, OAK[2]);
  for (const [x, c] of [[4, CREAM[1]], [9, STUBBLE[0]], [15, CREAM[0]]]) cv.ellipse(x + 1, 3, 2.8, 2.2, c);
  cv.ellipse(11, 11, 4.4, 4.2, INK);
  cv.ellipse(11, 11, 3.4, 3.2, OAK[1]);
  cv.ellipse(11, 11, 1.8, 1.6, OAK[3]);
});
sheet.add('trough', SOLID, (cv) => {
  shadow(cv, 0, 16);
  cv.rect(0, 6, 16, 9, INK);
  cv.rect(1, 7, 14, 7, COBBLE[1]);
  cv.rect(1, 7, 14, 1, COBBLE[0]);
  cv.rect(2, 8, 12, 3, RIVER[1]);
  cv.rect(4, 9, 5, 1, RIVER[0]);
});
sheet.block('laundry', 3, 1, SOLID, (cv) => {
  for (const x of [1, 44]) {
    cv.rect(x, 1, 2, 14, OAK[2]);
    cv.rect(x, 1, 1, 14, OAK[0]);
  }
  for (let x = 3; x < 44; x++) cv.set(x, 2 + Math.round(Math.sin(((x - 3) / 41) * Math.PI) * 1.4), CREAM[3]);
  for (const [x, w, h, c] of [[6, 7, 9, CREAM], [15, 5, 7, BLUE], [22, 8, 10, CREAM], [32, 4, 8, RED], [37, 5, 7, GREEN]]) {
    cv.rect(x, 4, w, h, c[1]);
    cv.rect(x, 4, 1, h, c[0]);
    cv.rect(x + w - 1, 4, 1, h, c[2]);
    cv.rect(x, 3 + h, w, 1, c[2]);
  }
});

// ---- Street things ---------------------------------------------------------

sheet.add('street_bench', SOLID, (cv) => {
  shadow(cv, 0, 16);
  cv.rect(0, 4, 16, 3, OAK[1]);
  cv.rect(0, 4, 16, 1, OAK[0]);
  cv.rect(0, 9, 16, 3, OAK[1]);
  cv.rect(0, 9, 16, 1, OAK[0]);
  cv.rect(0, 12, 16, 1, OAK[3]);
  for (const x of [1, 13]) cv.rect(x, 5, 2, 10, INK);
});
sheet.add('lamp_post', SOLID, (cv) => {
  shadow(cv, 5, 6);
  cv.rect(7, 6, 2, 9, INK);
  cv.rect(6, 13, 4, 2, INK);
  cv.rect(5, 0, 6, 7, INK);
  cv.rect(6, 1, 4, 5, '#ffd878');
  cv.rect(7, 2, 2, 3, '#fff4c8');
});
sheet.add('signpost', SOLID, (cv) => {
  shadow(cv, 5, 6);
  cv.rect(7, 1, 2, 14, OAK[3]);
  for (const [x, y, w] of [[2, 2, 12], [3, 7, 11]]) {
    cv.rect(x, y, w, 4, INK);
    cv.rect(x + 1, y + 1, w - 2, 2, CREAM[1]);
    cv.rect(x + 2, y + 2, w - 5, 1, OAK[2]);
  }
});
sheet.add('milestone', { blocks: true, opaque: true }, (cv) => {
  grass(cv, 14);
  shadow(cv, 2, 12);
  cv.rect(3, 3, 10, 12, INK);
  cv.rect(5, 2, 6, 1, INK);
  cv.rect(4, 4, 8, 10, COBBLE[0]);
  cv.rect(5, 3, 6, 1, COBBLE[0]);
  cv.rect(10, 4, 2, 10, COBBLE[2]);
  for (const [y, w] of [[6, 5], [8, 3], [10, 4]]) cv.rect(5, y, w, 1, COBBLE[3]);
  cv.rect(3, 13, 5, 2, MOSS[1]);
});
for (const [name, round] of [['grave', true], ['grave_cross', false]])
  sheet.add(name, SOLID, (cv) => {
    shadow(cv, 3, 10);
    if (round) {
      cv.rect(4, 4, 8, 11, INK);
      cv.rect(5, 3, 6, 1, INK);
      cv.rect(5, 5, 6, 9, COBBLE[1]);
      cv.rect(6, 4, 4, 1, COBBLE[0]);
      cv.rect(5, 5, 1, 9, COBBLE[0]);
      cv.rect(6, 8, 4, 1, COBBLE[3]);
      cv.rect(6, 10, 3, 1, COBBLE[3]);
    } else {
      cv.rect(6, 2, 4, 13, INK);
      cv.rect(3, 5, 10, 4, INK);
      cv.rect(7, 3, 2, 11, COBBLE[1]);
      cv.rect(4, 6, 8, 2, COBBLE[1]);
      cv.rect(4, 6, 8, 1, COBBLE[0]);
    }
    for (const x of [4, 7, 11]) cv.rect(x, 14, 2, 1, MOSS[x % 2]);
  });
sheet.add('torch', SOLID, (cv) => { // unlit: the ending lights the four on the hill
  shadow(cv, 5, 6);
  cv.rect(7, 5, 2, 10, OAK[2]);
  cv.rect(7, 5, 1, 10, OAK[1]);
  cv.rect(5, 2, 6, 4, INK);
  cv.rect(6, 1, 4, 3, COBBLE[2]);
  cv.rect(5, 5, 6, 1, BRASS[2]);
});
sheet.add('nets', SOLID, (cv) => { // the ferryman's nets on a rack
  shadow(cv, 0, 16);
  for (const x of [1, 13]) cv.rect(x, 2, 2, 13, OAK[2]);
  cv.rect(0, 2, 16, 2, OAK[1]);
  for (let y = 4; y < 13; y++) for (let x = 2; x < 14; x++) if ((x + y) % 4 === 0 || (x - y + 32) % 4 === 0) cv.set(x, y, GLASS[1]);
  for (const x of [4, 8, 12]) cv.rect(x, 12, 1, 2, RED[1]);
});

// ---- The weir through the day (#117) -------------------------------------

const block = (cv, x, y) => {
  const bx = (x + (y >> 3) * 5) % 10;
  cv.set(x, y, bx === 9 || y % 8 === 7 ? COBBLE[3] : y % 8 === 0 ? COBBLE[0] : noise(x, y, 78) < 0.12 ? MOSS[2] : noise(x, y, 78) > 0.85 ? COBBLE[2] : COBBLE[1]);
};
/** White water falling: bright streaks that run down as the frames turn. */
const falls = (cv, x, y, f) => {
  const streak = noise(x, 3, 80);
  const n = noise(x, ((y - f * 4 + 32) % S) >> 1, 81);
  cv.set(x, y, n < streak * 0.7 ? '#f0f4ec' : n < 0.55 ? FOAM : n < 0.8 ? RIVER[0] : RIVER[1]);
};
/** How far the broken edge juts out, row by row. */
const EDGE = [3, 4, 4, 2, 1, 1, 2, 4, 5, 5, 3, 2, 0, 0, 1, 2];
const CRACK = [[8, 0], [8, 1], [7, 2], [7, 3], [8, 4], [9, 5], [9, 6], [8, 7], [7, 8], [6, 9], [6, 10], [7, 11], [7, 12], [8, 13], [8, 14], [8, 15]];
const turning = (name, f, ms) => (f === 0 ? { frames: [name, `${name}_f1`, `${name}_f2`, `${name}_f3`], ms, tags: ['water'] } : {});
for (let f = 0; f < 4; f++) // eight o'clock: a crack, and the stone weeps
  sheet.add(`weir_wet${f ? `_f${f}` : ''}`, { blocks: true, opaque: true, ...turning('weir_wet', f, 260) }, (cv) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) block(cv, x, y);
    for (const [x, y] of CRACK) {
      for (const dx of [-2, -1, 2, 3]) if (noise(x + dx, y, 82) < 0.75) cv.set(x + dx, y, COBBLE[2]); // damp stone
      cv.set(x, y, INK);
      cv.set(x + 1, y, (y + 16 - f * 4) % 16 < 6 ? '#f0f4ec' : RIVER[0]);
    }
    for (const [x, at] of [[4, 5], [11, 11], [12, 2]]) { // drops running down
      cv.set(x, (at + f * 4) % S, '#f0f4ec');
      cv.set(x, (at + f * 4 + 1) % S, RIVER[0]);
    }
  });
for (let f = 0; f < 4; f++) // six o'clock: the breach
  sheet.add(`weir_gap${f ? `_f${f}` : ''}`, { blocks: true, ...turning('weir_gap', f, 120) }, (cv) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) falls(cv, x, y, f);
  });
for (const [side, stoneAt] of [['l', (x, y) => x < 7 + EDGE[y]], ['r', (x, y) => x > 8 - EDGE[(y + 5) % S]]])
  for (let f = 0; f < 4; f++) // what still stands beside it, broken off
    sheet.add(`weir_broken_${side}${f ? `_f${f}` : ''}`, { blocks: true, ...turning(`weir_broken_${side}`, f, 120) }, (cv) => {
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          if (!stoneAt(x, y)) falls(cv, x, y, f);
          else if (!stoneAt(x + (side === 'l' ? 1 : -1), y)) cv.set(x, y, INK);
          else block(cv, x, y);
        }
    });
for (let f = 0; f < 4; f++) // blocks from the weir, washed down below it
  sheet.add(`weir_rubble${f ? `_f${f}` : ''}`, { blocks: true, ...turning('weir_rubble', f, 180) }, (cv) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) falls(cv, x, y, f);
    for (const [x, y, w, h] of [[2, 3, 6, 4], [9, 8, 5, 5], [3, 11, 4, 3]]) {
      cv.rect(x, y, w, h, INK);
      cv.rect(x, y, w - 1, h - 1, COBBLE[1]);
      cv.rect(x, y, w - 1, 1, COBBLE[0]);
      cv.rect(x + ((f + x) % 3), y + h, 3, 1, '#f0f4ec');
    }
  });

// Nothing to see: stands on the open ground outside the town, where nobody can walk (map-scripts/lib/surrounds.ts).
sheet.add('out_of_reach', { blocks: true }, (cv) => cv.set(0, 0, '#00000001')); // one pixel nobody can see: the import drops an empty tile

// ---- The weir's old footing, in the bank by the lodge (#133) --------------

/** Weathered blocks sunk in the grass, which grows over their edges. */
const footing = (cv, seed) => {
  grass(cv);
  for (let y = 3; y < 14; y++)
    for (let x = 0; x < S; x++) if (noise(x, y, seed) > (y === 3 || y === 13 ? 0.45 : 0.04)) block(cv, x, y);
  tuft(cv, 2 + (seed % 9), 12);
};
sheet.add('footing_1', {}, (cv) => footing(cv, 84));
sheet.add('footing_2', {}, (cv) => footing(cv, 89));
for (let f = 0; f < 4; f++) // the same crack as the weir's, and water welling out of it over the grass
  sheet.add(`footing_wet${f ? `_f${f}` : ''}`, turning('footing_wet', f, 260), (cv) => {
    footing(cv, 84);
    for (const [x, y] of CRACK) {
      if (y < 3) continue;
      for (const dx of [-3, -2, -1, 2, 3, 4]) if (noise(x + dx, y, 82) < 0.75) cv.set(x + dx, y, COBBLE[2]);
      cv.set(x, y, INK);
      cv.set(x + 1, y, (y + 16 - f * 4) % 16 < 6 ? '#f0f4ec' : RIVER[0]);
    }
    for (let y = 12; y < S; y++)
      for (let x = 3; x < 14; x++) if (Math.hypot((x - 8) / 5.5, (y - 14) / 2.4) < 1) cv.set(x, y, (x + y * 3 + f * 4) % 16 < 3 ? '#f0f4ec' : RIVER[(x + y) % 5 === 0 ? 1 : 0]);
  });

sheet.save();
