/**
 * Calder's rooms (#105): floors, rugs and beds to walk on, and furniture for
 * the inn, the Pike, the workshop, the guild hall, the post office, the
 * mill, the chapel, the tower and people's homes.
 *
 *   node art-scripts/interior.mjs && node art-scripts/import-tiles.mjs interior
 *
 * floor_*, rug_* and bed_* are solid pictures for the ground layer. wall_*
 * replace a wall. Everything else is see-through, stands on the `objects`
 * layer and blocks the way.
 */
import { BLUE, BRASS, COBBLE, CREAM, GLASS, GREEN, HONEY, INK, OAK, PETALS, RED, SHADE, SLATE } from './lib/palette.mjs';
import { namedSheet } from './lib/named-sheet.mjs';
import { noise } from './lib/pixelkit.mjs';

const S = 16;
const sheet = namedSheet('interior');
const SOLID = { blocks: true };
const WALL = { blocks: true, opaque: true };

const boards = (cv) => { // the town sheet's wood floor
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const n = noise(x, y, 4);
      cv.set(x, y, y % 4 === 3 ? OAK[3] : n < 0.12 ? OAK[2] : n > 0.9 ? OAK[0] : OAK[1]);
    }
  for (const [x, y] of [[5, 0], [13, 4], [2, 8], [9, 12]]) cv.rect(x, y, 1, 3, OAK[2]);
};
const stone = (cv) => {
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const row = y >> 2;
      const bx = (x + (row % 2) * 4) % 8;
      cv.set(x, y, bx === 7 || y % 4 === 3 ? HONEY[3] : y % 4 === 0 ? HONEY[0] : HONEY[1]);
    }
};
const box = (cv, x, y, w, h, tones) => {
  cv.rect(x, y, w, h, INK);
  cv.rect(x + 1, y + 1, w - 2, h - 2, tones[1]);
  cv.rect(x + 1, y + 1, w - 2, 1, tones[0]);
  cv.rect(x + 1, y + h - 2, w - 2, 1, tones[2]);
};
const foot = (cv, x = 1, w = 14) => cv.rect(x, 15, w, 1, SHADE);

// ---- Floors, rugs and beds -------------------------------------------------

sheet.add('floor_flags', {}, (cv) => {
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const tile = (x >> 3) + (y >> 3) * 2;
      cv.set(x, y, x % 8 === 7 || y % 8 === 7 ? COBBLE[3] : x % 8 === 0 || y % 8 === 0 ? COBBLE[1] : noise(x, y, 40) < 0.06 ? COBBLE[3] : COBBLE[tile === 1 || tile === 2 ? 2 : 1]);
    }
});
sheet.add('floor_flour', {}, (cv) => {
  boards(cv);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (noise(x >> 1, y, 41) < 0.22) cv.set(x, y, noise(x, y, 42) < 0.5 ? CREAM[0] : CREAM[1]);
});
for (const [name, tones, trim] of [['red', RED, CREAM], ['blue', BLUE, CREAM], ['green', GREEN, BRASS]])
  sheet.block(`rug_${name}`, 3, 3, {}, (cv) => {
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const n = noise(i, j, 4);
      cv.set(x * S + i, y * S + j, j % 4 === 3 ? OAK[3] : n < 0.12 ? OAK[2] : n > 0.9 ? OAK[0] : OAK[1]);
    }
    cv.rect(3, 4, 42, 40, tones[3]);
    cv.rect(4, 5, 40, 38, tones[1]);
    for (let x = 3; x < 45; x += 2) for (const y of [3, 44]) cv.set(x, y, trim[1]); // the fringe
    for (const [x, y, w, h] of [[6, 7, 36, 1], [6, 40, 36, 1], [6, 7, 1, 34], [41, 7, 1, 34]]) cv.rect(x, y, w, h, trim[1]);
    for (let y = 9; y < 39; y++) for (let x = 8; x < 40; x++) if ((Math.abs(x - 23.5) + Math.abs(y - 23.5)) % 8 < 1) cv.set(x, y, tones[0]);
    for (let y = 16; y < 32; y++) for (let x = 14; x < 34; x++) {
      const d = Math.abs(x - 23.5) + Math.abs(y - 23.5) * 1.2;
      if (d < 9) cv.set(x, y, d < 4 ? trim[1] : d < 6 ? tones[3] : tones[2]);
    }
  });
sheet.add('rug_aisle', {}, (cv) => { // the chapel's runner, north to south, on flags
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) cv.set(x, y, x % 8 === 7 || y % 8 === 7 ? COBBLE[3] : COBBLE[1]);
  cv.rect(2, 0, 12, S, RED[3]);
  cv.rect(3, 0, 10, S, RED[1]);
  for (const x of [4, 11]) cv.rect(x, 0, 1, S, BRASS[1]);
  for (const y of [3, 11]) cv.rect(7, y, 2, 2, RED[0]);
});
for (const [name, tones] of [['red', RED], ['blue', BLUE], ['green', GREEN]]) {
  sheet.add(`bed_${name}_head`, {}, (cv) => {
    boards(cv);
    cv.rect(1, 1, 14, 15, INK);
    cv.rect(2, 1, 12, 4, OAK[1]);
    cv.rect(2, 1, 12, 1, OAK[0]);
    cv.rect(2, 5, 12, 11, CREAM[1]);
    cv.rect(3, 6, 10, 6, CREAM[0]); // the pillow
    cv.rect(3, 11, 10, 1, CREAM[2]);
    cv.rect(2, 13, 12, 3, tones[0]);
  });
  sheet.add(`bed_${name}_foot`, {}, (cv) => {
    boards(cv);
    cv.rect(1, 0, 14, 14, INK);
    cv.rect(2, 0, 12, 11, tones[1]);
    for (let y = 0; y < 11; y++) for (let x = 2; x < 14; x++) if (((x - 2) >> 2) % 2 === (y >> 2) % 2) cv.set(x, y, tones[2]);
    cv.rect(2, 0, 1, 11, tones[0]);
    cv.rect(2, 11, 12, 2, OAK[1]);
    cv.rect(2, 11, 12, 1, OAK[0]);
    cv.rect(2, 14, 12, 1, SHADE);
  });
}

// ---- Walls -----------------------------------------------------------------

sheet.add('wall_ropes', WALL, (cv) => { // the bell ropes, tied back
  stone(cv);
  for (const x of [3, 7, 11]) {
    cv.rect(x, 0, 2, 12, CREAM[2]);
    for (let y = 1; y < 12; y += 3) cv.set(x, y, CREAM[3]);
    cv.rect(x, 8, 2, 4, RED[1]);
  }
  cv.rect(1, 6, 14, 1, OAK[3]);
});
sheet.add('wall_weights', WALL, (cv) => { // the tower's works: chains and weights
  stone(cv);
  cv.rect(2, 1, 12, 14, OAK[3]);
  cv.rect(3, 2, 10, 12, INK);
  for (const [x, h] of [[5, 8], [10, 5]]) {
    for (let y = 2; y < h; y += 2) cv.set(x, y, BRASS[1]);
    cv.rect(x - 1, h, 3, 5, BRASS[2]);
    cv.rect(x - 1, h, 1, 5, BRASS[0]);
  }
});
sheet.add('wall_arch', WALL, (cv) => { // the belfry's open arch and the sky in it
  stone(cv);
  cv.rect(2, 4, 12, 9, HONEY[3]);
  cv.rect(4, 2, 8, 2, HONEY[3]);
  cv.rect(3, 5, 10, 8, '#b8ccd4');
  cv.rect(5, 3, 6, 2, '#b8ccd4');
  cv.rect(3, 10, 10, 3, '#9ab088');
  cv.rect(5, 6, 4, 1, '#e0eaec');
  cv.rect(1, 13, 14, 2, HONEY[0]);
});

// ---- Tables and seats ------------------------------------------------------

const legs = (cv, y = 11) => { for (const x of [2, 12]) cv.rect(x, y, 2, 15 - y, OAK[3]); };
const tabletop = (cv, w = S) => {
  cv.rect(0, 4, w, 8, INK);
  cv.rect(1, 5, w - 2, 5, OAK[1]);
  cv.rect(1, 5, w - 2, 1, OAK[0]);
  cv.rect(1, 10, w - 2, 1, OAK[2]);
  for (let x = 5; x < w - 2; x += 7) cv.rect(x, 7, 3, 1, OAK[2]);
};
const mug = (cv, x, y) => { cv.rect(x, y, 3, 3, BRASS[2]); cv.rect(x, y, 3, 1, CREAM[0]); };
const candle = (cv, x, y) => { cv.rect(x, y, 1, 3, CREAM[0]); cv.set(x, y - 1, '#ffd878'); cv.rect(x - 1, y + 3, 3, 1, BRASS[2]); };
sheet.add('table', SOLID, (cv) => {
  foot(cv);
  legs(cv);
  tabletop(cv);
  mug(cv, 3, 4);
  candle(cv, 11, 3);
});
sheet.add('table_supper', SOLID, (cv) => {
  foot(cv);
  legs(cv);
  tabletop(cv);
  cv.ellipse(4.5, 6, 2.6, 1.6, CREAM[0]);
  cv.rect(3, 5, 3, 1, '#c88840');
  cv.ellipse(11, 6, 2.4, 1.8, '#c88840');
  cv.rect(10, 5, 2, 1, '#e0a860');
});
sheet.block('table_long', 2, 1, SOLID, (cv) => {
  cv.rect(1, 15, 30, 1, SHADE);
  for (const x of [2, 28]) cv.rect(x, 11, 2, 4, OAK[3]);
  tabletop(cv, 32);
  mug(cv, 4, 4);
  mug(cv, 24, 5);
  cv.ellipse(15, 6, 3, 1.8, '#c88840');
  cv.rect(13, 5, 3, 1, '#e0a860');
});
sheet.add('stool', SOLID, (cv) => {
  foot(cv, 4, 8);
  for (const x of [4, 10]) cv.rect(x, 10, 2, 5, OAK[3]);
  cv.ellipse(7.5, 9, 4.4, 2.6, INK);
  cv.ellipse(7.5, 8.6, 3.6, 1.8, OAK[0]);
});
for (const [name, tones] of [['red', RED], ['green', GREEN]])
  sheet.add(`armchair_${name}`, SOLID, (cv) => {
    foot(cv);
    box(cv, 2, 1, 12, 11, tones);
    box(cv, 0, 6, 4, 9, tones);
    box(cv, 12, 6, 4, 9, tones);
    cv.rect(4, 9, 8, 5, tones[0]);
    cv.rect(4, 13, 8, 2, tones[3]);
  });
sheet.block('desk', 2, 1, SOLID, (cv) => { // ledgers, ink and a lamp
  cv.rect(1, 15, 30, 1, SHADE);
  box(cv, 0, 4, 32, 11, OAK);
  cv.rect(1, 5, 30, 4, OAK[0]);
  cv.rect(1, 9, 30, 1, OAK[3]);
  for (const x of [4, 22]) { cv.rect(x, 11, 6, 2, OAK[2]); cv.set(x + 3, 12, BRASS[0]); }
  cv.rect(9, 4, 9, 4, CREAM[0]);
  cv.rect(13, 4, 1, 4, CREAM[3]);
  for (const y of [5, 6]) cv.rect(10, y, 2, 1, INK);
  cv.rect(21, 5, 2, 2, INK);
  cv.rect(23, 2, 1, 4, CREAM[0]); // the quill
  cv.rect(26, 1, 4, 3, GREEN[1]);
  cv.rect(27, 4, 2, 3, BRASS[1]);
});
sheet.block('map_table', 2, 1, SOLID, (cv) => { // the river and its weir on paper
  cv.rect(1, 15, 30, 1, SHADE);
  for (const x of [2, 28]) cv.rect(x, 11, 2, 4, OAK[3]);
  cv.rect(0, 3, 32, 9, INK);
  cv.rect(1, 4, 30, 7, OAK[1]);
  cv.rect(4, 4, 23, 6, CREAM[0]);
  cv.rect(4, 9, 23, 1, CREAM[2]);
  for (let x = 5; x < 26; x++) cv.set(x, 6 + Math.round(Math.sin(x / 3)), BLUE[1]);
  cv.rect(18, 5, 1, 4, RED[1]);
  cv.rect(28, 5, 2, 3, BRASS[1]);
});

// ---- Along the walls -------------------------------------------------------

const shelf = (cv, fill) => {
  foot(cv, 0, 16);
  cv.rect(0, 0, S, 15, INK);
  cv.rect(1, 1, 14, 13, OAK[2]);
  for (const y of [2, 8]) {
    cv.rect(2, y, 12, 5, OAK[3]);
    fill(y);
    cv.rect(1, y + 5, 14, 1, OAK[0]);
  }
  cv.rect(0, 0, S, 1, OAK[0]);
};
sheet.add('shelf_books', SOLID, (cv) => shelf(cv, (y) => {
  for (let x = 2; x < 14; x++) {
    const h = 3 + Math.floor(noise(x, y, 50) * 3);
    cv.rect(x, y + 5 - h, 1, h, [RED[1], GREEN[1], BLUE[2], OAK[0], CREAM[2], RED[2]][Math.floor(noise(x, y, 51) * 6)]);
  }
}));
sheet.add('shelf_bottles', SOLID, (cv) => shelf(cv, (y) => {
  for (let i = 0; i < 4; i++) {
    const c = [GREEN[1], BRASS[1], RED[1], GLASS[1]][Math.floor(noise(i, y, 52) * 4)];
    cv.rect(2 + i * 3, y + 2, 2, 3, c);
    cv.rect(2 + i * 3, y + 1, 1, 1, c);
    cv.set(2 + i * 3, y + 2, CREAM[0]);
  }
}));
sheet.add('shelf_jars', SOLID, (cv) => shelf(cv, (y) => {
  for (let i = 0; i < 3; i++) {
    cv.rect(2 + i * 4, y + 1, 3, 4, [CREAM[1], '#c88840', GREEN[1], RED[1]][Math.floor(noise(i, y, 53) * 4)]);
    cv.rect(2 + i * 4, y + 1, 3, 1, CREAM[0]);
  }
}));
sheet.add('shelf_gears', SOLID, (cv) => shelf(cv, (y) => {
  for (const [x, r] of y === 2 ? [[4, 2], [9, 1.6], [12, 1.4]] : [[3, 1.4], [7, 2], [12, 1.8]]) {
    cv.ellipse(x, y + 2.5, r, r, BRASS[1]);
    cv.set(x, Math.round(y + 2), BRASS[3]);
  }
}));
sheet.add('pigeonholes', SOLID, (cv) => { // Ada's sorted post
  foot(cv, 0, 16);
  cv.rect(0, 0, S, 15, INK);
  cv.rect(1, 1, 14, 13, OAK[1]);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    cv.rect(1 + i * 4 - (i > 0 ? 1 : 0) + 1, 1 + j * 3, 2, 2, OAK[3]);
    if (noise(i, j, 54) < 0.65) cv.rect(2 + i * 4 - (i > 0 ? 1 : 0), 2 + j * 3, 2, 1, noise(i, j, 55) < 0.8 ? CREAM[0] : BLUE[0]);
  }
});
sheet.add('dresser', SOLID, (cv) => { // plates over a cupboard
  foot(cv, 0, 16);
  cv.rect(0, 0, S, 15, INK);
  cv.rect(1, 1, 14, 6, OAK[3]);
  for (const x of [3, 7, 11]) { cv.ellipse(x + 0.5, 4, 2, 2, CREAM[0]); cv.set(x, 4, BLUE[1]); }
  cv.rect(1, 7, 14, 7, OAK[1]);
  cv.rect(1, 7, 14, 1, OAK[0]);
  cv.rect(7, 9, 1, 5, OAK[3]);
  for (const x of [5, 9]) cv.set(x, 11, BRASS[0]);
});
sheet.add('cabinet', SOLID, (cv) => {
  foot(cv, 1, 14);
  box(cv, 1, 0, 14, 15, OAK);
  for (const y of [5, 9]) cv.rect(2, y, 12, 1, OAK[3]);
  for (const y of [3, 7, 11]) cv.rect(7, y, 2, 1, BRASS[0]);
});
sheet.add('chest', SOLID, (cv) => {
  foot(cv, 1, 14);
  box(cv, 1, 4, 14, 11, OAK);
  cv.rect(2, 8, 12, 1, INK);
  for (const x of [4, 11]) cv.rect(x, 5, 1, 9, BRASS[2]);
  cv.rect(7, 8, 2, 3, BRASS[0]);
});
sheet.add('safe', SOLID, (cv) => {
  foot(cv, 1, 14);
  box(cv, 1, 2, 14, 13, SLATE);
  cv.rect(3, 5, 10, 8, SLATE[2]);
  cv.ellipse(7.5, 9, 2.4, 2.4, BRASS[1]);
  cv.set(7, 9, INK);
});
sheet.add('washstand', SOLID, (cv) => {
  foot(cv);
  legs(cv);
  tabletop(cv);
  cv.ellipse(6, 5, 4, 2.4, CREAM[0]);
  cv.ellipse(6, 5, 2.8, 1.4, BLUE[0]);
  cv.rect(11, 1, 3, 5, CREAM[1]);
  cv.rect(11, 1, 3, 1, BLUE[1]);
});
sheet.add('plant', SOLID, (cv) => {
  foot(cv, 4, 8);
  for (const [x, y, h] of [[4, 4, 5], [6, 1, 8], [8, 2, 7], [10, 3, 6], [12, 5, 4], [3, 7, 3]]) {
    cv.rect(x, y, 1, h, GREEN[1]);
    cv.rect(x + (x < 8 ? -1 : 1), y + 1, 1, 2, GREEN[0]);
  }
  cv.rect(4, 9, 8, 6, INK);
  cv.rect(5, 9, 6, 5, RED[1]);
  cv.rect(5, 9, 6, 1, RED[0]);
});
for (let f = 0; f < 2; f++) {
  const later = f ? '_f1' : '';
  sheet.block(`fireplace${later}`, 2, 1, (x) => ({ blocks: true, ...(f === 0 ? { frames: [`fireplace_${x}_0`, `fireplace_f1_${x}_0`], ms: 320 } : {}) }), (cv) => {
    cv.rect(0, 0, 32, 15, INK);
    cv.rect(1, 1, 30, 14, COBBLE[1]);
    for (const [x, y, w] of [[1, 5, 5], [2, 9, 4], [26, 6, 5], [27, 11, 4]]) cv.rect(x, y, w, 1, COBBLE[3]);
    cv.rect(0, 0, 32, 3, OAK[1]);
    cv.rect(0, 0, 32, 1, OAK[0]);
    cv.rect(7, 4, 18, 11, INK);
    cv.rect(9, 12, 14, 2, OAK[3]);
    for (const [x, h] of f ? [[10, 4], [13, 7], [16, 5], [19, 6]] : [[10, 6], [13, 5], [16, 7], [19, 4]]) {
      cv.rect(x, 13 - h, 3, h, '#d9531e');
      cv.rect(x + 1, 14 - h, 1, h - 2, '#ffb040');
      cv.set(x + 1, 12, '#fff3c0');
    }
  });
  sheet.add(`stove${later}`, { blocks: true, ...(f === 0 ? { frames: ['stove', 'stove_f1'], ms: 400 } : {}) }, (cv) => {
    foot(cv, 1, 14);
    box(cv, 1, 4, 14, 11, SLATE);
    cv.rect(10, 0, 3, 5, INK);
    cv.rect(11, 0, 1, 4, SLATE[1]);
    cv.rect(4, 8, 8, 5, INK);
    cv.rect(5, 9, 6, 3, f ? '#f58a2a' : '#d9531e');
    cv.rect(f ? 6 : 8, 9, 2, 2, '#ffd35c');
    cv.rect(3, 1, 5, 4, SLATE[2]); // the kettle
    cv.rect(3, 1, 5, 1, SLATE[0]);
    cv.rect(8, 2, 1, 1, SLATE[2]);
  });
}
sheet.add('clock_long', SOLID, (cv) => {
  foot(cv, 3, 10);
  box(cv, 3, 0, 10, 15, OAK);
  cv.ellipse(7.5, 4, 3.2, 3.2, BRASS[1]);
  cv.ellipse(7.5, 4, 2.4, 2.4, CREAM[0]); // too small to read an hour from
  cv.rect(5, 8, 6, 6, INK);
  cv.rect(7, 8, 1, 3, BRASS[1]);
  cv.rect(6, 11, 3, 2, BRASS[0]);
});

// ---- The bar and the post office counter -----------------------------------

for (const [part, l, r] of [['l', 1, 0], ['m', 0, 0], ['r', 0, 1]])
  sheet.add(`bar_${part}`, SOLID, (cv) => {
    cv.rect(0, 15, S, 1, SHADE);
    cv.rect(0, 3, S, 12, OAK[2]);
    cv.rect(0, 3, S, 4, OAK[0]);
    cv.rect(0, 2, S, 1, INK);
    cv.rect(0, 7, S, 1, INK);
    cv.rect(0, 14, S, 1, INK);
    for (const x of [3, 8, 13]) cv.rect(x, 8, 1, 6, OAK[3]);
    if (l) cv.rect(0, 2, 1, 13, INK);
    if (r) cv.rect(15, 2, 1, 13, INK);
    if (part === 'l') mug(cv, 5, 2);
    if (part === 'm') { cv.rect(6, 0, 1, 5, BRASS[1]); cv.rect(9, 0, 1, 5, BRASS[1]); cv.rect(5, 0, 6, 1, BRASS[0]); }
    if (part === 'r') { mug(cv, 4, 2); mug(cv, 9, 3); }
  });
sheet.add('parcels', SOLID, (cv) => {
  foot(cv, 1, 14);
  box(cv, 1, 7, 9, 8, HONEY);
  box(cv, 8, 9, 7, 6, CREAM);
  box(cv, 3, 1, 8, 7, HONEY);
  for (const [x, y, w, h] of [[5, 8, 1, 6], [2, 10, 7, 1], [11, 10, 1, 4], [7, 2, 1, 5], [4, 4, 6, 1]]) cv.rect(x, y, w, h, RED[1]);
});
sheet.add('scales', SOLID, (cv) => {
  foot(cv);
  legs(cv);
  tabletop(cv);
  cv.rect(7, 1, 2, 6, BRASS[2]);
  cv.rect(3, 1, 10, 1, BRASS[0]);
  for (const x of [2, 10]) { cv.rect(x + 1, 2, 1, 2, BRASS[2]); cv.rect(x, 4, 4, 1, BRASS[1]); }
});

// ---- The mill ----------------------------------------------------------------

sheet.block('millstones', 2, 2, SOLID, (cv) => {
  cv.rect(2, 30, 28, 2, SHADE);
  box(cv, 1, 12, 30, 18, OAK);
  cv.ellipse(15.5, 14, 14, 11.5, INK);
  cv.ellipse(15.5, 15, 13, 10, COBBLE[2]);
  cv.ellipse(15.5, 12, 13, 9.5, COBBLE[0]);
  cv.ellipse(15.5, 12, 11.5, 8.2, COBBLE[1]);
  for (let a = 0; a < 8; a++) for (let r = 4; r < 11; r++) cv.set(Math.round(15.5 + Math.cos((a / 8) * Math.PI * 2 + 0.3) * r), Math.round(12 + Math.sin((a / 8) * Math.PI * 2 + 0.3) * r * 0.7), COBBLE[3]);
  cv.ellipse(15.5, 12, 3, 2.4, INK);
  cv.rect(14, 0, 4, 12, OAK[2]); // the spindle
  cv.rect(14, 0, 1, 12, OAK[0]);
  for (let x = 4; x < 28; x++) if (noise(x, 1, 60) < 0.6) cv.rect(x, 28 + (x % 2), 1, 2, CREAM[0]);
});
sheet.block('mill_gears', 2, 2, SOLID, (cv) => {
  cv.rect(2, 30, 28, 2, SHADE);
  for (const x of [1, 27]) box(cv, x, 0, 4, 31, OAK);
  box(cv, 1, 0, 30, 4, OAK);
  for (const [cx, cy, r, tones] of [[12, 15, 9, OAK], [22, 23, 6, BRASS]]) {
    for (let a = 0; a < r * 2; a++) cv.rect(Math.round(cx + Math.cos((a / r) * Math.PI) * r) - 1, Math.round(cy + Math.sin((a / r) * Math.PI) * r) - 1, 3, 3, INK);
    cv.ellipse(cx, cy, r, r, INK);
    cv.ellipse(cx, cy, r - 1, r - 1, tones[1]);
    cv.ellipse(cx, cy, r - 3, r - 3, tones[3]);
    cv.rect(cx - r + 2, cy - 1, r * 2 - 3, 2, tones[1]);
    cv.rect(cx - 1, cy - r + 2, 2, r * 2 - 3, tones[1]);
    cv.rect(cx - 1, cy - 1, 2, 2, tones[0]);
  }
});
sheet.add('hopper', SOLID, (cv) => {
  foot(cv, 2, 12);
  for (const x of [2, 12]) cv.rect(x, 6, 2, 9, INK);
  for (let y = 0; y < 11; y++) cv.rect((y >> 1), y, 16 - (y >> 1) * 2, 1, INK);
  for (let y = 1; y < 10; y++) cv.rect(1 + (y >> 1), y, 14 - (y >> 1) * 2, 1, y === 1 ? CREAM[0] : y < 3 ? CREAM[1] : OAK[y === 3 ? 0 : 1]);
  cv.rect(6, 10, 4, 3, OAK[2]);
  cv.rect(7, 13, 2, 2, CREAM[0]);
});

// ---- The chapel ----------------------------------------------------------------

for (const [part, l, r] of [['l', 1, 0], ['r', 0, 1]]) {
  sheet.add(`pew_${part}`, SOLID, (cv) => { // seen from behind, facing the altar
    cv.rect(0, 15, S, 1, SHADE);
    cv.rect(0, 3, S, 4, OAK[1]);
    cv.rect(0, 3, S, 1, OAK[0]);
    cv.rect(0, 7, S, 7, OAK[2]);
    cv.rect(0, 7, S, 1, OAK[3]);
    cv.rect(0, 14, S, 1, INK);
    for (const x of [4, 10]) cv.rect(x, 9, 1, 4, OAK[3]);
    if (l) box(cv, 0, 2, 3, 13, OAK);
    if (r) box(cv, 13, 2, 3, 13, OAK);
  });
}
for (const [part, l, r] of [['l', 1, 0], ['m', 0, 0], ['r', 0, 1]])
  sheet.add(`choir_${part}`, SOLID, (cv) => { // carved stalls with hymn books
    cv.rect(0, 15, S, 1, SHADE);
    cv.rect(0, 1, S, 14, OAK[2]);
    cv.rect(0, 1, S, 1, OAK[0]);
    for (const x of [1, 9]) { cv.rect(x, 3, 6, 6, OAK[3]); cv.rect(x + 1, 3, 4, 1, OAK[1]); cv.rect(x + 2, 7, 3, 2, x === 1 ? RED[1] : BLUE[1]); }
    cv.rect(0, 9, S, 2, OAK[0]);
    cv.rect(0, 14, S, 1, INK);
    if (l) cv.rect(0, 1, 1, 14, INK);
    if (r) cv.rect(15, 1, 1, 14, INK);
  });
sheet.add('altar', SOLID, (cv) => {
  cv.rect(0, 15, S, 1, SHADE);
  cv.rect(0, 4, S, 11, INK);
  cv.rect(1, 5, 14, 9, CREAM[0]);
  cv.rect(1, 5, 14, 2, BLUE[1]);
  cv.rect(6, 7, 4, 7, BLUE[1]);
  for (let x = 1; x < 15; x += 2) cv.set(x, 14, BRASS[1]);
  cv.rect(6, 0, 4, 4, BRASS[1]); // a bowl of still water
  cv.rect(6, 0, 4, 1, BLUE[0]);
  cv.rect(7, 3, 2, 2, BRASS[3]);
});
sheet.add('candles', SOLID, (cv) => {
  foot(cv, 4, 8);
  cv.rect(7, 6, 2, 8, BRASS[2]);
  cv.rect(5, 13, 6, 2, BRASS[3]);
  cv.rect(2, 6, 12, 1, BRASS[1]);
  for (const x of [2, 7, 12]) candle(cv, x + (x === 7 ? 0 : 1), 3);
});
sheet.block('organ', 2, 1, SOLID, (cv) => {
  cv.rect(0, 15, 32, 1, SHADE);
  box(cv, 0, 0, 32, 15, OAK);
  for (let i = 0; i < 9; i++) {
    const h = 5 + Math.abs(4 - i);
    cv.rect(3 + i * 3, 1, 2, h, BRASS[1]);
    cv.rect(3 + i * 3, 1, 1, h, BRASS[0]);
  }
  cv.rect(6, 10, 20, 2, CREAM[0]);
  for (let x = 7; x < 26; x += 3) cv.rect(x, 10, 1, 1, INK);
});
sheet.add('basket', SOLID, (cv) => { // a cat has slept here
  foot(cv, 1, 14);
  cv.ellipse(7.5, 10, 7, 4.6, INK);
  cv.ellipse(7.5, 10, 6.2, 3.8, HONEY[2]);
  cv.ellipse(7.5, 9, 5, 2.4, RED[1]);
  cv.rect(5, 8, 4, 1, RED[0]);
  for (let x = 2; x < 14; x += 3) cv.rect(x, 12, 1, 1, HONEY[3]);
});

// ---- Homes and sheds -------------------------------------------------------------

sheet.add('sewing', SOLID, (cv) => { // Maren's mending
  foot(cv);
  legs(cv);
  tabletop(cv);
  cv.rect(2, 3, 7, 5, BLUE[1]);
  cv.rect(2, 3, 7, 1, BLUE[0]);
  cv.rect(4, 6, 5, 3, BLUE[2]);
  cv.rect(11, 3, 2, 3, RED[1]);
  cv.rect(13, 5, 1, 3, CREAM[0]);
});
sheet.add('oars', SOLID, (cv) => {
  foot(cv, 2, 12);
  for (const x of [3, 7, 11]) {
    cv.rect(x - 1, 0, 5, 7, INK);
    cv.rect(x, 6, 3, 9, INK);
    cv.rect(x, 1, 3, 5, HONEY[1]);
    cv.rect(x, 1, 1, 5, HONEY[0]);
    cv.rect(x + 1, 6, 1, 9, HONEY[2]);
  }
  cv.rect(1, 8, 14, 1, CREAM[2]);
});
sheet.add('rope', SOLID, (cv) => {
  foot(cv, 1, 14);
  for (const [y, r] of [[11, 7], [9, 6.4], [7, 5.6]]) {
    cv.ellipse(7.5, y, r, 3.4, INK);
    cv.ellipse(7.5, y - 0.4, r - 0.8, 2.6, CREAM[2]);
    for (let x = 2; x < 14; x += 2) cv.set(x, Math.round(y + 1), CREAM[3]);
  }
  cv.ellipse(7.5, 6.6, 2.6, 1.2, INK);
});
sheet.add('empties', SOLID, (cv) => { // the warden's bottles
  foot(cv, 1, 14);
  for (const [x, y] of [[2, 6], [6, 4], [10, 5], [12, 8]]) {
    cv.rect(x, y, 3, 8, INK);
    cv.rect(x + 1, y - 2, 1, 3, GREEN[1]);
    cv.rect(x, y + 1, 3, 6, GREEN[2]);
    cv.rect(x, y + 1, 1, 5, GREEN[0]);
  }
  box(cv, 0, 10, 16, 5, OAK);
});
sheet.add('flowers_vase', SOLID, (cv) => {
  foot(cv);
  legs(cv);
  tabletop(cv);
  cv.rect(6, 4, 4, 4, BLUE[1]);
  cv.rect(6, 4, 1, 4, BLUE[0]);
  for (const [x, y, c] of [[4, 1, 1], [7, 0, 3], [10, 1, 0], [6, 2, 2], [9, 3, 1]]) cv.rect(x, y, 2, 2, PETALS[c]);
});

sheet.save();
