import type { MapBuilder } from '@flagstone-engine/schema';

/**
 * Builds the town of Calder (docs/content.md, Maps and Places) on
 * placeholder tiles. The files in content/maps/calder/ are this script's
 * output: change the script, delete content/maps/calder/ and run
 *   npx flagstone map script map-scripts/calder.ts
 *
 * Layout (x east, y south; the square's centre is (32, 48)). Walking
 * distances from the square are Manhattan (no diagonals), at 4 tiles a
 * real second for players: inn 12, mill yard 31, Old Bridge 41,
 * ferry 54, hill gate 45, weir 92 (design.md, Maps).
 *
 * Doors are walkable door tiles in a building's wall, so townsfolk walk
 * through them like players; stairs are `stairs` entities, which NPCs use
 * too. Floors 1 and 2 exist only inside buildings with an upstairs.
 */

// Placeholder tileset (first global ID 1).
const GRASS = 1;
const DIRT = 2;
const FLOOR = 4;
const WALL = 5;
const WATER = 6;
const TREE = 7;
const DOOR = 8;
const UP = 9;
const DOWN = 10;
const ROOF = 12;
// Calder placeholder tileset (first global ID 13).
const COBBLE = 13;
export const FLOOD_WATER = 14;
const PLANKS = 15;
const FENCE = 16;
const RIVER = 18;

type Ed = ReturnType<MapBuilder['newMap']>;

/** A walled room on a floor, with door tiles in its wall. */
const building = (m: Ed, x: number, y: number, w: number, h: number, doors: [number, number][], floor = 0) =>
  m.room(x, y, w, h, { floor: FLOOR, wall: WALL, doors: doors.map(([dx, dy]) => ({ x: dx, y: dy, tile: DOOR })) }, { floor });

/** A two-way flight of stairs: `up` on `from` leads to `to` floor beside it, `down` there leads back. */
const stairs = (m: Ed, id: string, from: number, up: [number, number], down: [number, number], dx = 1) => {
  const to = from + 1;
  m.set(up[0], up[1], UP, { floor: from });
  m.place({ id: `${id}_up`, type: 'stairs', x: up[0], y: up[1], floor: from, props: { to: { floor: to, x: up[0] + dx, y: up[1] } } });
  m.set(down[0], down[1], DOWN, { floor: to });
  m.place({ id: `${id}_down`, type: 'stairs', x: down[0], y: down[1], floor: to, props: { to: { floor: from, x: down[0] + dx, y: down[1] } } });
};

/** A place mark (routines, moments and secrets refer to it by name). */
const mark = (m: Ed, place: string, x: number, y: number, floor = 0) =>
  m.place({ id: `mark_${place}`, type: 'calder_mark', x, y, floor, props: { place } });

const light = (m: Ed, id: string, x: number, y: number, floor: number, props: Record<string, unknown>) =>
  m.place({ id, type: 'light', x, y, floor, props });

export default (b: MapBuilder): string => {
  const m = b.newMap('calder', {
    width: 128,
    height: 96,
    floors: [0, 1, 2],
    tilesets: ['last-day-of-calder:placeholder', 'last-day-of-calder:calder-placeholder'],
    layers: [{ id: 'ground', pass: 'ground' }],
  });
  m.fill(GRASS);

  // The river: down from the weir on the north edge, then west to the map's edge.
  m.rect(86, 0, 4, 76, RIVER).rect(0, 72, 90, 4, RIVER);
  // Beyond the river: the Tidewood, too thick to walk.
  m.rect(90, 0, 38, 96, TREE);

  // Streets.
  m.rect(26, 42, 13, 13, COBBLE); // the square
  m.rect(14, 47, 12, 3, COBBLE); // to the inn
  m.rect(31, 20, 3, 22, COBBLE); // High Street, north to the guild hall and workshop
  m.rect(22, 37, 21, 2, COBBLE); // the lane in front of the guild hall and workshop
  m.rect(31, 55, 3, 12, COBBLE); // Low Lane, south from the square
  m.rect(14, 63, 17, 3, COBBLE); // Mill Road, west to the mill
  m.rect(34, 66, 31, 3, COBBLE); // Low Lane, east toward the ferry
  m.rect(39, 47, 46, 3, COBBLE); // the weir road, east from the square
  m.rect(82, 8, 3, 39, COBBLE); // the weir road, north along the river

  // The Drowsy Heron: hall on floor 0, bed rooms on floor 1 (20 bed marks).
  building(m, 8, 42, 13, 13, [[20, 48]]);
  building(m, 8, 42, 13, 13, [], 1);
  stairs(m, 'inn_stairs', 0, [9, 43], [9, 44]);
  mark(m, 'inn_hall', 16, 48);
  mark(m, 'inn_door', 22, 48);
  mark(m, 'inn_rooms', 14, 48, 1);
  for (let i = 0; i < 20; i++) {
    const x = 10 + (i % 10);
    const y = i < 10 ? 44 : 52;
    mark(m, `bed_${i + 1}`, x === 10 && y === 44 ? 11 : x, y, 1);
  }
  m.place({ id: 'start', type: 'spawn_point', x: 16, y: 48 });
  m.place({
    id: 'wakers_board',
    type: 'calder_object',
    x: 12,
    y: 50,
    props: { object: 'wakers_board', dialogue: 'last-day-of-calder:d_board', sprite: 'last-day-of-calder:objects', animation: 'board', name: "The Wakers' Board" },
  });
  for (const [i, [x, y, f]] of [
    [10, 46, 0],
    [18, 46, 0],
    [10, 52, 0],
    [18, 52, 0],
    [12, 48, 1],
    [17, 48, 1],
  ].entries())
    light(m, `inn_lamp_${i + 1}`, x as number, y as number, f as number, { radius: 4, color: '#ffc880', flicker: 0.2 });

  // The square: the well and market stalls.
  m.set(35, 51, WATER);
  for (const x of [27, 29]) m.set(x, 53, ROOF);
  mark(m, 'square', 32, 46);
  mark(m, 'square_well', 34, 50);
  mark(m, 'market_stalls', 28, 52);

  // The Tide Tower, north side of the square: base, ringing chamber (floor 1), belfry (floor 2).
  building(m, 30, 36, 5, 5, [[32, 40]]);
  building(m, 30, 36, 5, 5, [], 1);
  building(m, 30, 36, 5, 5, [], 2);
  stairs(m, 'tower_stairs_1', 0, [31, 37], [31, 38]);
  stairs(m, 'tower_stairs_2', 1, [33, 37], [33, 38], -1);
  mark(m, 'tower_base', 32, 38);
  mark(m, 'tower_ringing', 32, 38, 1);
  mark(m, 'belfry', 32, 38, 2);
  light(m, 'tower_lantern', 32, 37, 2, { radius: 5, color: '#ffc880', flicker: 0.1 });

  // Marrow Clockworks.
  building(m, 36, 30, 7, 7, [[39, 36]]);
  mark(m, 'workshop', 39, 33);
  mark(m, 'workshop_door', 39, 38);
  light(m, 'workshop_lamp', 38, 32, 0, { radius: 3, color: '#ffc880' });

  // The Guild Hall, Pryce's office upstairs.
  building(m, 22, 30, 7, 7, [[25, 36]]);
  building(m, 22, 30, 7, 7, [], 1);
  stairs(m, 'guild_stairs', 0, [23, 31], [23, 32]);
  mark(m, 'guild_hall', 25, 33);
  mark(m, 'guild_office', 26, 33, 1);

  // The Post Office, east of the square.
  building(m, 40, 50, 7, 6, [[40, 53]]);
  mark(m, 'post_office', 43, 53);

  // Corrin Mill: the mill floor, the yard, the sluice wheel and the millrace with its grate.
  building(m, 4, 58, 9, 9, [[12, 62]]);
  m.rect(13, 58, 6, 9, DIRT).rect(13, 57, 6, 1, FENCE).rect(19, 57, 1, 6, FENCE);
  m.rect(4, 67, 12, 5, DIRT);
  m.rect(2, 66, 2, 6, RIVER); // the millrace
  mark(m, 'mill_floor', 8, 62);
  mark(m, 'mill_yard', 16, 62);
  mark(m, 'sluice_wheel', 8, 70);
  mark(m, 'millrace', 5, 70);
  mark(m, 'sluice_grate', 4, 67);

  // The Crooked Pike: the bar and the back room.
  building(m, 36, 57, 11, 8, [[36, 61]]);
  m.rect(43, 58, 1, 6, WALL).set(43, 62, DOOR);
  mark(m, 'pike_bar', 40, 61);
  mark(m, 'pike_backroom', 45, 60);
  mark(m, 'pike_window', 38, 63);

  // The weir road's end, at the weir (the weir itself is painted in M2).
  mark(m, 'weir_bank', 84, 9);

  // Low Lane, west end.
  mark(m, 'low_lane', 32, 66);

  // Listen areas of overheard secrets (R17), centred on their place.
  const listen = (id: string, secret: string, x: number, y: number, size: number, floor = 0, variant?: 'A' | 'B') =>
    m.place({ id, type: 'calder_listen', x, y, floor, props: { secret, width: size, height: size, ...(variant ? { variant } : {}) } });
  listen('listen_hal_debt', 'hal_debt', 16, 62, 5);
  listen('listen_pryce_forgery_a', 'pryce_forgery', 26, 33, 3, 1, 'A');
  listen('listen_pryce_forgery_b', 'pryce_forgery', 45, 60, 3, 0, 'B');
  listen('listen_rhyme_mill', 'rhyme_mill', 32, 66, 5);
  listen('listen_rhyme_lamp', 'rhyme_lamp', 40, 61, 5);

  // The flood (R3): three waves over Low Town, nearest the river first. Walls and the river stay as they are.
  for (const [wave, y, h] of [
    [1, 66, 6],
    [2, 60, 6],
    [3, 55, 5],
  ] as const)
    m.place({ id: `flood_${wave}`, type: 'calder_flood', x: 0, y, props: { wave, width: 86, height: h, tile: FLOOD_WATER } });

  // Trees along the edges of town.
  for (const [x, y] of [
    [3, 30],
    [6, 34],
    [16, 24],
    [45, 26],
    [50, 40],
    [24, 58],
    [52, 56],
  ] as const)
    m.set(x, y, TREE);

  // The Old Bridge over the river, south from Low Lane (Low Town is painted in M2).
  m.rect(47, 69, 3, 3, COBBLE).rect(47, 72, 3, 4, PLANKS);
  return 'Built calder (M1: the western half).';
};
