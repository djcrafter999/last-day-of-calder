import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { goTo, whereIs } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
// Seeds whose roll for pryce_forgery is known: 3 gives A, 1 gives B.
const SEED_A = 3;
const SEED_B = 1;

const near = (p: { x: number; y: number; floor: number } | undefined, q: { x: number; y: number; floor: number }) =>
  p !== undefined && p.floor === q.floor && Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) <= 1;

scenario('R33: seed A puts the forgery in the guild office at 11:00; seed B in the Pike back room at 12:00; Pryce matches', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const schedule = world.server.modules.use('schedule');
  const office = schedule.place('guild_office')!;
  const back = schedule.place('pike_backroom')!;
  const alice = await world.bot('alice');
  const a = alice.self().id as EntityId;
  await world.advance({ seconds: 2 });

  // Cycle with seed A: the back room at 12:00 gives nothing; the office at 11:00 does.
  world.command(`loop:cycle new ${SEED_A}`);
  expect(loop.variant('pryce_forgery')).toBe('A');
  expect(loop.seed()).toBe(SEED_A);
  await world.advance({ ticks: 2 });
  world.command('loop:skip 11:20');
  await world.advance({ seconds: 2 });
  expect(near(whereIs(world, 'pryce'), office)).toBe(true);
  await goTo(world, alice, 'pike_backroom', -1, 0);
  world.command('loop:skip 12:05');
  await world.advance({ seconds: 2 });
  expect(near(whereIs(world, 'pryce'), back)).toBe(false);
  await world.advance({ seconds: 11 });
  expect(loop.memory(a, 'pryce_forgery')).toBe(0);

  // New Cycle with seed B: Pryce goes to the back room, and listening there works.
  world.command(`loop:cycle new ${SEED_B}`);
  expect(loop.variant('pryce_forgery')).toBe('B');
  expect(loop.state()).toMatchObject({ cycle: 3, loop: 1, mended: [] });
  await world.advance({ ticks: 2 });
  world.command('loop:skip 11:20');
  await world.advance({ seconds: 2 });
  expect(near(whereIs(world, 'pryce'), office)).toBe(false);
  world.command('loop:skip 12:00');
  await world.advance({ seconds: 2 });
  expect(near(whereIs(world, 'pryce'), back)).toBe(true);
  await goTo(world, alice, 'pike_backroom', -1, 0);
  await world.advance({ seconds: 11 });
  expect(loop.memory(a, 'pryce_forgery')).toBe(2);
});

scenario('R33: the seed and variants survive a restart; a new Cycle clears the mended set and the board', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  await world.advance({ seconds: 1 });
  world.command(`loop:cycle new ${SEED_B}`);
  world.command('loop:mend s1');
  await world.restart();
  await world.advance({ seconds: 1 });
  const after = world.server.modules.use('loop');
  expect(after.seed()).toBe(SEED_B);
  expect(after.variant('pryce_forgery')).toBe('B');
  expect(after.isMended('s1')).toBe(true);
  world.command(`loop:cycle new ${SEED_A}`);
  expect(after.isMended('s1')).toBe(false);
  expect(after.variant('pryce_forgery')).toBe('A');
  expect(Object.keys(after.board())).toEqual([]);
  void loop;
});
