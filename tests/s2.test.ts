import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NS, choices, choose, goTo, talkTo, whereIs } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const S2 = `${NS}s2_couriers_letter`;

scenario(
  "S2: call the warden away, turn Ned on the bridge, walk him to the ferry, see Gideon: mended",
  async (t) => {
    const world = await t.startGame(game);
    const flags = world.server.modules.use('flags');
    const quests = world.server.modules.use('quests');
    const loop = world.server.modules.use('loop');
    const alice = await world.bot('alice');
    const a = alice.self().id as EntityId;
    for (const m of ['ned_bribed', 'elias_letter', 'weir_crack']) flags.set(a, `memory.${m}`, 2);
    world.command('loop:skip 10:00');
    await world.advance({ seconds: 2 });
    await talkTo(world, alice, 'ned');
    await choose(world, alice, "warden's coin");
    expect(quests.state(a, S2)).toBe('active');
    await alice.intent('dialogue:close', {});
    // Without the warden called away, Ned will not listen.
    world.command('loop:skip 11:41');
    await world.advance({ seconds: 2 });
    await talkTo(world, alice, 'osric');
    await choose(world, alice, "The weir's weeping");
    await alice.intent('dialogue:close', {});
    expect(loop.today()).toContain('osric_called_away');
    await world.advance({ seconds: 6 });
    const bar = world.server.modules.use('schedule').place('pike_bar')!;
    const osric = whereIs(world, 'osric')!;
    expect(Math.max(Math.abs(osric.x - bar.x), Math.abs(osric.y - bar.y))).toBeLessThanOrEqual(1);
    await goTo(world, alice, 'bridge_mid', 0, -1);
    world.command('loop:skip 11:51');
    await world.advance({ seconds: 2 });
    await talkTo(world, alice, 'ned');
    await choose(world, alice, 'Elias wrote that letter');
    await alice.intent('dialogue:close', {});
    expect(loop.today()).toContain('ned_turned');
    // Walk with Ned to the landing.
    await goTo(world, alice, 'ferry_landing', -2, 0);
    for (let i = 0; i < 60 && !loop.today().includes('letter_delivered'); i++) await world.advance({ seconds: 1 });
    expect(loop.today()).toContain('letter_delivered');
    await talkTo(world, alice, 'gideon');
    await world.advance({ seconds: 1 });
    expect(quests.state(a, S2)).toBe('done');
    expect(loop.isMended('s2')).toBe(true);
    expect(flags.get(a, 'deed.s2')).toBe(1);
    // No splash at noon once the letter is saved.
    world.command('loop:skip 12:05');
    await world.advance({ seconds: 2 });
    expect(alice.events().some((e) => e.name === 'audio:play' && JSON.stringify(e.data).includes('splash'))).toBe(false);
  },
  60_000,
);

scenario('S2: with the warden at his window, Ned will not turn, and the letter splashes at noon', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  const a = alice.self().id as EntityId;
  for (const m of ['ned_bribed', 'elias_letter']) flags.set(a, `memory.${m}`, 2);
  world.command('loop:skip 10:00');
  await world.advance({ seconds: 2 });
  await talkTo(world, alice, 'ned');
  await choose(world, alice, "warden's coin");
  await alice.intent('dialogue:close', {});
  world.command('loop:skip 11:51');
  await world.advance({ seconds: 2 });
  await talkTo(world, alice, 'ned');
  expect(choices(alice).some((c) => c.startsWith('Elias wrote'))).toBe(false);
  await choose(world, alice, "Don't drop it");
  await alice.intent('dialogue:close', {});
  world.command('loop:skip 12:01');
  await world.advance({ seconds: 2 });
  expect(alice.events().some((e) => e.name === 'audio:play' && JSON.stringify(e.data).includes('splash'))).toBe(true);
});

scenario("S2: Moll's favour calls the warden away at a quarter to twelve", async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const loop = world.server.modules.use('loop');
  const alice = await world.bot('alice');
  flags.set(alice.self().id as EntityId, 'today.moll_favour', 1);
  world.command('loop:skip 11:44');
  await world.advance({ seconds: 4 });
  expect(loop.today()).toContain('osric_called_away');
  expect(alice.heard().some((l) => l.text.includes('Warden! Cellar'))).toBe(true);
});

/** From the S2 start to the letter on the ferry, given who calls the warden away. */
const runS2 = async (world: Parameters<typeof talkTo>[0], alice: Parameters<typeof talkTo>[1], callAway: () => Promise<void>) => {
  const loop = world.server.modules.use('loop');
  world.command('loop:skip 10:00');
  await world.advance({ seconds: 2 });
  await talkTo(world, alice, 'ned');
  await choose(world, alice, "warden's coin");
  await alice.intent('dialogue:close', {});
  await callAway();
  await goTo(world, alice, 'bridge_mid', 0, -1);
  world.command('loop:skip 11:51');
  await world.advance({ seconds: 2 });
  await talkTo(world, alice, 'ned');
  await choose(world, alice, 'Elias wrote that letter');
  await alice.intent('dialogue:close', {});
  await goTo(world, alice, 'ferry_landing', -2, 0);
  for (let i = 0; i < 60 && !loop.today().includes('letter_delivered'); i++) await world.advance({ seconds: 1 });
  await talkTo(world, alice, 'gideon');
  await world.advance({ seconds: 1 });
  expect(loop.isMended('s2')).toBe(true);
};

scenario("S2 with one waker and Moll's favour: the wager at eleven, the warden called to the cellar at 11:45", async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  const a = alice.self().id as EntityId;
  for (const m of ['ned_bribed', 'elias_letter', 'rhyme_weir']) flags.set(a, `memory.${m}`, 2);
  await runS2(world, alice, async () => {
    world.command('loop:skip 11:05');
    await world.advance({ seconds: 2 });
    await talkTo(world, alice, 'moll');
    await choose(world, alice, "I'll take that bet.");
    await choose(world, alice, 'The weir.');
    await alice.intent('dialogue:close', {});
    expect(flags.get(a, 'today.moll_favour')).toBe(1);
  });
});

scenario('S2 with two wakers: Bob calls the warden from the Pike window while Alice waits on the bridge', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const [alice, bob] = await world.bots('alice', 'bob');
  for (const m of ['ned_bribed', 'elias_letter']) flags.set(alice!.self().id as EntityId, `memory.${m}`, 2);
  flags.set(bob!.self().id as EntityId, 'memory.weir_crack', 2);
  await runS2(world, alice!, async () => {
    world.command('loop:skip 11:41');
    await world.advance({ seconds: 2 });
    await talkTo(world, bob!, 'osric');
    await choose(world, bob!, "The weir's weeping");
    await bob!.intent('dialogue:close', {});
  });
});
