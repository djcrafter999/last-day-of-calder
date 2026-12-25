/**
 * Calder's people: the wakers, sixteen townsfolk, two crowds, the Drowned
 * Clockmaker, and Elias and Wren sitting on the hill bench. Drawn on a
 * 16 x 24 grid per frame (one tile wide, a tile and a half tall) and saved
 * at scale 2, so frames are 32 x 48 and stand on their bottom edge.
 *
 * One body, dressed per person: each person is a `look` (skin, hair and its
 * style, top, legs, hat, apron, beard...). Light comes from the top left;
 * a one-pixel outline in the darkest ink is added around each figure.
 *
 * Sheet: 4 rows (south, west, east, north) of 3 frames (stand, step, step);
 * east is west mirrored. The sitting sheets have one row of 2 frames.
 *
 *   node art-scripts/people.mjs   -> data/art-out/people/<name>.png
 *
 * Import commands: docs/art-sources.md. Colours: docs/art-and-audio.md,
 * Character style (one strong colour each).
 */
import { Canvas } from './lib/pixelkit.mjs';

const W = 16;
const H = 24;
const INK = '#2a2124';

// Skin, three tones each.
const SKIN = {
  fair: ['#f6d6bc', '#e8b896', '#c99474'],
  warm: ['#e8b48a', '#cf9468', '#a8704c'],
  olive: ['#d2a06e', '#b4824f', '#8a6038'],
  brown: ['#a87250', '#8a5a3c', '#683f2a'],
};
// A colour and its shade.
const C = {
  red: ['#c8483c', '#94302a'], green: ['#4f7a4a', '#365834'], yellow: ['#e8c24a', '#b8922c'],
  white: ['#ece6d6', '#c4bca8'], flour: ['#f4f0e6', '#d0cabc'], black: ['#3a3438', '#262024'],
  blue: ['#4a6eb0', '#334f84'], oilskin: ['#d8b23e', '#a88624'], grey: ['#9a9a9c', '#747476'],
  purple: ['#7a4a96', '#583470'], brown: ['#8a5e3a', '#664228'], navy: ['#38466e', '#262f4e'],
  moss: ['#5e8a3c', '#426628'], tan: ['#c4a274', '#9c7e54'], charcoal: ['#54565c', '#3c3e44'],
  maroon: ['#7c3434', '#5a2424'], leather: ['#946a44', '#6c4a2c'], cloak: ['#6e7c74', '#525e58'],
  cloak2: ['#7a6e62', '#5a5046'], slate: ['#64707c', '#4a545e'], rose: ['#b87888', '#905a68'],
  brass: ['#d8b45a', '#a8863a'], cream: ['#e8dcc0', '#c8b898'],
  // muted, for the crowds: the strong colours belong to the townsfolk
  sage: ['#8a9a80', '#68775f'], ochre: ['#b49660', '#8c7244'], rust: ['#9a6450', '#74483a'], moor: ['#66786a', '#4c5a50'],
};
const HAIR = {
  auburn: ['#b4502e', '#86381e'], grey: ['#c4c2bc', '#96948e'], dark: ['#4a3426', '#30221a'],
  sandy: ['#d4ae6c', '#a8864c'], black: ['#2e2a2c', '#1c1a1c'], white: ['#eeeae2', '#c4c0b8'],
  brown: ['#7a5232', '#5a3a22'], carrot: ['#e07a2c', '#b0561a'], blonde: ['#ecd078', '#c4a650'],
  red: ['#b83a24', '#8a2614'], chestnut: ['#8e4a2a', '#68321c'],
};

/** Draws one frame of a person at ox, oy. dir: 'south' | 'west' | 'north'; step: 0 stand, 1 and 2 steps. */
const person = (cv, ox, oy, dir, step, p) => {
  const set = (x, y, c) => cv.set(ox + x, oy + y, c);
  const rect = (x, y, w, h, c) => cv.rect(ox + x, oy + y, w, h, c);
  const [skin, skinShade, skinDark] = SKIN[p.skin];
  const top = C[p.top];
  const legs = C[p.legs ?? 'brown'];
  const shoes = C[p.shoes ?? 'black'];
  const hair = HAIR[p.hair ?? 'dark'];
  const short = p.child ? 4 : 0; // children stand four pixels shorter
  const bob = step === 0 ? 0 : 1; // the head and body dip on a step
  const y0 = short + bob;

  // Legs and feet (or a skirt) first, so the body overlaps them.
  const legTop = 17 + short;
  if (p.skirt) {
    const sk = C[p.skirt];
    const sw = dir === 'west' ? [4, 8] : [3, 10];
    for (let y = legTop; y < 22; y++) rect(sw[0] - (y > 19 ? 1 : 0), y, sw[1] + (y > 19 ? 2 : 0), 1, y === 21 ? sk[1] : sk[0]);
    rect(sw[0] + sw[1] - 2, legTop, 2, 22 - legTop, sk[1]);
    const f = step === 1 ? [-1, 1] : step === 2 ? [1, -1] : [0, 0];
    if (dir === 'west') rect(5 + f[0], 22, 4, 1, shoes[0]);
    else {
      rect(5, 22 + Math.min(0, f[0]), 2, 1, shoes[0]);
      rect(9, 22 + Math.min(0, f[1]), 2, 1, shoes[0]);
    }
  } else if (dir === 'west') {
    const swing = step === 1 ? 2 : step === 2 ? -2 : 0;
    rect(6 - Math.max(0, swing), legTop, 2, 22 - legTop - y0 + short, legs[1]); // far leg
    rect(7 + Math.min(0, swing), legTop, 2, 22 - legTop, legs[0]);
    rect(5 + Math.min(0, swing), 22, 4, 1, shoes[0]);
    if (swing !== 0) rect(6 - Math.max(0, swing) - 1, 22, 3, 1, shoes[1]);
  } else {
    const lift = step === 1 ? [1, 0] : step === 2 ? [0, 1] : [0, 0];
    rect(5, legTop, 2, 22 - legTop - lift[0], legs[0]);
    rect(9, legTop, 2, 22 - legTop - lift[1], legs[1]);
    rect(4, 22 - lift[0], 3, 1, shoes[0]);
    rect(9, 22 - lift[1], 3, 1, shoes[0]);
  }

  // Body: shoulders to hips.
  const bodyTop = 11 + y0;
  const bodyH = legTop - bodyTop + 1;
  const bx = dir === 'west' ? 5 : 4;
  const bw = dir === 'west' ? 6 : 8;
  rect(bx, bodyTop, bw, bodyH, top[0]);
  rect(bx + bw - 2, bodyTop, 2, bodyH, top[1]);
  rect(bx, bodyTop + bodyH - 1, bw, 1, top[1]);
  if (p.cape) {
    const cp = C[p.cape];
    if (dir === 'north') rect(3, bodyTop, 10, bodyH + 2, cp[0]);
    else if (dir === 'west') rect(9, bodyTop, 3, bodyH + 2, cp[1]);
    else {
      rect(3, bodyTop, 2, bodyH + 1, cp[0]);
      rect(11, bodyTop, 2, bodyH + 1, cp[1]);
      set(7, bodyTop, C.brass[0]);
      set(8, bodyTop, C.brass[0]);
    }
  }
  if (p.apron && dir !== 'north') {
    const ap = C[p.apron];
    if (dir === 'west') rect(5, bodyTop + 2, 2, bodyH + 2, ap[0]);
    else {
      rect(5, bodyTop + 1, 6, bodyH + 2, ap[0]);
      rect(9, bodyTop + 1, 2, bodyH + 2, ap[1]);
      rect(5, bodyTop + 2, 6, 1, ap[1]); // the waist tie
    }
  }
  if (p.sash && dir !== 'north') rect(bx, bodyTop + 3, bw, 1, C[p.sash][0]); // Ned's bag strap
  if (p.collar && dir !== 'north') rect(6, bodyTop, 4, 1, C[p.collar][0]);
  if (p.scarf) {
    const sc = C[p.scarf];
    rect(bx, bodyTop, bw, 2, sc[0]);
    if (dir === 'south') rect(9, bodyTop + 2, 2, 3, sc[0]);
    if (dir === 'west') rect(10, bodyTop + 1, 2, 4, sc[1]);
  }

  // Arms, swinging opposite the legs.
  const sw = step === 1 ? 1 : step === 2 ? -1 : 0;
  const arm = p.sleeves ? C[p.sleeves] : top;
  if (dir === 'west') {
    rect(7 + sw, bodyTop + 1, 2, 5, arm[1]);
    rect(7 + sw, bodyTop + 6, 2, 1, skinShade);
  } else {
    rect(3, bodyTop + 1 + Math.max(0, sw), 1, 5, arm[0]);
    rect(12, bodyTop + 1 + Math.max(0, -sw), 1, 5, arm[1]);
    set(3, bodyTop + 6 + Math.max(0, sw), skin);
    set(12, bodyTop + 6 + Math.max(0, -sw), skinShade);
  }

  // Head: an 8 x 8 face, lit from the top left.
  const hy = 3 + y0;
  rect(4, hy, 8, 8, skin);
  rect(10, hy, 2, 8, skinShade);
  rect(4, hy + 7, 8, 1, skinShade);
  rect(6, hy + 8, 4, 1, skinDark); // the neck's shadow
  if (dir === 'south') {
    set(6, hy + 4, INK);
    set(9, hy + 4, INK);
    set(7, hy + 6, skinDark);
    set(8, hy + 6, skinDark);
    if (p.glasses) {
      for (const x of [5, 6, 9, 10]) set(x, hy + 3, C[p.glasses][0]);
      set(7, hy + 4, C[p.glasses][1]);
      set(8, hy + 4, C[p.glasses][1]);
    }
  } else if (dir === 'west') {
    set(5, hy + 4, INK);
    set(3, hy + 5, skin); // the nose
    if (p.glasses) for (const x of [4, 5, 6]) set(x, hy + 3, C[p.glasses][0]);
  }
  if (p.beard && dir !== 'north') {
    const bd = HAIR[p.beard];
    if (dir === 'south') {
      rect(4, hy + 5, 8, 3, bd[0]);
      rect(5, hy + 8, 6, 1, bd[1]);
      set(7, hy + 6, skinDark);
      set(8, hy + 6, skinDark);
    } else rect(4, hy + 5, 4, 3, bd[0]);
  }

  // Hair, by style.
  const [hc, hs] = hair;
  const style = p.style ?? 'short';
  if (style !== 'bald') {
    if (dir === 'north') {
      rect(4, hy, 8, style === 'short' || style === 'balding' ? 6 : 8, hc);
      rect(10, hy, 2, 6, hs);
    } else {
      rect(4, hy, 8, 2, hc);
      rect(10, hy, 2, 2, hs);
      if (dir === 'west') rect(8, hy, 4, 5, hc);
      else {
        set(4, hy + 2, hc);
        set(11, hy + 2, hs);
      }
    }
    if (style === 'balding') rect(6, hy, 4, 1, skin);
    if (style === 'long' || style === 'bun' || style === 'ponytail') {
      if (dir === 'south') {
        rect(3, hy + 1, 1, 7, hc);
        rect(12, hy + 1, 1, 7, hs);
      } else if (dir === 'west') rect(9, hy + 1, 3, 8, hs);
      else rect(4, hy + 6, 8, 3, hc);
    }
    if (style === 'bun') rect(6, hy - 2, 4, 2, hs);
    if (style === 'ponytail' && dir !== 'south') rect(dir === 'west' ? 12 : 7, hy + 2, 2, 6, hs);
    if (style === 'curly') {
      for (const [x, y] of [[3, 1], [12, 1], [3, 3], [12, 3], [3, 5], [12, 5], [5, -1], [8, -1]]) set(x, hy + y, hc);
    }
  }

  // Hats.
  if (p.hat) {
    const ht = C[p.hat];
    if (p.hatStyle === 'tricorne') {
      rect(2, hy - 1, 12, 2, ht[1]);
      rect(4, hy - 3, 8, 2, ht[0]);
    } else if (p.hatStyle === 'hood') {
      rect(3, hy - 1, 10, 3, ht[0]);
      rect(3, hy, 1, 8, ht[0]);
      rect(12, hy, 1, 8, ht[1]);
      if (dir === 'north') rect(3, hy, 10, 9, ht[0]);
      if (dir === 'west') rect(8, hy, 5, 9, ht[1]);
    } else if (p.hatStyle === 'kerchief') {
      rect(4, hy, 8, 2, ht[0]);
      rect(10, hy, 2, 2, ht[1]);
      if (dir !== 'south') rect(dir === 'west' ? 11 : 7, hy + 2, 2, 2, ht[1]);
    } else if (p.hatStyle === 'top') {
      rect(3, hy, 10, 1, ht[1]);
      rect(5, hy - 4, 6, 4, ht[0]);
      rect(5, hy - 1, 6, 1, C.maroon[0]); // the band
    } else {
      // a flat cap with its peak
      rect(4, hy - 1, 8, 2, ht[0]);
      rect(10, hy - 1, 2, 2, ht[1]);
      if (dir === 'south') rect(4, hy + 1, 8, 1, ht[1]);
      if (dir === 'west') rect(2, hy + 1, 4, 1, ht[1]);
    }
  }
};

/** A one-pixel outline in INK around every figure pixel, inside the frame. */
const outline = (cv) => {
  const solid = (x, y) => cv.get(x, y)[3] > 0;
  const add = [];
  for (let y = 0; y < cv.height; y++)
    for (let x = 0; x < cv.width; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) add.push([x, y]);
  for (const [x, y] of add) cv.set(x, y, INK);
};

const flip = (cv, x0, y0, w, h) => {
  const copy = new Canvas(w, h);
  copy.blit(cv, x0, y0, w, h, 0, 0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cv.data.set(copy.get(w - 1 - x, y), ((y0 + y) * cv.width + x0 + x) * 4);
};

/** The walking sheet: south, west, east (west mirrored), north; 3 frames each. */
const walkSheet = (p, tint) => {
  const cv = new Canvas(W * 3, H * 4);
  ['south', 'west', 'west', 'north'].forEach((dir, row) => {
    for (let f = 0; f < 3; f++) {
      const frame = new Canvas(W, H);
      person(frame, 0, 0, dir, f, p);
      outline(frame);
      cv.blit(frame, 0, 0, W, H, f * W, row * H);
      if (row === 2) flip(cv, f * W, row * H, W, H);
    }
  });
  if (tint) tint(cv);
  return cv;
};

/** Sitting on the hill bench, seen from the south: legs forward and bent, two frames (a slow breath). */
const sitSheet = (p) => {
  const cv = new Canvas(W * 2, H);
  for (let f = 0; f < 2; f++) {
    const frame = new Canvas(W, H);
    person(frame, 0, 3 + f, 'south', 0, { ...p, skirt: p.skirt });
    // fold the legs: clear the lower legs and draw knees and shins forward
    frame.rect(0, 20, W, 4, '#00000000');
    for (let x = 0; x < W; x++) for (let y = 20; y < H; y++) frame.data.set([0, 0, 0, 0], (y * W + x) * 4);
    const legs = C[p.skirt ?? p.legs ?? 'brown'];
    frame.rect(4, 19, 8, 2, legs[0]);
    frame.rect(10, 19, 2, 2, legs[1]);
    frame.rect(4, 21, 3, 1, C[p.shoes ?? 'black'][0]);
    frame.rect(9, 21, 3, 1, C[p.shoes ?? 'black'][0]);
    outline(frame);
    cv.blit(frame, 0, 0, W, H, f * W, 0);
  }
  return cv;
};

// The people. Strong colours: docs/art-and-audio.md, Character style.
export const PEOPLE = {
  character: { skin: 'warm', hair: 'brown', top: 'cream', cape: 'cloak', legs: 'charcoal', shoes: 'brown' }, // the wakers
  tamsin: { skin: 'fair', hair: 'auburn', style: 'ponytail', top: 'white', skirt: 'brown', apron: 'red', shoes: 'brown' },
  elias: { skin: 'olive', hair: 'grey', style: 'balding', top: 'green', legs: 'brown', glasses: 'brass' },
  wren: { skin: 'fair', hair: 'dark', style: 'long', top: 'white', skirt: 'navy', scarf: 'yellow', shoes: 'brown' },
  hal: { skin: 'fair', hair: 'sandy', top: 'flour', legs: 'tan', apron: 'flour', shoes: 'brown' },
  pryce: { skin: 'fair', hair: 'black', top: 'black', legs: 'black', collar: 'white', hat: 'black', hatStyle: 'top' },
  ned: { skin: 'brown', hair: 'black', top: 'blue', legs: 'brown', sash: 'navy', shoes: 'brown', hat: 'navy' },
  osric: { skin: 'warm', hair: 'dark', beard: 'grey', top: 'oilskin', legs: 'charcoal', hat: 'oilskin', hatStyle: 'hood' },
  maren: { skin: 'fair', hair: 'white', style: 'bun', top: 'grey', skirt: 'charcoal', cape: 'grey' },
  ada: { skin: 'brown', hair: 'black', style: 'curly', top: 'purple', skirt: 'purple' },
  bess: { skin: 'fair', hair: 'brown', style: 'long', top: 'tan', skirt: 'brown', child: true, hat: 'brown' },
  bram: { skin: 'fair', hair: 'brown', top: 'tan', legs: 'brown', child: true, hat: 'brown' },
  pip: { skin: 'fair', hair: 'carrot', top: 'tan', sleeves: 'brown', legs: 'charcoal', child: true }, // the oversized jacket
  lettice: { skin: 'fair', hair: 'blonde', style: 'bun', top: 'navy', skirt: 'navy', collar: 'white' },
  gideon: { skin: 'warm', hair: 'red', beard: 'red', top: 'maroon', legs: 'charcoal', apron: 'leather' },
  moll: { skin: 'fair', hair: 'chestnut', style: 'long', top: 'moss', sleeves: 'white', skirt: 'green', shoes: 'brown' },
  sedge: { skin: 'olive', hair: 'grey', style: 'long', top: 'tan', legs: 'brown', hat: 'brown', hatStyle: 'tricorne', apron: 'leather' },
  crowd_market: { skin: 'warm', hair: 'brown', style: 'bun', top: 'rose', skirt: 'cloak2', apron: 'cream' },
  crowd_lowtown: { skin: 'olive', hair: 'black', top: 'slate', legs: 'brown', hat: 'charcoal' },
  // The crowds' other colours: the same clothes and shapes, so each kind still reads as one group (scripts/crowd.ts picks).
  crowd_market_b: { skin: 'fair', hair: 'sandy', style: 'bun', top: 'sage', skirt: 'charcoal', apron: 'cream' },
  crowd_market_c: { skin: 'brown', hair: 'black', style: 'bun', top: 'ochre', skirt: 'brown', apron: 'cream' },
  crowd_lowtown_b: { skin: 'fair', hair: 'chestnut', top: 'rust', legs: 'charcoal', hat: 'brown' },
  crowd_lowtown_c: { skin: 'brown', hair: 'dark', top: 'moor', legs: 'cloak2', hat: 'tan' },
};
// The Drowned Clockmaker: Elias, blue-white, translucent, dripping.
const drowned = (cv) => {
  for (let i = 0; i < cv.data.length; i += 4) {
    if (cv.data[i + 3] === 0) continue;
    const v = (cv.data[i] * 3 + cv.data[i + 1] * 6 + cv.data[i + 2]) / 10;
    cv.data.set([Math.min(255, 110 + v * 0.55), Math.min(255, 165 + v * 0.4), 255, 170], i);
  }
  for (let row = 0; row < 4; row++)
    for (let f = 0; f < 3; f++)
      for (const x of [4 + f, 10 - f]) cv.set(f * W + x, row * H + H - 1 - ((x + f) % 2), '#c8e8ffa0'); // drips
};

for (const [name, p] of Object.entries(PEOPLE)) walkSheet(p).save(`data/art-out/people/${name}.png`, 2);
walkSheet(PEOPLE.elias, drowned).save('data/art-out/people/drowned_clockmaker.png', 2);
sitSheet(PEOPLE.elias).save('data/art-out/people/elias_mere.png', 2);
sitSheet(PEOPLE.wren).save('data/art-out/people/wren_mere.png', 2);
