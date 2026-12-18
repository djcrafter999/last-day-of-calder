import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NS, SEED_ALL_A, SEED_ALL_B, choices, choose, talkTo } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const S3 = `${NS}s3_widows_lamp`;
type World = Parameters<typeof talkTo>[0];
type Bot = Parameters<typeof talkTo>[1];

const say = async (world: World, bot: Bot, time: string, npc: string, ...answers: string[]) => {
  world.command(`loop:skip ${time}`);
  await world.advance({ seconds: 2 });
  await talkTo(world, bot, npc);
  for (const answer of answers) await choose(world, bot, answer);
  await bot.intent('dialogue:close', {});
};

scenario(
  'S3, variant A: Biscuit earns Ada\'s trust, Ada gives the letter after half past three, Maren reads it: mended',
  async (t) => {
    const world = await t.startGame(game);
    await world.advance({ seconds: 1 });
    world.command(`loop:cycle new ${SEED_ALL_A}`);
    const flags = world.server.modules.use('flags');
    const quests = world.server.modules.use('quests');
    const loop = world.server.modules.use('loop');
    const alice = await world.bot('alice');
    const a = alice.self().id as EntityId;
    await world.advance({ seconds: 1 });
    await say(world, alice, '09:40', 'maren', 'Who is the lamp for?', 'Let me look for word of him.');
    expect(quests.state(a, S3)).toBe('active');
    flags.set(a, 'memory.dead_letter', 2);
    flags.set(a, 'memory.cat_in_loft', 2);
    // Without Ada's trust, no letter.
    world.command('loop:skip 15:35');
    await world.advance({ seconds: 2 });
    await talkTo(world, alice, 'ada');
    expect(choices(alice).some((c) => c.includes('M. Tully'))).toBe(false);
    await alice.intent('dialogue:close', {});
    // Next loop: Biscuit first.
    world.command('loop:reset');
    await world.advance({ seconds: 2 });
    await say(world, alice, '09:40', 'maren', 'Who is the lamp for?', 'Let me look for word of him.');
    await say(world, alice, '14:10', 'ada', "I'll look for him.");
    await talkTo(world, alice, 'ada');
    await choose(world, alice, "Biscuit's asleep");
    await alice.intent('dialogue:close', {});
    expect(flags.get(a, 'today.ada_trust')).toBe(1);
    await say(world, alice, '15:35', 'ada', 'M. Tully');
    expect(flags.get(a, 'today.has_dead_letter')).toBe(1);
    await say(world, alice, '16:00', 'maren', 'I have a letter');
    await world.advance({ seconds: 1 });
    expect(quests.state(a, S3)).toBe('done');
    expect(loop.isMended('s3')).toBe(true);
    expect(flags.get(a, 'deed.s3')).toBe(1);
  },
  60_000,
);

scenario('S3, variant B: Gideon gives the letter from his lost box after half past ten', async (t) => {
  const world = await t.startGame(game);
  await world.advance({ seconds: 1 });
  world.command(`loop:cycle new ${SEED_ALL_B}`);
  const flags = world.server.modules.use('flags');
  const quests = world.server.modules.use('quests');
  const alice = await world.bot('alice');
  const a = alice.self().id as EntityId;
  await world.advance({ seconds: 1 });
  await say(world, alice, '09:00', 'gideon', 'Tobin Tully');
  await say(world, alice, '09:40', 'maren', 'Who is the lamp for?', 'Let me look for word of him.');
  flags.set(a, 'memory.dead_letter', 2);
  await say(world, alice, '10:32', 'gideon', 'lost box');
  expect(flags.get(a, 'today.has_dead_letter')).toBe(1);
  await say(world, alice, '12:40', 'maren', 'I have a letter');
  await world.advance({ seconds: 1 });
  expect(quests.state(a, S3)).toBe('done');
});
