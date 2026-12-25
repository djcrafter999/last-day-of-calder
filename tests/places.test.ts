import { fileURLToPath } from 'node:url';
import { type EntityId, tileProperties } from '@flagstone-engine/schema';
import { Blocker, Name, Position } from '@flagstone-engine/sim';
import { type TestWorld, scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NS, SEED_ALL_A, SEED_ALL_B, put } from './helpers.ts';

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

scenario("R33, #133: the crack weeps where this Cycle's secret is and nowhere else, and the board names that place", async (t) => {
  const world = await t.startGame(game);
  await world.advance({ seconds: 1 });
  const loop = world.server.modules.use('loop');
  const alice = await world.bot('alice');
  const a = alice.self().id as EntityId;
  const cases = [
    { seed: SEED_ALL_B, place: 'bank_by_the_lodge', stand: [111, 40], weeps: ['111,38'], other: [116, 38] },
    { seed: SEED_ALL_A, place: 'weir_bank', stand: [116, 38], weeps: ['119,38', '119,39'], other: [111, 40] },
  ] as const;
  for (const c of cases) {
    world.command(`loop:cycle new ${c.seed}`);
    await world.advance({ seconds: 1 });
    expect(town(world).tileOverrides()).toEqual([]);
    world.command('loop:skip 08:02');
    await world.advance({ seconds: 2 });
    expect(town(world).tileOverrides().map((o) => `${o.x},${o.y}`).sort(), c.place).toEqual(c.weeps);
    // Beside the dry place nothing is learned; beside the wet one it is.
    await put(world, alice, c.other[0], c.other[1]);
    await world.advance({ seconds: 12 });
    expect(loop.memory(a, 'weir_crack')).toBe(0);
    await put(world, alice, c.stand[0], c.stand[1]);
    await world.advance({ seconds: 12 });
    expect(loop.memory(a, 'weir_crack')).toBe(2);
    await put(world, alice, 45, 82);
    expect(await alice.intent('loop:board', {})).toEqual({ ok: true });
    await world.advance({ ticks: 2 });
    const board = alice.events().findLast((e) => e.name === 'loop:board')?.data as { pins: { secret: string; place: string }[] };
    expect(board.pins.find((p) => p.secret === 'weir_crack')?.place).toBe(c.place);
    world.command('loop:skip 09:01');
    await world.advance({ seconds: 2 });
    expect(town(world).tileOverrides()).toEqual([]);
  }
});
