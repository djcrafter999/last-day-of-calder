import { fileURLToPath } from 'node:url';
import { scenario } from '@flagstone-engine/testkit';
import { beforeAll, expect, test } from 'vitest';
import { IdleLine } from '../modules/schedule/shared.ts';
import { put } from './helpers.ts';
import { type TownMap, loadTown } from './town-map.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

const NEAR = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy] as const));
const ROOF = 3;

let town: TownMap;
beforeAll(() => {
  town = loadTown('calder');
});

// #105: a roof covers rooms, never a door, a street or somebody in front of a wall.
test('roofs: every one is over a building, and no door or walkable street is under one', () => {
  const doors = town.cells(0).filter((c) => town.tags(c.x, c.y, 0).includes('door'));
  expect(doors.length).toBeGreaterThanOrEqual(11);
  for (const d of doors) {
    if (d.x === 43 && d.y === 62) continue; // the door inside the Pike, between the bar and the back room
    for (const f of [1, 2, ROOF]) expect(town.covered(d.x, d.y, f), `door ${d.x},${d.y} floor ${f}`).toBe(false);
  }
  // From the street, walk everywhere without going through a door: none of those tiles is covered,
  // and neither is the tile above, where a person's head and name are drawn.
  const outside = town.reach({ x: 32, y: 48, floor: 0 }, (x, y) => !town.tags(x, y, 0).includes('door'));
  expect(outside.size).toBeGreaterThan(3000);
  const hidden = [...outside.keys()].map(town.at).filter((c) => [1, 2, ROOF].some((f) => town.covered(c.x, c.y, f) || (c.y > 0 && town.covered(c.x, c.y - 1, f))));
  expect(hidden).toEqual([]);
});

test('roofs: every room has one, so it lifts for whoever is inside', () => {
  const marks = town.marks.filter((m) => ['inn_hall', 'inn_rooms', 'workshop', 'guild_hall', 'guild_office', 'post_office', 'mill_floor', 'pike_bar', 'pike_backroom', 'tully_house', 'chapel', 'chapel_loft', 'ferry_hut', 'warden_lodge', 'tower_base', 'belfry'].includes(m.place));
  expect(marks).toHaveLength(16);
  for (const m of marks) expect(town.covered(m.x, m.y, ROOF), m.place).toBe(true);
});

// #105: furniture, stalls and trees stand clear of where people go.
/** Things that were on the map before the art, beside the marks they are named for. */
const KNOWN = new Set(['35,51,0', '27,53,0', '29,53,0', '41,31,0', '31,39,2']);

test('props: none stands on a mark, beside one, or in a doorway', () => {
  const blocked = (x: number, y: number, floor: number) => !town.open(x, y, floor) && town.open(x, y, floor, true) && !KNOWN.has(`${x},${y},${floor}`);
  const bad: string[] = [];
  for (const m of town.marks) for (const [dx, dy] of NEAR) if (blocked(m.x + dx, m.y + dy, m.floor)) bad.push(`${m.place}: ${m.x + dx},${m.y + dy}`);
  for (const d of town.cells(0).filter((c) => town.tags(c.x, c.y, 0).includes('door')))
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0], [0, 0]] as const) if (blocked(d.x + dx, d.y + dy, 0)) bad.push(`door ${d.x},${d.y}: ${d.x + dx},${d.y + dy}`);
  expect(bad).toEqual([]);
});

test('props: every walk between two marks is as short as it would be without them', () => {
  const longer: string[] = [];
  for (const from of town.marks) {
    const now = town.reach(from);
    const bare = town.reach(from, undefined, true);
    for (const to of town.marks) {
      const k = town.key(to.x, to.y, to.floor);
      if (!now.has(k)) longer.push(`${from.place} to ${to.place}: no way`);
      else if (now.get(k) !== bare.get(k)) longer.push(`${from.place} to ${to.place}: ${bare.get(k)} to ${now.get(k)}`);
    }
  }
  expect(longer).toEqual([]);
});

scenario('idle lines: a player outside sees none from under a roof, and those outdoors are drawn above the roofs', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  const bob = await world.bot('bob');
  const seen = (bot: typeof alice) => bot.events().filter((e) => e.name === IdleLine.name).map((e) => e.data as { text: string; floor: number });
  await put(world, alice, 39, 39); // outside the workshop; Wren and Elias are in it at six
  await put(world, bob, 39, 34); // in it
  await world.advance({ seconds: 5 });
  expect(seen(alice)).toEqual([]);
  expect(seen(bob).map((l) => l.floor)).toContain(0);
  await put(world, alice, 52, 45); // the chapel yard, where Pip is
  await world.advance({ seconds: 15 });
  expect(seen(alice).map((l) => l.floor)).toEqual([ROOF]);
});
