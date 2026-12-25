import type { MapBuilder } from '@flagstone-engine/schema';
import { rooms } from './lib/calder-rooms.ts';
import { streets } from './lib/calder-streets.ts';
import { out, wear } from './lib/ground.ts';
import { ROOF_FLOOR, b as wall, house } from './lib/houses.ts';
import { LAND, inset, surrounds } from './lib/surrounds.ts';
import type { BUILDINGS } from './tiles/buildings.ts';

/**
 * Builds the town of Calder (docs/content.md, Maps and Places) on
 * town and calder tiles. The files in content/maps/calder/ are this script's
 * output: change the script, delete content/maps/calder/ and run
 *   npx flagstone map script map-scripts/calder.ts
 *
 * Layout (x east, y south; the square's centre is (32, 48)). Walking
 * distances from the square are Manhattan (no diagonals), at 4 tiles a
 * real second for players: inn 12, mill yard 31, Old Bridge 41,
 * ferry 54, hill gate 45, weir 92 (design.md, Maps).
 *
 * These are the town's own coordinates. On the map the town lies 32 tiles in
 * from the west and the north, with land around it that nobody can reach
 * (lib/surrounds.ts): add 32 to both for tests, captures and commands.
 *
 * Doors are walkable door tiles in a building's wall, so townsfolk walk
 * through them like players; stairs are `stairs` entities, which NPCs use
 * too. Floors 1 and 2 exist only inside buildings with an upstairs; floor 3
 * holds the roofs (lib/houses.ts).
 */

// Placeholder tileset (first global ID 1).
const GRASS = 1;
const DIRT = 2;
const FLOOR = 4;
const TREE = 7;
const UP = 9;
const DOWN = 10;
// Calder tileset (first global ID 13).
const COBBLE = 13;
export const FLOOD_WATER = 14;
const PLANKS = 15;
const RAILS = 16; // a stretch of fence, on grass
const FIELD = 17;
const RIVER = 18;

type Ed = ReturnType<MapBuilder['newMap']>;
const TOWN = { width: 128, height: 96 } as const;

/** A two-way flight of stairs: `up` on `from` leads to `to` floor beside it, `down` there leads back. */
const stairs = (m: Ed, id: string, from: number, up: [number, number], down: [number, number], dx = 1) => {
  const to = from + 1;
  m.set(up[0], up[1], UP, { floor: from });
  m.place({ id: `${id}_up`, type: 'stairs', x: up[0], y: up[1], floor: from, props: { to: { floor: to, x: up[0] + dx, y: up[1] } } });
  m.set(down[0], down[1], DOWN, { floor: to });
  m.place({ id: `${id}_down`, type: 'stairs', x: down[0], y: down[1], floor: to, props: { to: { floor: from, x: down[0] + dx, y: down[1] } } });
};

/** A fence along straight runs from corner to corner, leaving out the `gaps`. */
const fence = (m: Ed, corners: readonly (readonly [number, number])[], gaps: readonly (readonly [number, number])[] = []) => {
  const on = new Map<string, [number, number]>();
  corners.slice(1).forEach(([x2, y2], i) => {
    const [x1, y1] = corners[i] as readonly [number, number];
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) on.set(`${x},${y}`, [x, y]);
  });
  for (const [x, y] of on.values()) {
    if (gaps.some(([gx, gy]) => gx === x && gy === y)) continue;
    const [n, e, s, w] = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => on.has(`${x + (dx as number)},${y + (dy as number)}`));
    const tile = !e && !w ? 'fence_v' : e && s ? 'fence_nw' : w && s ? 'fence_ne' : e && n ? 'fence_sw' : w && n ? 'fence_se' : null;
    m.set(x, y, tile === null ? RAILS : out(tile));
  }
};

/** A place mark (routines, moments and secrets refer to it by name). */
const mark = (m: Ed, place: string, x: number, y: number, floor = 0) =>
  m.place({ id: `mark_${place}`, type: 'calder_mark', x, y, floor, props: { place } });

const light = (m: Ed, id: string, x: number, y: number, floor: number, props: Record<string, unknown>) =>
  m.place({ id, type: 'light', x, y, floor, props });

export default (b: MapBuilder): string => {
  const map = b.newMap('calder', {
    width: LAND.west + TOWN.width,
    height: LAND.north + TOWN.height + LAND.south,
    floors: [0, 1, 2, ROOF_FLOOR],
    tilesets: ['last-day-of-calder:town', 'last-day-of-calder:calder', 'last-day-of-calder:buildings', 'last-day-of-calder:outdoors', 'last-day-of-calder:interior'],
    layers: [
      { id: 'ground', pass: 'ground' },
      { id: 'objects', pass: 'sorted' }, // furniture, stalls, trees: lib/props.ts
    ],
  });
  const m = inset(map, TOWN.width, TOWN.height);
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
  house(m, { x: 8, y: 42, w: 13, h: 13, floor: FLOOR, walls: 'timber', roof: 'warm', door: 'timber_door', doors: [[20, 48]], upper: [1],
    front: ['timber_flowers', 'timber_brace', 'timber_flowers', 'timber_wall'],
    extras: [['chimney', 2, 6], ['skylight', 4, 8], ['skylight', 7, 8], ['chimney', 10, 2], ['patched', 5, 6], ['patched', 9, 9], ['skylight', 10, 8]],
  });
  stairs(m, 'inn_stairs', 0, [9, 43], [9, 44]);
  mark(m, 'inn_hall', 16, 48);
  mark(m, 'inn_door', 22, 48);
  mark(m, 'inn_rooms', 14, 48, 1);
  for (let i = 0; i < 20; i++) {
    const x = 10 + (i % 10);
    const y = i < 10 ? 44 : 52;
    // The stairs take the first bed's place: bed 1 is the foot of bed 2, so that nobody wakes on another's tile.
    if (i === 0) mark(m, 'bed_1', 11, 45, 1);
    else mark(m, `bed_${i + 1}`, x, y, 1);
  }
  m.place({ id: 'start', type: 'spawn_point', x: 16, y: 48 });
  // Crowds: market folk in the square, neighbours on Low Lane (three each).
  m.place({ id: 'crowd_market', type: 'npc_spawner', x: 31, y: 49, props: { npc: 'last-day-of-calder:crowd_market', count: 3, radius: 4 } });
  m.place({ id: 'crowd_lowtown', type: 'npc_spawner', x: 30, y: 66, props: { npc: 'last-day-of-calder:crowd_lowtown', count: 3, radius: 3 } });
  // Elias's gear bench (the workshop) and the jammed bell (the belfry), for S6.
  m.place({
    id: 'gear_bench',
    type: 'calder_object',
    x: 41,
    y: 31,
    props: { object: 'gear_bench', dialogue: 'last-day-of-calder:d_gear_bench', sprite: 'last-day-of-calder:objects', animation: 'bench', name: "Elias's gear bench" },
  });
  m.place({
    id: 'belfry_bell',
    type: 'calder_object',
    x: 31,
    y: 39,
    floor: 2,
    props: { object: 'belfry_bell', dialogue: 'last-day-of-calder:d_belfry_bell', sprite: 'last-day-of-calder:objects', animation: 'bell', name: 'The Tide Bell' },
  });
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

  // The square (its well and stalls are in lib/calder-streets.ts).
  mark(m, 'square', 32, 46);
  mark(m, 'square_well', 34, 50);
  mark(m, 'market_stalls', 28, 52);

  // The Tide Tower, north side of the square: base, ringing chamber (floor 1), belfry (floor 2).
  house(m, { x: 30, y: 36, w: 5, h: 5, floor: FLOOR, walls: 'stone', roof: 'slate', door: 'stone_door', doors: [[32, 40]], upper: [1, 2],
    front: ['stone_slit'],
  });
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 5; x++) m.set(30 + x, 36 + y, wall(`tower_${x}_${y}` as keyof typeof BUILDINGS), { floor: ROOF_FLOOR });
  stairs(m, 'tower_stairs_1', 0, [31, 37], [31, 38]);
  stairs(m, 'tower_stairs_2', 1, [33, 37], [33, 38], -1);
  mark(m, 'tower_base', 32, 38);
  mark(m, 'tower_ringing', 32, 38, 1);
  mark(m, 'belfry', 32, 38, 2);
  light(m, 'tower_lantern', 32, 37, 2, { radius: 5, color: '#ffc880', flicker: 0.1 });

  // Marrow Clockworks.
  house(m, { x: 36, y: 30, w: 7, h: 7, floor: FLOOR, walls: 'timber', roof: 'slate', door: 'timber_door', doors: [[39, 36]],
    front: ['timber_shop', 'timber_wall', 'timber_wall', 'timber_flowers', 'timber_shop'],
    extras: [['chimney', 5, 3], ['skylight', 2, 4]],
  });
  mark(m, 'workshop', 39, 33);
  mark(m, 'workshop_door', 39, 38);
  light(m, 'workshop_lamp', 38, 32, 0, { radius: 3, color: '#ffc880' });

  // The Guild Hall, Pryce's office upstairs.
  house(m, { x: 22, y: 30, w: 7, h: 7, floor: FLOOR, walls: 'stone', roof: 'slate', door: 'stone_door', doors: [[25, 36]], upper: [1],
    front: ['stone_window'],
    extras: [['chimney', 1, 3], ['skylight', 3, 4], ['chimney', 5, 1]],
  });
  stairs(m, 'guild_stairs', 0, [23, 31], [23, 32]);
  mark(m, 'guild_hall', 25, 33);
  mark(m, 'guild_office', 26, 33, 1);

  // The Post Office, east of the square.
  house(m, { x: 40, y: 50, w: 7, h: 6, floor: FLOOR, walls: 'timber', roof: 'warm', door: 'post_door', doors: [[40, 53]],
    front: ['timber_shop', 'timber_wall', 'timber_flowers', 'timber_wall', 'timber_shop'],
    extras: [['chimney', 5, 2], ['patched', 2, 3]],
  });
  mark(m, 'post_office', 43, 53);

  // Corrin Mill: the mill floor, the yard, the sluice wheel and the millrace with its grate.
  house(m, { x: 4, y: 58, w: 9, h: 9, floor: FLOOR, walls: 'stone', roof: 'moss', door: 'stone_door', doors: [[12, 62]],
    front: ['stone_window', 'stone_wall', 'stone_hoist', 'stone_wall'],
    extras: [['chimney', 2, 4], ['patched', 5, 5], ['patched', 3, 6], ['skylight', 6, 4]],
  });
  m.rect(13, 58, 6, 9, DIRT);
  fence(m, [[13, 57], [19, 57], [19, 62]]);
  m.rect(4, 67, 12, 5, DIRT);
  m.rect(2, 66, 2, 6, RIVER); // the millrace
  mark(m, 'mill_floor', 8, 62);
  mark(m, 'mill_yard', 16, 62);
  mark(m, 'sluice_wheel', 8, 70);
  mark(m, 'millrace', 5, 70);
  mark(m, 'sluice_grate', 4, 67);

  // The Crooked Pike: the bar and the back room.
  house(m, { x: 36, y: 57, w: 11, h: 8, floor: FLOOR, walls: 'timber', roof: 'moss', door: 'pike_door', doors: [[36, 61]],
    front: ['timber_window', 'timber_brace', 'timber_flowers', 'timber_wall'],
    extras: [['chimney', 3, 4], ['chimney', 9, 3], ['patched', 6, 4], ['skylight', 5, 5]],
  });
  m.rect(43, 58, 1, 6, wall('timber_wall')).set(43, 62, wall('pike_door'));
  mark(m, 'pike_bar', 40, 61);
  mark(m, 'pike_backroom', 45, 60);
  mark(m, 'pike_window', 42, 63);
  // Seats of their own for the regulars, so nobody at the bar is boxed in and the way from door to back room stays clear.
  mark(m, 'pike_corner', 38, 61);
  mark(m, 'pike_table', 39, 61);
  mark(m, 'pike_settle', 41, 63);
  mark(m, 'pike_end', 41, 61);

  // Low Town (M2): Tully House with its window lamp, the Hollis carters' yard.
  house(m, { x: 50, y: 58, w: 7, h: 7, floor: FLOOR, walls: 'timber', roof: 'moss', door: 'timber_door', doors: [[53, 64]],
    front: ['timber_flowers', 'timber_brace', 'timber_wall', 'timber_flowers', 'timber_brace'],
    extras: [['chimney', 1, 3], ['patched', 4, 4]],
  });
  mark(m, 'tully_house', 53, 61);
  mark(m, 'tully_window', 54, 65);
  m.rect(57, 58, 7, 8, DIRT);
  fence(m, [[57, 57], [64, 57], [64, 65]]);
  mark(m, 'hollis_yard', 60, 61);
  m.rect(34, 56, 16, 1, COBBLE); // a back lane behind the Pike, to Tully House
  m.rect(49, 56, 1, 2, COBBLE);

  // The Chapel of Still Water, east of the square, with its loft (floor 1), yard and steps.
  house(m, { x: 50, y: 35, w: 9, h: 8, floor: FLOOR, walls: 'stone', roof: 'slate', door: 'chapel_door', doors: [[54, 42]], upper: [1],
    front: ['stone_lancet', 'stone_wall'],
    extras: [['patched', 2, 4], ['patched', 6, 3]],
  });
  stairs(m, 'chapel_stairs', 0, [51, 36], [51, 37]);
  m.rect(48, 43, 13, 3, DIRT); // the chapel yard
  m.rect(54, 46, 1, 1, COBBLE);
  mark(m, 'chapel', 54, 39);
  mark(m, 'chapel_loft', 56, 38, 1);
  mark(m, 'chapel_steps', 56, 43); // beside the door, not in front of it: one standing here must not block it
  mark(m, 'chapel_yard', 51, 44);

  // Rookery Hill, the high ground north of the weir road: a fenced field reached by a path and a gate,
  // three tiles wide: whoever stands on the gate's mark must not shut everyone else out of the hill.
  m.rect(64, 22, 17, 21, FIELD).rect(71, 43, 3, 1, DIRT);
  fence(m, [[70, 43], [63, 43], [63, 21], [81, 21], [81, 43], [74, 43]], [[81, 30]]); // the milestone stands in the gap
  m.set(70, 43, out('fence_end_e')).set(74, 43, out('fence_end_w')).set(81, 30, out('milestone'));
  m.rect(72, 44, 1, 3, DIRT); // the Rookery path, up from the weir road
  mark(m, 'rookery_path', 72, 45);
  mark(m, 'hill_gate', 72, 42);
  mark(m, 'rookery_hill', 72, 30);

  // The Old Bridge's middle, and the ferry: the landing on the north bank and Gideon's hut.
  mark(m, 'bridge_mid', 48, 73);
  mark(m, 'bridge_cart', 51, 71); // where the Hollis cart waits once S4 is mended
  m.rect(62, 69, 6, 2, PLANKS).rect(62, 71, 6, 1, out('planks_edge')); // the landing stage
  house(m, { x: 66, y: 62, w: 6, h: 6, floor: FLOOR, walls: 'timber', roof: 'moss', door: 'timber_door', doors: [[66, 65]],
    front: ['timber_wall', 'timber_window'],
    extras: [['chimney', 4, 2]],
  });
  mark(m, 'ferry_landing', 64, 70);
  mark(m, 'ferry_hut', 68, 64);

  // The Weir Road: the milestone, the warden's lodge, the weir and its spillway (north edge).
  mark(m, 'weir_milestone', 83, 30);
  house(m, { x: 75, y: 11, w: 7, h: 6, floor: FLOOR, walls: 'stone', roof: 'warm', door: 'stone_door', doors: [[81, 14]],
    front: ['stone_wall', 'stone_window'],
    extras: [['chimney', 1, 2], ['patched', 4, 3]],
  });
  mark(m, 'warden_lodge', 78, 14);
  m.rect(82, 2, 3, 6, COBBLE);
  m.rect(86, 6, 4, 2, out('weir_stone')).rect(86, 8, 4, 2, out('weir_foam'));
  // The weir through the day: the stone weeps at eight, and the spillway breaks at six (secrets weir_crack and breach_seen).
  const change = (id: string, tile: Parameters<typeof out>[0], x: number, y: number, width: number, height: number, props: Record<string, unknown>) => {
    const was = m.get(x, y);
    m.set(x, y, out(tile));
    const gid = m.get(x, y); // the map knows the tile's global ID
    m.set(x, y, was);
    m.place({ id: `weir_${id}`, type: 'calder_change', x, y, props: { tile: gid, width, height, ...props } });
  };
  // Where the stone weeps follows the secret (R33): in the weir, or in its old footing in the bank by the lodge.
  m.set(78, 6, out('footing_1')).set(79, 6, out('footing_1')).set(80, 6, out('footing_2'));
  change('weeps', 'weir_wet', 87, 6, 1, 2, { from: '08:00', to: '09:00', secret: 'weir_crack', variant: 'A' });
  change('weeps_b', 'footing_wet', 79, 6, 1, 1, { from: '08:00', to: '09:00', secret: 'weir_crack', variant: 'B' });
  change('breach', 'weir_gap', 87, 6, 2, 4, { from: '18:00', sound: 'water_rise' });
  change('breach_w', 'weir_broken_l', 86, 6, 1, 2, { from: '18:00' });
  change('breach_e', 'weir_broken_r', 89, 6, 1, 2, { from: '18:00' });
  change('rubble_1', 'weir_rubble', 86, 9, 1, 1, { from: '18:00' });
  change('rubble_2', 'weir_rubble', 88, 10, 1, 1, { from: '18:00' });
  change('foam', 'weir_foam', 86, 10, 2, 3, { from: '18:00' });
  change('foam_e', 'weir_foam', 89, 10, 1, 3, { from: '18:00' });
  change('foam_m', 'weir_foam', 88, 11, 1, 2, { from: '18:00' });
  mark(m, 'weir_bank', 84, 9);
  mark(m, 'bank_by_the_lodge', 79, 8); // the crack's other place
  mark(m, 'spillway', 84, 3);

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
  // M2 secrets.
  listen('listen_quarrel', 'quarrel', 39, 33, 5);
  listen('listen_elias_letter', 'elias_letter', 39, 38, 3);
  listen('listen_ned_bribed', 'ned_bribed', 83, 30, 5);
  listen('listen_weir_crack_a', 'weir_crack', 84, 6, 3, 0, 'A'); // the east end of the bank, by the weir stone
  listen('listen_weir_crack_b', 'weir_crack', 79, 8, 3, 0, 'B'); // the west end, at the old footing by the lodge
  listen('listen_dead_letter_a', 'dead_letter', 43, 53, 3, 0, 'A');
  listen('listen_dead_letter_b', 'dead_letter', 68, 64, 3, 0, 'B');
  listen('listen_cat_in_loft', 'cat_in_loft', 56, 38, 3, 1);
  // M3 secrets.
  listen('listen_bram_ring', 'bram_ring', 60, 61, 5);
  listen('listen_bess_truth', 'bess_truth', 54, 39, 5);
  listen('listen_breach_seen', 'breach_seen', 84, 3, 3);
  listen('listen_pip_fall', 'pip_fall', 51, 44, 5);
  listen('listen_elias_jams', 'elias_jams', 32, 38, 3, 2);
  listen('listen_toy_boat', 'toy_boat', 4, 67, 3);
  listen('listen_rhyme_letter', 'rhyme_letter', 48, 73, 5);
  listen('listen_rhyme_twins', 'rhyme_twins', 64, 70, 5);
  listen('listen_rhyme_weir', 'rhyme_weir', 32, 66, 5);
  listen('listen_rhyme_bell', 'rhyme_bell', 34, 50, 5);
  listen('listen_rhyme_clock', 'rhyme_clock', 72, 45, 5);

  // The flood (R3): three waves over Low Town, nearest the river first. Walls and the river stay as they are.
  for (const [wave, y, h] of [
    [1, 66, 6],
    [2, 60, 6],
    [3, 55, 5],
  ] as const)
    m.place({ id: `flood_${wave}`, type: 'calder_flood', x: -LAND.west, y, props: { wave, width: LAND.west + 86, height: h, tile: FLOOD_WATER } });

  // Trees along the edges of town.
  for (const [x, y] of [
    [3, 30],
    [6, 34],
    [16, 24],
    [45, 26],
    [48, 40],
    [24, 58],
    [52, 56],
  ] as const)
    m.set(x, y, TREE);

  // The Old Bridge over the river, south from Low Lane (Low Town is painted in M2).
  m.rect(47, 69, 3, 3, COBBLE).rect(48, 72, 1, 4, PLANKS).rect(47, 72, 1, 4, out('planks_rail_w')).rect(49, 72, 1, 4, out('planks_rail_e'));

  rooms(m, FLOOR);
  streets(m, { grass: GRASS, tree: TREE });
  const plain = { grass: GRASS, dirt: DIRT, cobble: COBBLE, river: RIVER };
  wear(m, plain);
  surrounds(map, TOWN, { grass: GRASS, tree: TREE, field: FIELD, river: RIVER });
  wear(map, plain, (x, y) => x < LAND.west || y < LAND.north || y >= LAND.north + TOWN.height);
  return 'Built calder (M1: the western half).';
};
