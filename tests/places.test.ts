import { fileURLToPath } from 'node:url';
import { type EntityId, tileProperties } from '@flagstone-engine/schema';
import { Blocker, Name, Position } from '@flagstone-engine/sim';
import { type TestWorld, scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NS, put } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const town = (world: TestWorld) => world.instance(`${NS}calder`)!;

scenario('#116: Biscuit sleeps in the chapel loft from two to three, where the listener is, and blocks nobody', async (t) => {
  const world = await t.startGame(game);
  await world.advance({ seconds: 1 });
  const loft = world.server.modules.use('schedule').place('chapel_loft')!;
  const cats = () => [...town(world).index.inArea(loft.floor, loft.x - 1, loft.y - 1, loft.x + 1, loft.y + 1)].filter((e) => town(world).entities.get(e as EntityId, Name)?.name === 'Biscuit') as EntityId[];
  const at = async (time: string) => {
    world.command(`loop:skip ${time}`);
    await world.advance({ seconds: 2 });
    return cats();
  };
  expect(await at('13:50')).toHaveLength(0);
  const [cat, ...more] = await at('14:05');
  expect(more).toHaveLength(0);
  expect(town(world).entities.has(cat!, Blocker)).toBe(false);
  const pos = town(world).entities.get(cat!, Position)!;
  const alice = await world.bot('alice');
  await put(world, alice, loft.x, loft.y, loft.floor);
  expect(await alice.moveTo(pos.x, pos.y, pos.floor)).toEqual({ ok: true });
  expect(alice.self()).toMatchObject({ x: pos.x, y: pos.y });
  expect(await at('15:01')).toHaveLength(0);
});

scenario('#117: the weir weeps from eight to nine and is broken from six until the reset; those near it hear it go', async (t) => {
  const world = await t.startGame(game);
  await world.advance({ seconds: 1 });
  const placed = world.server.modules.use('schedule');
  const spillway = placed.place('spillway')!;
  const square = placed.place('square')!;
  const [alice, bob] = await world.bots('alice', 'bob');
  await put(world, alice!, spillway.x, spillway.y + 1);
  await put(world, bob!, square.x, square.y);
  /** The tiles of the weir that differ from the map as drawn, and whether any of them lets somebody through. */
  const changed = () => town(world).tileOverrides();
  const at = async (time: string) => {
    world.command(`loop:skip ${time}`);
    await world.advance({ seconds: 2 });
    return changed();
  };
  const heard = (bot: typeof alice) => bot!.received.filter((m) => JSON.stringify(m).includes('water_rise')).length;
  expect(await at('07:50')).toEqual([]);
  expect((await at('08:05')).length).toBe(2);
  expect(await at('09:01')).toEqual([]);
  expect(await at('17:58')).toEqual([]);
  expect(heard(alice)).toBe(0);
  const broken = await at('18:01');
  expect(broken.length).toBeGreaterThan(10);
  for (const c of broken) {
    expect(Math.abs(c.x - spillway.x), 'in sight of the spillway').toBeLessThanOrEqual(6);
    expect(tileProperties(world.server.world.project, town(world).map, c.tile).blocksMove, `${c.x},${c.y}`).toBe(true);
  }
  expect(heard(alice)).toBe(1);
  expect(heard(bob)).toBe(0);
  expect(await at('19:30')).toEqual(broken);
  world.command('loop:reset');
  await world.advance({ seconds: 2 });
  expect(changed()).toEqual([]);
});
