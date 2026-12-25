import type { MapBuilder } from '@flagstone-engine/schema';
import { OUTDOORS } from './tiles/outdoors.ts';
import { wear } from './lib/ground.ts';
import { stand } from './lib/props.ts';

/**
 * Builds Calder Mere (docs/content.md, Maps): Rookery Hill as an island
 * above the still lake where Low Town was, the morning after the ending.
 * The files in content/maps/calder_mere/ are this script's output:
 * change the script, delete content/maps/calder_mere/ and run
 *   npx flagstone map script map-scripts/calder_mere.ts
 *
 * The island is a disc of grass around (32, 32), with a dirt path ring
 * and the hill bench at the top (32, 27). The seven memorial stones stand
 * along the shore, one per sorrow, clockwise from the north-west.
 */

// Placeholder tileset (first global ID 1).
const GRASS = 1;
const DIRT = 2;
const WATER = 6;
const TREE = 7;

const CX = 32;
const CY = 32;
const R = 13;

/** The stones, one per sorrow (second_morning), with where each stands on the shore and the sign carved on it (an `objects` animation). */
export const STONES: [string, string, number, number, string][] = [
  ['stone_mill', 'The Mill', 22, 24, 'stone_wheel'],
  ['stone_letter', 'The Letter', 29, 20, 'stone_letter'],
  ['stone_lamp', 'The Lamp', 37, 20, 'stone_lamp'],
  ['stone_twins', 'The Twins', 43, 26, 'stone_hands'],
  ['stone_weir', 'The Weir', 44, 35, 'stone_weir'],
  ['stone_bell', 'The Bell', 38, 43, 'stone_bell'],
  ['stone_clock', 'The Clock', 26, 43, 'stone_clock'],
];

export default (b: MapBuilder): string => {
  const m = b.newMap('calder_mere', {
    width: 64,
    height: 64,
    floors: [0],
    tilesets: ['last-day-of-calder:town', 'last-day-of-calder:calder', 'last-day-of-calder:outdoors'],
    layers: [
      { id: 'ground', pass: 'ground' },
      { id: 'objects', pass: 'sorted' },
    ],
  });
  m.fill(WATER);
  const cells: { x: number; y: number }[] = [];
  const ring: { x: number; y: number }[] = [];
  for (let y = CY - R; y <= CY + R; y++)
    for (let x = CX - R; x <= CX + R; x++) {
      const d = Math.hypot(x - CX, y - CY);
      if (d <= R + 0.5) cells.push({ x, y });
      if (d >= 7.5 && d <= 8.5) ring.push({ x, y });
    }
  m.cells(cells, GRASS).cells(ring, DIRT);
  // The way up from the shore to the bench, and a few old trees on the crown.
  m.rect(CX, CY - 8, 1, 9, DIRT);
  for (const [x, y] of [
    [28, 30],
    [36, 30],
    [30, 36],
    [35, 37],
  ] as const)
    m.set(x, y, TREE);
  stand(m, 'outdoors', OUTDOORS, [
    ['oak_gold', 24, 34], ['oak', 39, 29], ['bush_berries', 25, 29], ['roses', 30, 26], ['roses', 34, 26], ['bush', 40, 38], ['tree_rust', 28, 40],
    ['reeds', 19, 29], ['reeds', 18, 33], ['reeds', 46, 31], ['reeds', 31, 46], ['reeds', 33, 46], ['lilies', 16, 30], ['lilies', 48, 28], ['lilies', 36, 48], ['lilies', 25, 16], ['lilies', 41, 17],
  ]);
  wear(m, { grass: GRASS, dirt: DIRT, cobble: -1, river: WATER });
  m.props({ properties: { music: 'last-day-of-calder:music_mere', lighting: { ambient: '#f4efe2' } } });

  // Where the ending (and every login while the town is sealed) arrives: below the bench (loop config mereSpawn).
  // Clear of the bench: the tile between Elias and Wren has one way out, and a crowd arriving would shut somebody in there.
  m.place({ id: 'start', type: 'spawn_point', x: CX, y: CY - 1 });
  // The hill bench, where Elias and Wren sit.
  m.place({
    id: 'hill_bench',
    type: 'calder_object',
    x: CX,
    y: CY - 5,
    props: { object: 'hill_bench', dialogue: 'last-day-of-calder:d_hill_bench', sprite: 'last-day-of-calder:objects', animation: 'bench', name: 'The hill bench' },
  });
  m.place({ id: 'elias_mere', type: 'npc_spawner', x: CX - 1, y: CY - 4, props: { npc: 'last-day-of-calder:elias_mere', count: 1, radius: 0 } });
  m.place({ id: 'wren_mere', type: 'npc_spawner', x: CX + 1, y: CY - 4, props: { npc: 'last-day-of-calder:wren_mere', count: 1, radius: 0 } });

  for (const [id, name, x, y, animation] of STONES)
    m.place({
      id,
      type: 'calder_object',
      x,
      y,
      props: { object: id, dialogue: `last-day-of-calder:d_${id}`, sprite: 'last-day-of-calder:objects', animation, name: `Memorial stone: ${name}` },
    });
  return 'Built calder_mere.';
};
