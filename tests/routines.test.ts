import { fileURLToPath } from 'node:url';
import type { EntityId } from '@flagstone-engine/schema';
import { Position } from '@flagstone-engine/sim';
import { type TestWorld, scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import type {} from '../modules/loop/shared.ts';
import type {} from '../modules/schedule/shared.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const NS = 'last-day-of-calder:';
const M1 = ['tamsin', 'elias', 'hal', 'pryce', 'ada', 'moll', 'sedge'];

type World = TestWorld;

const where = (world: World, npc: string) => {
  const e = world.server.modules.use('schedule').entity(npc);
  return e === undefined ? undefined : world.instance(`${NS}calder`)?.entities.get(e as EntityId, Position);
};
const at = (world: World, npc: string, place: string) => {
  const p = where(world, npc);
  const m = world.server.modules.use('schedule').place(place);
  return p !== undefined && m !== undefined && p.floor === m.floor && Math.max(Math.abs(p.x - m.x), Math.abs(p.y - m.y)) <= 1;
};

scenario('R11: Hal leaves for the mill yard at seven and arrives', async (t) => {
  const world = await t.startGame(game);
  await world.advance({ seconds: 2 });
  world.command('loop:skip 06:58');
  await world.advance({ seconds: 2 });
  expect(at(world, 'hal', 'mill_floor')).toBe(true);
  await world.advance({ seconds: 6 }); // 07:01
  expect(at(world, 'hal', 'mill_floor')).toBe(false);
  await world.advance({ seconds: 20 }); // 07:11
  expect(at(world, 'hal', 'mill_yard')).toBe(true);
});

scenario('R13: after a reset and a skip to 07:10, and after a restart, townsfolk are where their routines say', async (t) => {
  const world = await t.startGame(game);
  await world.advance({ seconds: 2 });
  world.command('loop:reset');
  world.command('loop:skip 07:10');
  await world.advance({ seconds: 2 });
  expect(at(world, 'hal', 'mill_yard')).toBe(true);
  expect(at(world, 'elias', 'belfry')).toBe(true);
  await world.restart();
  await world.advance({ seconds: 2 });
  expect(at(world, 'hal', 'mill_yard')).toBe(true);
  expect(at(world, 'elias', 'belfry')).toBe(true);
});

scenario('R14: a townsperson routed into the inn walks in through its door', async (t) => {
  const world = await t.startGame(game);
  await world.advance({ seconds: 2 });
  world.command('loop:skip 17:58'); // Ada goes from the post office to the inn hall at 18:00
  await world.advance({ seconds: 2 });
  expect(at(world, 'ada', 'post_office')).toBe(true);
  await world.advance({ seconds: 40 });
  expect(at(world, 'ada', 'inn_hall')).toBe(true);
});

scenario(
  'routines: every M1 townsperson reaches each stop before the next one starts',
  async (t) => {
    const world = await t.startGame(game);
    const loop = world.server.modules.use('loop');
    const schedule = world.server.modules.use('schedule');
    await world.advance({ seconds: 2 });
    const missed: string[] = [];
    for (let m = 6 * 60 + 2; m < 20 * 60; m += 1) {
      await world.advance({ seconds: 2 });
      const now = Math.floor(loop.minutes());
      for (const npc of M1) {
        const stop = schedule.stopAt(`${NS}${npc}`, now);
        const next = schedule.stopAt(`${NS}${npc}`, now + 1);
        if (stop?.place == null || next === undefined || next.at === stop.at) continue;
        if (!at(world, npc, stop.place)) missed.push(`${npc} not at ${stop.place} by ${loop.time()}`);
      }
    }
    expect(missed).toEqual([]);
  },
  120_000,
);
