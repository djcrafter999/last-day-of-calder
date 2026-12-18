import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NS, choices, choose, talkTo } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
type World = Parameters<typeof talkTo>[0];
type Bot = Parameters<typeof talkTo>[1];
const say = async (world: World, bot: Bot, time: string | null, npc: string, ...answers: string[]) => {
  if (time !== null) world.command(`loop:skip ${time}`);
  await world.advance({ seconds: 2 });
  await talkTo(world, bot, npc);
  for (const answer of answers) await choose(world, bot, answer);
  await bot.intent('dialogue:close', {});
};

scenario("Biscuit and Moll's Wager give Ada's trust and Moll's favour, gone after the reset; a wrong answer ends the wager", async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const quests = world.server.modules.use('quests');
  const [alice, bob] = await world.bots('alice', 'bob');
  const a = alice!.self().id as EntityId;
  const b = bob!.self().id as EntityId;
  flags.set(a, 'memory.weir_crack', 2);
  flags.set(b, 'memory.weir_crack', 2);
  // The wager: Alice answers right, Bob wrong.
  await say(world, alice!, '11:05', 'moll', "I'll take that bet.", 'The weir.');
  expect(flags.get(a, 'today.moll_favour')).toBe(1);
  expect(flags.get(a, 'memory.sedge_wager')).toBe(2);
  expect(quests.state(a, `${NS}side_pikes_wager`)).toBe('done');
  await say(world, bob!, null, 'moll', "I'll take that bet.", 'The mill.');
  await talkTo(world, bob!, 'moll');
  expect(choices(bob!).some((c) => c.includes('riddle again'))).toBe(false);
  await bob!.intent('dialogue:close', {});
  expect(flags.get(b, 'today.moll_favour')).toBe(0);
  // Biscuit: found in the loft, told to Ada before four.
  flags.set(a, 'memory.cat_in_loft', 2);
  await say(world, alice!, '14:10', 'ada', "I'll look for him.");
  await say(world, alice!, null, 'ada', "Biscuit's asleep");
  expect(flags.get(a, 'today.ada_trust')).toBe(1);
  // The reset takes both away.
  world.command('loop:reset');
  await world.advance({ seconds: 2 });
  expect(flags.get(a, 'today.ada_trust')).toBe(0);
  expect(flags.get(a, 'today.moll_favour')).toBe(0);
  expect(flags.get(b, 'today.wager_lost')).toBe(0);
});

scenario('The Alto Line: Lettice asks at the post office, Moll has the sheets, Lettice gets them at the chapel; hymn_sheet witnessed', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  const a = alice.self().id as EntityId;
  await say(world, alice, '13:05', 'lettice', "I'll fetch them");
  await say(world, alice, null, 'moll', 'hymn sheets came here');
  await say(world, alice, '13:40', 'lettice', 'Here are your hymn sheets.');
  expect(flags.get(a, 'today.lettice_trust')).toBe(1);
  expect(flags.get(a, 'memory.hymn_sheet')).toBe(2);
});
