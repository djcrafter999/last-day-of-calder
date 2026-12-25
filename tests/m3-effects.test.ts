import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { LightSource } from '@flagstone-engine/lighting/shared';
import { MARK_LIGHT } from '../modules/loop/shared.ts';
import { expect } from 'vitest';
import { type Bot, choose, put, talkTo, whereIs } from './helpers.ts';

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
const sounds = (bot: Bot) =>
  bot
    .events()
    .filter((e) => e.name === 'audio:play')
    .map((e) => (e.data as { id: string }).id.replace('last-day-of-calder:', ''));
const lastJournal = (bot: Bot) =>
  bot
    .events()
    .filter((e) => e.name === 'loop:journal')
    .map((e) => e.data as { today: string[]; deeds: string[]; titles: string[] })
    .at(-1);
/** Waits (up to `seconds`) until a townsperson stands within 2 tiles of a place mark. */
const arrives = async (world: World, npc: string, place: string, seconds: number) => {
  const p = world.server.modules.use('schedule').place(place)!;
  for (let s = 0; s < seconds; s++) {
    const at = whereIs(world, npc);
    if (at !== undefined && at.floor === p.floor && Math.max(Math.abs(at.x - p.x), Math.abs(at.y - p.y)) <= 2) return true;
    await world.advance({ seconds: 1 });
  }
  return false;
};

// ---------- #37 ----------
scenario("Pip's Boat and the Alto Line set pip_trust and lettice_trust; the reset clears both", async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  await skip(world, '08:05');
  await put(world, alice, 38, 102);
  await say(world, alice, null, 'pip', "I'll find your boat.");
  await skip(world, '08:31');
  await put(world, alice, 36, 98);
  await world.advance({ seconds: 11 });
  await say(world, alice, null, 'pip', "Here's your boat");
  await say(world, alice, '13:05', 'lettice', "I'll fetch them");
  await say(world, alice, null, 'moll', 'hymn sheets came here');
  await say(world, alice, '13:40', 'lettice', 'Here are your hymn sheets.');
  expect(flags.get(id(alice), 'today.pip_trust')).toBe(1);
  expect(flags.get(id(alice), 'today.lettice_trust')).toBe(1);
  await world.advance({ seconds: 2 });
  expect(lastJournal(alice)?.today).toEqual(expect.arrayContaining(['pip_trust', 'lettice_trust']));
  world.command('loop:reset');
  await world.advance({ seconds: 2 });
  expect(flags.get(id(alice), 'today.pip_trust')).toBe(0);
  expect(flags.get(id(alice), 'today.lettice_trust')).toBe(0);
  // #40: the Today tab is empty after the reset.
  expect(lastJournal(alice)?.today).toEqual([]);
});

// ---------- #38 ----------
scenario("Sedge's Rhymes: seven rhymes over two loops make a Rhyme-Keeper, who says so in chat", async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const quests = world.server.modules.use('quests');
  const flags = world.server.modules.use('flags');
  const [alice, bob] = await world.bots('alice', 'bob');
  const listen = async (time: string, x: number, y: number) => {
    await skip(world, time);
    await put(world, alice!, x, y);
    await world.advance({ seconds: 11 });
  };
  const QUEST = 'last-day-of-calder:side_sedges_rhymes';
  // Loop one: the mill rhyme at dawn, then Sedge's quest, the letter and the lamp.
  await listen('06:05', 64, 98);
  expect(loop.memory(id(alice!), 'rhyme_mill')).toBe(2);
  await say(world, alice!, null, 'sedge', 'Sing me all your rhymes');
  expect(quests.state(id(alice!), QUEST)).toBe('active');
  await listen('09:15', 80, 105);
  await listen('11:35', 72, 93);
  world.command('loop:reset');
  await world.advance({ seconds: 2 });
  // The quest is not a loop quest: it survives, and so do the rhymes.
  expect(quests.state(id(alice!), QUEST)).toBe('active');
  // Loop two: the twins, the weir, the bell and the clock.
  await listen('13:20', 96, 102);
  await listen('15:05', 64, 98);
  await listen('17:05', 66, 82);
  await listen('19:05', 104, 77);
  for (const r of ['mill', 'letter', 'lamp', 'twins', 'weir', 'bell', 'clock']) expect(loop.memory(id(alice!), `rhyme_${r}`), r).toBe(2);
  await say(world, alice!, null, 'sedge', 'I have all seven');
  expect(flags.get(id(alice!), 'title.rhyme_keeper')).toBe(1);
  expect(quests.state(id(alice!), QUEST)).toBe('done');
  await put(world, bob!, alice!.self().x + 2, alice!.self().y);
  await alice!.say('Ask me a rhyme.');
  await world.advance({ ticks: 2 });
  expect(bob!.heard().some((l) => l.text === 'Ask me a rhyme. (Rhyme-Keeper)')).toBe(true);
  await world.advance({ seconds: 2 });
  expect(lastJournal(alice!)?.titles).toContain('rhyme_keeper');
});

// ---------- #39 ----------
scenario('R24 (S4): mended, the twins work the yard at half past three and wait by their cart at the bridge at half past six', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  world.command('loop:mend s4');
  await skip(world, '15:25');
  expect(await arrives(world, 'bram', 'hollis_yard', 40)).toBe(true);
  await skip(world, '18:25');
  expect(await arrives(world, 'bram', 'bridge_cart', 40)).toBe(true);
  expect(await arrives(world, 'bess', 'bridge_cart', 40)).toBe(true);
  await put(world, alice, 83, 101);
  await world.advance({ ticks: 2 });
  expect(alice.find('The Hollis cart')).toBeDefined();
  world.command('loop:unmend s4');
  await world.advance({ seconds: 2 });
  expect(alice.find('The Hollis cart')).toBeUndefined();
});

scenario('R24 (S5): mended, Osric walks up to the hill gate at half past six instead of drinking at the Pike', async (t) => {
  const world = await t.startGame(game);
  await world.bot('alice');
  await skip(world, '17:00');
  expect(await arrives(world, 'osric', 'pike_bar', 40)).toBe(true);
  world.command('loop:mend s5');
  await skip(world, '18:25');
  expect(await arrives(world, 'osric', 'hill_gate', 60)).toBe(true);
});

scenario('R24 (S6), R39: mended, the bell tolls at nine; Pip climbs to the belfry and is at the tower door after seven', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  world.command('loop:mend s6');
  await skip(world, '08:59');
  await world.advance({ seconds: 4 });
  expect(sounds(alice).filter((s) => s.startsWith('bell_')).at(-1)).toBe('bell_toll');
  await skip(world, '18:45');
  expect(await arrives(world, 'pip', 'belfry', 60)).toBe(true);
  await skip(world, '19:10');
  expect(await arrives(world, 'pip', 'tower_base', 60)).toBe(true);
});

// ---------- M3 risk: glowing marks ----------
scenario('Two-player moments: each mark glows during its window, and not after', async (t) => {
  const world = await t.startGame(game);
  await world.bot('alice');
  const town = world.instance('last-day-of-calder:calder')!;
  const lightsAt = (place: string) => {
    const p = world.server.modules.use('schedule').place(place)!;
    return town.index.inArea(p.floor, p.x, p.y, p.x, p.y).filter((e) => town.entities.get(e, LightSource)?.color === MARK_LIGHT).length; // the client draws its ring by this colour
  };
  await skip(world, '15:59');
  await world.advance({ seconds: 2 });
  expect(lightsAt('bridge_mid')).toBe(0);
  await skip(world, '16:01');
  await world.advance({ seconds: 2 });
  expect(lightsAt('bridge_mid')).toBe(1);
  expect(lightsAt('chapel_steps')).toBe(1);
  await skip(world, '16:20');
  await world.advance({ seconds: 2 });
  expect(lightsAt('bridge_mid')).toBe(0);
  await skip(world, '18:01');
  await world.advance({ seconds: 2 });
  expect(lightsAt('spillway')).toBe(1);
  expect(lightsAt('pike_bar')).toBe(1);
});
