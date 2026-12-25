import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { type Bot, SEED_ALL_A, SEED_ALL_B, choose, put, talkTo } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
type World = Parameters<typeof put>[0];

/** Stands a bot in a listen area for 11 real seconds at a time, and checks the memory. */
const overhear = async (world: World, bot: Bot, secret: string, time: string, x: number, y: number, floor = 0) => {
  world.command(`loop:skip ${time}`);
  await put(world, bot, x, y, floor);
  await world.advance({ seconds: 11 });
  expect(world.server.modules.use('loop').memory(bot.self().id as EntityId, secret), secret).toBe(2);
};
/** Talks to a townsperson at a time and picks an answer; checks the memory. */
const ask = async (world: World, bot: Bot, secret: string, time: string, npc: string, answer: string) => {
  world.command(`loop:skip ${time}`);
  await world.advance({ seconds: 2 });
  await talkTo(world, bot, npc);
  await choose(world, bot, answer);
  await bot.intent('dialogue:close', {});
  expect(world.server.modules.use('loop').memory(bot.self().id as EntityId, secret), secret).toBe(2);
};

scenario(
  'M2 secrets: each is witnessed at its place and time (variant A)',
  async (t) => {
    const world = await t.startGame(game);
    await world.advance({ seconds: 1 });
    world.command(`loop:cycle new ${SEED_ALL_A}`);
    const alice = await world.bot('alice');
    await world.advance({ seconds: 1 });
    await overhear(world, alice, 'quarrel', '06:05', 71, 65);
    await overhear(world, alice, 'elias_letter', '06:35', 71, 70);
    await overhear(world, alice, 'weir_crack', '08:10', 116, 38);
    await overhear(world, alice, 'ned_bribed', '09:05', 115, 62);
    await ask(world, alice, 'tobin_last_crossing', '09:10', 'gideon', 'Tobin Tully');
    await ask(world, alice, 'maren_waits', '09:40', 'maren', 'Who is the lamp for?');
    await ask(world, alice, 'elias_measures', '10:40', 'elias', 'What are you measuring?');
    await ask(world, alice, 'osric_watch', '11:32', 'osric', 'What are you watching');
    await overhear(world, alice, 'cat_in_loft', '14:05', 88, 70, 1);
    await overhear(world, alice, 'dead_letter', '15:05', 75, 85);
    await ask(world, alice, 'wren_glass', '15:20', 'wren', 'Where are you going?');
    await ask(world, alice, 'wren_leaves', '18:40', 'wren', 'without a goodbye');
  },
  120_000,
);

scenario('M2 secrets: the B places of dead_letter and weir_crack', async (t) => {
  const world = await t.startGame(game);
  await world.advance({ seconds: 1 });
  world.command(`loop:cycle new ${SEED_ALL_B}`);
  const alice = await world.bot('alice');
  await world.advance({ seconds: 1 });
  await overhear(world, alice, 'weir_crack', '08:10', 111, 40);
  await overhear(world, alice, 'dead_letter', '10:05', 100, 96);
});
