import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NS, type Bot, choices, choose, put, talkTo, whereIs } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
type World = Parameters<typeof talkTo>[0];

const skip = async (world: World, time: string) => {
  const loop = world.server.modules.use('loop');
  if (loop.time() < time) world.command(`loop:skip ${time}`);
  await world.advance({ ticks: 2 });
};
const say = async (world: World, bot: Bot, time: string | null, npc: string, ...answers: string[]) => {
  if (time !== null) await skip(world, time);
  await world.advance({ seconds: 1 });
  await talkTo(world, bot, npc);
  for (const answer of answers) await choose(world, bot, answer);
  await bot.intent('dialogue:close', {});
};
const id = (bot: Bot) => bot.self().id as EntityId;
const mendUpTo = (world: World, n: number) => {
  for (let i = 1; i <= n; i++) world.command(`loop:mend s${i}`);
};
/** Waits (up to `seconds`) until a townsperson stands within `range` tiles of a place mark. */
const arrives = async (world: World, npc: string, place: string, seconds: number, range = 2) => {
  const p = world.server.modules.use('schedule').place(place)!;
  for (let s = 0; s < seconds; s++) {
    const at = whereIs(world, npc);
    if (at !== undefined && at.floor === p.floor && Math.max(Math.abs(at.x - p.x), Math.abs(at.y - p.y)) <= range) return true;
    await world.advance({ seconds: 1 });
  }
  return false;
};

/** S7 with one waker who already knows Wren leaves (from an earlier loop or the board). */
export const playS7 = async (world: World, alice: Bot) => {
  const flags = world.server.modules.use('flags');
  flags.set(id(alice), 'memory.quarrel', 2);
  flags.set(id(alice), 'memory.wren_leaves', 2);
  await say(world, alice, '06:35', 'tamsin', 'Elias and Wren again?', 'really fighting about');
  await say(world, alice, '15:05', 'wren', 'Where are you going?');
  await say(world, alice, '17:35', 'tamsin', 'Has Wren left anything', );
  await say(world, alice, null, 'tamsin', 'Wren left you a note');
  expect(flags.get(id(alice), 'today.has_note')).toBe(1);
  await say(world, alice, '18:35', 'wren', 'He should hear it from you');
  expect(await arrives(world, 'wren', 'workshop', 40, 3)).toBe(true);
  await say(world, alice, null, 'elias', 'Read it with her');
};

// ---------- #43 ----------
scenario('S7: with S1-S6 mended, one waker brings Wren home and Elias reads her note: mended', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  mendUpTo(world, 6);
  await playS7(world, alice);
  expect(loop.isMended('s7')).toBe(true);
  expect(flags.get(id(alice), 'deed.s7')).toBe(1);
  expect(loop.memory(id(alice), 'elias_jams')).toBe(2);
});

scenario('S7 is closed until S1-S6 are mended (R26)', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  mendUpTo(world, 5);
  flags.set(id(alice), 'memory.quarrel', 2);
  await skip(world, '06:35');
  await talkTo(world, alice, 'tamsin');
  expect(choices(alice).some((c) => c.includes('Elias and Wren'))).toBe(false);
});

scenario('S7 mended: Wren goes home to the workshop at half past six and does not leave at 19:05', async (t) => {
  const world = await t.startGame(game);
  await world.bot('alice');
  world.command('loop:mend s7');
  await skip(world, '18:25');
  expect(await arrives(world, 'wren', 'workshop', 60, 3)).toBe(true);
  await skip(world, '19:10');
  await world.advance({ seconds: 3 });
  expect(whereIs(world, 'wren')).toBeDefined();
  void NS;
  void put;
});

// ---------- #44 ----------
scenario('R29: Pryce needs the false date to be warned, Hal does not; the warned walk up the hill at seven', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  mendUpTo(world, 5);
  await say(world, alice, '07:05', 'hal', 'Go up Rookery Hill');
  expect(loop.warned()).toEqual(['hal']);
  await say(world, alice, '08:05', 'pryce', 'Go up Rookery Hill');
  expect(loop.warned()).toEqual(['hal']);
  flags.set(id(alice), 'memory.false_date', 2);
  await say(world, alice, null, 'pryce', 'Go up Rookery Hill');
  expect(loop.warned()).toEqual(['hal', 'pryce']);
  // Not mended yet: Pip will not go (S6), and nobody is warned after seven.
  await say(world, alice, '18:40', 'pip', 'Go up Rookery Hill');
  expect(loop.warned()).not.toContain('pip');
  await skip(world, '18:55');
  expect(await arrives(world, 'hal', 'rookery_hill', 5, 2)).toBe(false);
  await skip(world, '19:00');
  expect(await arrives(world, 'hal', 'rookery_hill', 60, 3)).toBe(true);
  expect(await arrives(world, 'pryce', 'rookery_hill', 60, 3)).toBe(true);
});

scenario('R29: with S6 mended the warned leave at 18:45; warnings are closed at seven; the reset clears them', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const alice = await world.bot('alice');
  mendUpTo(world, 6);
  await say(world, alice, '10:05', 'pip', 'Go up Rookery Hill');
  expect(loop.warned()).toEqual(['pip']);
  await skip(world, '18:45');
  expect(await arrives(world, 'pip', 'rookery_hill', 60, 3)).toBe(true);
  await skip(world, '19:01');
  expect(loop.warn('hal')).toBe(false);
  world.command('loop:reset');
  await world.advance({ seconds: 2 });
  expect(loop.warned()).toEqual([]);
});
