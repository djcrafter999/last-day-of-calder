import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NS, SEED_ALL_A, choose, goTo, talkTo, whereIs } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

scenario('R40: local chat reaches 12 tiles and not 13; global reaches everyone', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  const bob = await world.bot('bob');
  const carol = await world.bot('carol');
  expect(await alice.moveTo(26, 47)).toEqual({ ok: true });
  expect(await bob.moveTo(38, 47)).toEqual({ ok: true });
  expect(await carol.moveTo(39, 48)).toEqual({ ok: true });
  await alice.say('Twelve tiles?');
  await world.advance({ ticks: 2 });
  expect(bob.heard().some((l) => l.text === 'Twelve tiles?')).toBe(true);
  expect(carol.heard().some((l) => l.text === 'Twelve tiles?')).toBe(false);
  expect(await alice.intent('chat:say', { channel: 'global', text: 'Everyone!' })).toEqual({ ok: true });
  await world.advance({ ticks: 2 });
  expect(carol.heard().some((l) => l.text === 'Everyone!')).toBe(true);
});

scenario(
  'M1: a full loop with two bots ends in beds, with today empty, the loop counted and Hal at the mill',
  async (t) => {
    const world = await t.startGame(game);
    const flags = world.server.modules.use('flags');
    const loop = world.server.modules.use('loop');
    const alice = await world.bot('alice');
    const bob = await world.bot('bob');
    await world.advance({ seconds: 2 });
    flags.set(alice.self().id as EntityId, 'today.ada_trust', 1);
    await goTo(world, alice, 'square');
    await goTo(world, bob, 'mill_yard', 1, 1);
    // The whole day at real speed: 06:00 to the reset is 29 real minutes.
    for (let i = 0; i < 29 * 6 + 3 && loop.state().loop === 1; i++) await world.advance({ seconds: 10 });
    expect(loop.state().loop).toBe(2);
    await world.advance({ ticks: 2 });
    const beds = [...Array(20).keys()].map((i) => world.server.modules.use('schedule').place(`bed_${i + 1}`));
    for (const bot of [alice, bob]) {
      const me = bot.self();
      expect(beds.some((b) => b !== undefined && Math.abs(b.x - me.x) <= 1 && Math.abs(b.y - me.y) <= 1 && b.floor === me.floor)).toBe(true);
      expect(flags.all(me.id as EntityId, 'today.')).toEqual({});
    }
    const hal = whereIs(world, 'hal');
    const mill = world.server.modules.use('schedule').place('mill_floor')!;
    expect(hal !== undefined && Math.abs(hal.x - mill.x) <= 1 && Math.abs(hal.y - mill.y) <= 1).toBe(true);
  },
  120_000,
);

scenario(
  'M1: one waker mends S1 over three loops, and the next flood comes at 20:30',
  async (t) => {
    const world = await t.startGame(game);
    const quests = world.server.modules.use('quests');
    const loop = world.server.modules.use('loop');
    const alice = await world.bot('alice');
    const a = alice.self().id as EntityId;
    const S1 = `${NS}s1_millers_debt`;
    world.command(`loop:cycle new ${SEED_ALL_A}`);
    await world.advance({ seconds: 2 });
    // Loop 1: Hal in the yard at seven, then Pryce in his office at eleven (variant A).
    world.command('loop:skip 06:50');
    await goTo(world, alice, 'mill_yard', -1, -1);
    world.command('loop:skip 07:00');
    await world.advance({ seconds: 11 });
    expect(loop.memory(a, 'hal_debt')).toBe(2);
    world.command('loop:skip 10:30');
    await goTo(world, alice, 'guild_office', 0, 1);
    world.command('loop:skip 11:00');
    await world.advance({ seconds: 11 });
    expect(loop.memory(a, 'pryce_forgery')).toBe(2);
    world.command('loop:skip 20:29');
    await world.advance({ seconds: 2 });
    // Loop 2: Ada and the seal; then Hal takes her on.
    world.command('loop:skip 20:25');
    await world.advance({ seconds: 12 });
    expect(loop.state().loop).toBe(2);
    await world.advance({ ticks: 2 });
    world.command('loop:skip 09:00');
    await talkTo(world, alice, 'ada');
    await choose(world, alice, 'seal');
    expect(loop.memory(a, 'false_date')).toBe(2);
    await alice.intent('dialogue:close', {});
    world.command('loop:skip 10:00');
    await talkTo(world, alice, 'hal');
    await choose(world, alice, 'I saw you reading');
    expect(quests.state(a, S1)).toBe('active');
    await alice.intent('dialogue:close', {});
    // Pryce at four in the yard, then the sluice at five: all in one day.
    world.command('loop:skip 15:55');
    await goTo(world, alice, 'mill_yard', 1, 1);
    world.command('loop:skip 16:05');
    await world.advance({ seconds: 1 });
    await talkTo(world, alice, 'pryce');
    await choose(world, alice, 'That seal was cut last month');
    await alice.intent('dialogue:close', {});
    world.command('loop:skip 16:55');
    await goTo(world, alice, 'sluice_wheel', 1, 0);
    world.command('loop:skip 17:02');
    await talkTo(world, alice, 'hal');
    await choose(world, alice, "The note's torn");
    await world.advance({ seconds: 3 });
    expect(quests.state(a, S1)).toBe('done');
    expect(loop.isMended('s1')).toBe(true);
    // Loop 3: the water comes half an hour later.
    world.command('loop:skip 20:55');
    await world.advance({ seconds: 12 });
    expect(loop.state().loop).toBe(3);
    world.command('loop:skip 20:15');
    await world.advance({ seconds: 2 });
    expect(loop.phase()).toBe('day');
    world.command('loop:skip 20:29');
    await world.advance({ seconds: 4 });
    expect(loop.phase()).toBe('flood');
  },
  120_000,
);
