import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { OpenDialogue } from '@flagstone-engine/dialogue/shared';
import type {} from '@flagstone-engine/flags/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { Position } from '@flagstone-engine/sim';
import { type TestWorld, scenario } from '@flagstone-engine/testkit';
import { expect, test } from 'vitest';
import { type Bot, NS, SEED_ALL_A, SEED_ALL_B, choose, put, talkTo } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const id = (bot: Bot) => bot.self().id as EntityId;
const heard = (bot: Bot, text: string) => bot.heard().filter((l) => l.text.includes(text)).length;

/** Talks to one of a crowd, who wander; returns what they say. */
const talkCrowd = async (world: TestWorld, bot: Bot, kind: string) => {
  const npc = world.server.modules.use('npc');
  const town = world.instance(`${NS}calder`)!;
  for (let i = 0; i < 20; i++) {
    for (const e of npc.list(town).filter((x) => npc.npcOf(x) === `${NS}${kind}`)) {
      const p = town.entities.get(e, Position)!;
      await put(world, bot, p.x, p.y);
      if (!(await bot.intent('dialogue:talk', { entity: e })).ok) continue;
      await world.advance({ ticks: 1 });
      return bot.self().get(OpenDialogue)?.text ?? '';
    }
    await world.advance({ seconds: 1 });
  }
  throw new Error(`could not reach ${kind}`);
};

type Line = { npc: string; text: string };

test('overheard scenes: every one with people talking has lines, spoken by townsfolk who exist', () => {
  const dir = fileURLToPath(new URL('../content/calder_secret/', import.meta.url));
  const npcs = readdirSync(new URL('../content/npcs/', import.meta.url)).map((f) => NS + f.replace('.json', ''));
  const silent = ['breach_seen', 'cat_in_loft', 'toy_boat', 'weir_crack']; // a thing seen, nobody talking
  for (const f of readdirSync(dir)) {
    const s = JSON.parse(readFileSync(dir + f, 'utf8')) as { kind: string; sorrow: string; said?: Line[]; said_mended?: Line[] };
    expect(s.said !== undefined, f).toBe(s.kind === 'over' && !silent.includes(f.replace('.json', '')));
    // Mended, the same scene has other lines, from the same people (#119); Sedge's rhymes stay true.
    expect(s.said_mended !== undefined, f).toBe(s.said !== undefined && s.sorrow !== 'rhymes');
    for (const l of [...(s.said ?? []), ...(s.said_mended ?? [])]) expect(npcs, f).toContain(l.npc);
  }
});

scenario('overheard scenes: the listener reads the lines once, just before the memory; nobody else does', async (t) => {
  const world = await t.startGame(game);
  const [alice, bob] = (await world.bots('alice', 'bob')) as [Bot, Bot];
  world.command('loop:skip 06:05');
  await put(world, alice, 71, 65);
  await world.advance({ seconds: 5 });
  expect(heard(alice, 'evening boat')).toBe(0);
  await world.advance({ seconds: 8 });
  const lines = alice.heard().map((l) => l.text);
  const at = lines.indexOf(`Elias Marrow: "You'll not take the evening boat."`);
  expect(lines.slice(at, at + 3)).toEqual([`Elias Marrow: "You'll not take the evening boat."`, `Wren Marrow: "I'm seventeen, Father."`, 'You will remember this: Elias and Wren quarrel at breakfast.']);
  // The next loop, the same scene: the memory is there already.
  world.command('loop:reset');
  await world.advance({ seconds: 2 });
  await put(world, alice, 71, 65);
  await world.advance({ seconds: 15 });
  expect(heard(alice, 'evening boat')).toBe(1);
  expect(heard(bob, 'evening boat')).toBe(0);
});

scenario('overheard scenes: once the sorrow is mended the listener hears other lines, and still gets the memory', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  world.command(`loop:cycle new ${SEED_ALL_B}`);
  await world.advance({ seconds: 2 });
  for (const s of ['s3', 's7']) world.command(`loop:mend ${s}`);
  for (const [secret, time, x, y, now, before] of [
    ['quarrel', '06:05', 71, 65, "Then I'd have taken it, Father.", "I'm seventeen"],
    ['hal_debt', '07:02', 48, 95, 'Three hundred, the guild says. Three hundred."', 'never owed'], // S1 is not mended
    ['dead_letter', '10:05', 100, 96, "that's the part that floats", 'how long have you been in my box'],
  ] as const) {
    world.command(`loop:skip ${time}`);
    await put(world, alice, x, y);
    await world.advance({ seconds: 13 });
    expect(heard(alice, now), secret).toBe(1);
    expect(heard(alice, before), secret).toBe(0);
    expect(flags.get(id(alice), `memory.${secret}`), secret).toBe(2);
  }
});

scenario('overheard scenes: the dead letter is Ada\'s or Gideon\'s line, by variant', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  for (const [seed, time, x, y, who, not] of [
    [SEED_ALL_A, '15:05', 75, 85, 'Ada Kemp: "Tully.', 'Gideon Vane:'],
    [SEED_ALL_B, '10:05', 100, 96, 'Gideon Vane: "M. Tully.', undefined],
  ] as const) {
    world.command(`loop:cycle new ${seed}`);
    await world.advance({ seconds: 2 });
    world.command(`loop:skip ${time}`);
    await put(world, alice, x, y);
    await world.advance({ seconds: 13 });
    expect(heard(alice, who)).toBe(1);
    if (not !== undefined) expect(heard(alice, not)).toBe(0);
  }
});

scenario('Sedge sings after the first mended sorrow of a Cycle, and not after the second', async (t) => {
  const world = await t.startGame(game);
  const quests = world.server.modules.use('quests');
  const [alice, bob] = (await world.bots('alice', 'bob')) as [Bot, Bot];
  for (const [quest, objectives] of [['s3_widows_lamp', ['got_dead_letter', 'maren_read']], ['s1_millers_debt', ['debt_torn', 'sluice_open']]] as const) {
    for (const m of ['dead_letter', 'pryce_forgery', 'false_date']) world.server.modules.use('flags').set(id(alice), `memory.${m}`, 2);
    expect(quests.start(id(alice), `${NS}${quest}`).ok).toBe(true);
    for (const o of objectives) {
      await world.advance({ ticks: 1 });
      quests.progress(id(alice), 'custom', o);
    }
    await world.advance({ ticks: 2 });
    for (const b of [alice, bob]) expect(heard(b, 'One wheel turned. Six to go.')).toBe(1);
  }
  expect(world.server.modules.use('loop').state().mended).toEqual(['s1', 's3']);
});

scenario('The Drowned Clockmaker speaks once as the flood starts: beside him, and as a voice across the town', async (t) => {
  const world = await t.startGame(game);
  const [alice, bob] = (await world.bots('alice', 'bob')) as [Bot, Bot];
  world.command('loop:skip 19:58');
  await put(world, alice, 64, 71, 2);
  await put(world, bob, 66, 84);
  expect(heard(bob, 'Once more')).toBe(0);
  await world.advance({ seconds: 40 });
  expect(alice.heard().filter((l) => l.text.includes('Once more')).map((l) => l.text)).toEqual(['Again. Once more. Again.']);
  expect(bob.heard().filter((l) => l.text.includes('Once more')).map((l) => l.text)).toEqual(['A voice from the tower: "Again. Once more. Again."']);
});

scenario('Crowds: with the weir mended both talk of the warden from five; before that, of the day and the county', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  for (const s of ['s1', 's2', 's5']) world.command(`loop:mend ${s}`);
  world.command('loop:skip 09:00');
  expect(await talkCrowd(world, alice, 'crowd_market')).toContain('Apples, onions');
  world.command('loop:skip 14:00');
  expect(await talkCrowd(world, alice, 'crowd_market')).toContain('The county');
  world.command('loop:skip 17:05');
  expect(await talkCrowd(world, alice, 'crowd_market')).toContain("The warden's owned up");
  expect((await choose(world, alice, 'Where will you go'))?.text).toContain('somewhere high');
  expect(await talkCrowd(world, alice, 'crowd_lowtown')).toContain("The weir money's gone");
});

scenario('Elias in the belfry says "Ring it with me." to a waker on the finale, and not to another', async (t) => {
  const world = await t.startGame(game);
  const [alice, bob] = (await world.bots('alice', 'bob')) as [Bot, Bot];
  for (let i = 1; i <= 7; i++) world.command(`loop:mend s${i}`);
  expect(world.server.modules.use('quests').start(id(alice), `${NS}the_last_bell`).ok).toBe(true);
  world.command('loop:skip 19:20');
  await put(world, alice, 64, 71, 2);
  await put(world, bob, 63, 70, 2);
  await world.advance({ seconds: 2 });
  expect((await talkTo(world, alice, 'elias'))?.text).toBe('Ring it with me.');
  expect((await talkTo(world, bob, 'elias'))?.text).not.toBe('Ring it with me.');
});
