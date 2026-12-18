import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { minutesOf } from '../modules/loop/shared.ts';
import { NS, choose, goTo, talkTo, whereIs } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const S2 = `${NS}s2_couriers_letter`;
const TOWNSFOLK = readdirSync(fileURLToPath(new URL('../content/calder_routine', import.meta.url))).map((f) => f.replace(/^r_|\.json$/g, ''));

// ---------- #66 ----------
scenario(
  'restart mid-loop: the time, the loop, today flags and the warned set survive; townsfolk resume; S2 still finishes',
  async (t) => {
    const world = await t.startGame(game);
    let alice = await world.bot('alice');
    const a = alice.self().id as EntityId;
    let loop = world.server.modules.use('loop');
    for (const m of ['ned_bribed', 'elias_letter', 'weir_crack']) world.server.modules.use('flags').set(a, `memory.${m}`, 2);
    world.command('loop:skip 10:00');
    await world.advance({ seconds: 2 });
    await talkTo(world, alice, 'ned');
    await choose(world, alice, "warden's coin");
    await alice.intent('dialogue:close', {});
    world.command('loop:skip 11:41');
    await world.advance({ seconds: 2 });
    await talkTo(world, alice, 'osric');
    await choose(world, alice, "The weir's weeping");
    await alice.intent('dialogue:close', {});
    await goTo(world, alice, 'bridge_mid', 0, -1);
    world.command('loop:skip 11:51');
    await world.advance({ seconds: 2 });
    await talkTo(world, alice, 'ned');
    await choose(world, alice, 'Elias wrote that letter');
    await alice.intent('dialogue:close', {});
    loop.mend('s5'); // warnings open once the weir is mended
    expect(loop.warn('pip')).toBe(true);
    world.command('loop:skip 11:58');
    await world.advance({ seconds: 2 });
    const before = { minutes: loop.minutes(), loop: loop.state().loop, today: [...loop.today()], warned: [...loop.warned()] };
    expect(before.today).toEqual(expect.arrayContaining(['osric_called_away', 'ned_turned']));

    world.restart();
    loop = world.server.modules.use('loop');
    await world.advance({ seconds: 2 });
    expect(Math.abs(loop.minutes() - before.minutes)).toBeLessThan(3);
    expect(Math.abs(loop.minutes() - minutesOf('12:00'))).toBeLessThan(3);
    expect(loop.state().loop).toBe(before.loop);
    expect(loop.today()).toEqual(expect.arrayContaining(before.today));
    expect(loop.warned()).toEqual(before.warned);
    expect(loop.isMended('s5')).toBe(true);

    // The S2 bot logs back in and finishes.
    alice = await world.bot('alice');
    await world.advance({ ticks: 2 });
    await goTo(world, alice, 'ferry_landing', -2, 0);
    for (let i = 0; i < 90 && !loop.today().includes('letter_delivered'); i++) await world.advance({ seconds: 1 });
    expect(loop.today()).toContain('letter_delivered');
    await talkTo(world, alice, 'gideon');
    await world.advance({ seconds: 1 });
    expect(world.server.modules.use('quests').state(alice.self().id as EntityId, S2)).toBe('done');
    expect(loop.isMended('s2')).toBe(true);
    await alice.intent('dialogue:close', {});

    // R13: everyone reaches each of today's stops before the next one starts, to 14:00.
    const schedule = world.server.modules.use('schedule');
    const off: string[] = [];
    while (loop.minutes() < minutesOf('14:00')) {
      await world.advance({ seconds: 2 });
      const now = Math.floor(loop.minutes());
      for (const npc of TOWNSFOLK) {
        if (npc === 'ned') continue; // Ned walks with the letter-bearer.
        const stop = schedule.stopAt(`${NS}${npc}`, now);
        const next = schedule.stopAt(`${NS}${npc}`, now + 1);
        if (stop?.place == null || next === undefined || next.at === stop.at) continue;
        const p = whereIs(world, npc);
        const m = schedule.place(stop.place)!;
        if (p === undefined || p.floor !== m.floor || Math.max(Math.abs(p.x - m.x), Math.abs(p.y - m.y)) > 1) off.push(`${npc} not at ${stop.place} by ${loop.time()}`);
      }
    }
    expect(off.join('; ')).toBe('');
  },
  90_000,
);

// ---------- #67 ----------
scenario('moderation: blocked words are starred in chat and plans, flooding is refused, and a muted player cannot post a plan', async (t) => {
  const world = await t.startGame(game);
  const [alice, bob] = (await world.bots('alice', 'bob')) as [Awaited<ReturnType<typeof world.bot>>, Awaited<ReturnType<typeof world.bot>>];
  await world.advance({ seconds: 1 });
  // Chat: the word filter and the flood limit.
  expect(await alice.say('well shit, the weir', 'global')).toEqual({ ok: true });
  await world.advance({ ticks: 2 });
  expect(bob.heard().some((h) => h.text.includes('well ****, the weir'))).toBe(true);
  const said = [];
  for (let i = 0; i < 6; i++) said.push(await alice.say(`line ${i}`, 'global'));
  expect(said.some((r) => !r.ok && r.code === 'flood')).toBe(true);
  // Plans go through the same filter.
  expect((await alice.command('/loop:plan Bridge at noon, no shit this time')).ok).toBe(true);
  await world.advance({ ticks: 2 });
  expect(bob.heard().some((h) => h.text === 'alice plans: Bridge at noon, no **** this time')).toBe(true);
  // A muted player can neither chat nor plan.
  world.command('chat:mute bob 10 testing');
  await world.advance({ ticks: 2 });
  expect(await bob.say('hello', 'global')).toEqual({ ok: false, code: 'muted' });
  const r = await bob.command('/loop:plan Sluice at five');
  expect(r.ok).toBe(false);
  expect(r.output).toContain('muted');
  world.command('chat:unmute bob');
  expect((await bob.command('/loop:plan Sluice at five')).ok).toBe(true);
});

// ---------- #68 ----------
scenario('help: /help lists the player commands with a line each, and /loop:guide sums up the game', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  const help = await alice.command('/help');
  expect(help.ok).toBe(true);
  for (const c of ['loop:plan', 'loop:hour', 'loop:guide']) expect(help.output).toMatch(new RegExp(`^${c} .* - .+`, 'm'));
  expect(help.output).not.toContain('loop:skip'); // admin only
  const guide = await alice.command('/loop:guide');
  expect(guide.output).toContain('J journal');
  expect(guide.output).toContain('/loop:plan');
});
