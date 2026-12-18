import { fileURLToPath } from 'node:url';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import type {} from '../modules/schedule/shared.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

scenario('map: a player climbs from the inn to the belfry by the stairs', async (t) => {
  const world = await t.startGame(game);
  const schedule = world.server.modules.use('schedule');
  const belfry = schedule.place('belfry');
  expect(belfry).toEqual({ x: 32, y: 38, floor: 2 });
  const alice = await world.bot('alice');
  await alice.intent('core:moveTo', { x: 32, y: 38, floor: 2 });
  await alice.waitFor(() => alice.self().x === 32 && alice.self().y === 38 && alice.self().floor === 2, {
    what: 'the belfry',
    timeoutTicks: 2000,
  });
});

scenario('map: a player walks from the square to the mill yard in under 10 real seconds', async (t) => {
  const world = await t.startGame(game);
  const schedule = world.server.modules.use('schedule');
  const square = schedule.place('square');
  const yard = schedule.place('mill_yard');
  if (square === undefined || yard === undefined) throw new Error('marks missing');
  const alice = await world.bot('alice');
  expect(await alice.moveTo(square.x, square.y)).toEqual({ ok: true });
  const start = world.server.world.tick;
  expect(await alice.moveTo(yard.x, yard.y)).toEqual({ ok: true });
  const seconds = (world.server.world.tick - start) / world.server.world.tickRate;
  expect(seconds).toBeLessThan(10);
});

scenario('map: a player walks from the square to the weir in 20-25 real seconds', async (t) => {
  const world = await t.startGame(game);
  const schedule = world.server.modules.use('schedule');
  const square = schedule.place('square');
  const weir = schedule.place('weir_bank');
  if (square === undefined || weir === undefined) throw new Error('marks missing');
  const alice = await world.bot('alice');
  expect(await alice.moveTo(square.x, square.y)).toEqual({ ok: true });
  const start = world.server.world.tick;
  expect(await alice.moveTo(weir.x, weir.y)).toEqual({ ok: true });
  const seconds = (world.server.world.tick - start) / world.server.world.tickRate;
  expect(seconds).toBeGreaterThanOrEqual(20);
  expect(seconds).toBeLessThanOrEqual(25);
});

scenario('map: a player walks from the square to the hill gate in 10-13 real seconds, and up to the chapel loft by its stairs', async (t) => {
  const world = await t.startGame(game);
  const schedule = world.server.modules.use('schedule');
  const square = schedule.place('square')!;
  const gate = schedule.place('hill_gate')!;
  const loft = schedule.place('chapel_loft')!;
  const alice = await world.bot('alice');
  expect(await alice.moveTo(square.x, square.y)).toEqual({ ok: true });
  const start = world.server.world.tick;
  expect(await alice.moveTo(gate.x, gate.y)).toEqual({ ok: true });
  const seconds = (world.server.world.tick - start) / world.server.world.tickRate;
  expect(seconds).toBeGreaterThanOrEqual(10);
  expect(seconds).toBeLessThanOrEqual(13);
  expect(await alice.moveTo(loft.x - 1, loft.y, loft.floor)).toEqual({ ok: true });
  expect(alice.self().floor).toBe(1);
});
