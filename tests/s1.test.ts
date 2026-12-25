import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NS, choices, choose, goTo, talkTo } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const S1 = `${NS}s1_millers_debt`;

scenario('R19, R21: the start needs the memory; "I saw" needs it witnessed; none once S1 is mended', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  world.command('loop:skip 08:00');
  const alice = await world.bot('alice');
  const bob = await world.bot('bob');
  const carol = await world.bot('carol');
  flags.set(bob.self().id as EntityId, 'memory.hal_debt', 1);
  flags.set(carol.self().id as EntityId, 'memory.hal_debt', 2);
  await world.advance({ seconds: 1 });
  await talkTo(world, alice, 'hal');
  expect(choices(alice).some((c) => c.includes('owe'))).toBe(false);
  await talkTo(world, bob, 'hal');
  expect(choices(bob).some((c) => c.startsWith('I saw'))).toBe(false);
  expect(choices(bob).some((c) => c.includes('board says you owe'))).toBe(true);
  await talkTo(world, carol, 'hal');
  expect(choices(carol).some((c) => c.startsWith('I saw'))).toBe(true);
  await carol.intent('dialogue:close', {});
  world.command('loop:mend s1');
  await talkTo(world, carol, 'hal');
  expect(choices(carol).some((c) => c.includes('owe'))).toBe(false);
});

scenario('R22: when Pryce tears up the note, every S1 waker advances, wherever they are', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const quests = world.server.modules.use('quests');
  const alice = await world.bot('alice');
  const bob = await world.bot('bob');
  for (const bot of [alice, bob]) {
    const e = bot.self().id as EntityId;
    flags.set(e, 'memory.hal_debt', 2);
    flags.set(e, 'memory.pryce_forgery', 1);
    flags.set(e, 'memory.false_date', 2);
    expect(quests.start(e, S1)).toEqual({ ok: true });
  }
  world.command('loop:skip 15:55');
  await goTo(world, alice, 'mill_yard', 1, 1);
  world.command('loop:skip 16:10');
  await world.advance({ seconds: 1 });
  const open = await talkTo(world, alice, 'pryce');
  expect(open?.text).toContain('Paper is paper');
  await choose(world, alice, 'That seal was cut last month');
  expect(world.server.modules.use('loop').today()).toContain('debt_torn');
  for (const bot of [alice, bob])
    expect(quests.objectives(bot.self().id as EntityId, S1).map((o) => o.text)).toEqual(['The sluices are open']);
});

scenario(
  'R23, R24, R27, R28: the sluice moment mends S1; the flood moves to 20:30 and Hal visits the wheel at ten',
  async (t) => {
    const world = await t.startGame(game);
    const flags = world.server.modules.use('flags');
    const quests = world.server.modules.use('quests');
    const loop = world.server.modules.use('loop');
    const schedule = world.server.modules.use('schedule');
    const alice = await world.bot('alice');
    const bob = await world.bot('bob');
    for (const bot of [alice, bob]) {
      const e = bot.self().id as EntityId;
      flags.set(e, 'memory.pryce_forgery', 1);
      flags.set(e, 'memory.false_date', 2);
      expect(quests.start(e, S1)).toEqual({ ok: true });
    }
    world.command('loop:skip 16:20');
    await world.advance({ seconds: 1 });
    loop.setToday('debt_torn');
    // R28: nothing a player can reach clears it: every answer Hal and Pryce offer now.
    for (const npc of ['hal', 'pryce']) {
      await talkTo(world, bob, npc);
      for (const c of choices(bob)) if (c !== 'Goodbye.') await choose(world, bob, c);
      await bob.intent('dialogue:close', {});
    }
    expect(loop.today()).toContain('debt_torn');
    // R27: too late at 17:25.
    world.command('loop:skip 16:58');
    await goTo(world, alice, 'sluice_wheel', 1, 0);
    world.command('loop:skip 17:25');
    await world.advance({ seconds: 3 });
    expect(loop.today()).not.toContain('sluice_open');
    // Next loop, the moment at 17:05, with Hal there.
    world.command('loop:reset');
    await world.advance({ ticks: 2 });
    for (const bot of [alice, bob]) {
      expect(quests.start(bot.self().id as EntityId, S1)).toEqual({ ok: true });
    }
    loop.setToday('debt_torn');
    world.command('loop:skip 16:58');
    await goTo(world, alice, 'sluice_wheel', 1, 0);
    world.command('loop:skip 17:05');
    // Standing with Hal is not enough: he waits to be told (#118).
    await world.advance({ seconds: 3 });
    expect(loop.today()).not.toContain('sluice_open');
    await talkTo(world, alice, 'hal');
    await choose(world, alice, "The note's torn");
    await world.advance({ seconds: 3 });
    expect(loop.today()).toContain('sluice_open');
    // R23: both get the deed and the quest; S1 is mended for the Cycle.
    for (const bot of [alice, bob]) {
      const e = bot.self().id as EntityId;
      expect(quests.state(e, S1)).toBe('done');
      expect(flags.get(e, 'deed.s1')).toBe(1);
    }
    expect(loop.isMended('s1')).toBe(true);
    expect(alice.heard().some((l) => l.text.includes("The Miller's Debt: mended"))).toBe(true);
    // R24: the flood hour and Hal's new stop.
    expect(loop.floodHour()).toBe('20:30');
    expect(schedule.stopAt(`${NS}hal`, 10 * 60 + 5)?.place).toBe('sluice_wheel');
    world.command('loop:reset');
    expect(schedule.stopAt(`${NS}pryce`, 16 * 60 + 5)?.at).toBe('14:00'); // his 16:00 visit to the mill is gone
  },
  60_000,
);
