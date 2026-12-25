import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { beside, NS, SEED_ALL_A, SEED_ALL_B, type Bot, choices, choose, goTo, put, talkTo } from './helpers.ts';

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
/** Uses a placed object (the gear bench, the bell) the bot can see; the bot stands next to it. */
const use = async (world: World, bot: Bot, name: string, ...answers: string[]) => {
  const thing = bot.find(name);
  if (thing === undefined) throw new Error(`no ${name} in sight`);
  expect(await bot.intent('dialogue:talk', { entity: thing.id })).toEqual({ ok: true });
  await world.advance({ ticks: 1 });
  for (const answer of answers) await choose(world, bot, answer);
  if (answers.length > 0) await bot.intent('dialogue:close', {});
};

// ---------- S4 ----------
const startS4 = async (world: World, ...bots: Bot[]) => {
  const flags = world.server.modules.use('flags');
  for (const b of bots) for (const m of ['bram_ring', 'bess_truth']) flags.set(id(b), `memory.${m}`, 2);
  for (const b of bots) await say(world, b, '10:35', 'bram', 'Bess sold your mother');
};

const play = (world: World) => ({ loop: world.server.modules.use('loop'), flags: world.server.modules.use('flags') });

/** S4 with two wakers from the morning: the ring by variant, both twins at four, the well. */
const playS4 = async (world: World, alice: Bot, bob: Bot, variant: 'A' | 'B') => {
  const { loop, flags } = play(world);
  await startS4(world, alice, bob);
  // Where the ring is, by variant: Moll at the Pike (A) or Pryce at the guild hall (B).
  if (variant === 'A') await say(world, alice, '14:05', 'moll', 'Hollis ring');
  else await say(world, alice, '14:05', 'pryce', 'Hollis ring');
  expect(loop.memory(id(alice), 'ring_found')).toBe(2);
  flags.set(id(bob), 'memory.ring_found', 1);
  await skip(world, '15:45');
  await goTo(world, alice, 'bridge_mid', 0, -1);
  await goTo(world, bob, 'chapel_steps', 0, 1);
  await say(world, alice, '16:01', 'bram', 'She pawned it');
  await say(world, bob, null, 'bess', "He'd rather know");
  await goTo(world, alice, 'bridge_mid', 0, -1);
  await goTo(world, bob, 'chapel_steps', 0, 1);
  await world.advance({ seconds: 2 });
  expect(loop.today()).toContain('twins_met');
  await goTo(world, alice, 'square_well', 2, 0);
  for (let i = 0; i < 90 && !loop.today().includes('twins_reconciled'); i++) await world.advance({ seconds: 1 });
  expect(loop.isMended('s4')).toBe(true);
  expect(flags.get(id(alice), 'deed.s4')).toBe(1);
};

/** S5 with two wakers once S1 and S2 are mended: Osric's money, the breach and the warden, the confession. */
const playS5 = async (world: World, alice: Bot, bob: Bot) => {
  const { loop, flags } = play(world);
    for (const b of [alice, bob]) flags.set(id(b), 'memory.weir_crack', 2);
    await skip(world, '10:35');
    for (const b of [alice, bob]) await say(world, b, null, 'elias', "stone's weeping");
    // Osric at the Pike, drunk, says where the money went.
    await say(world, alice, '17:05', 'osric', 'repair money');
    expect(loop.memory(id(alice), 'osric_repairs')).toBe(2);
    flags.set(id(bob), 'memory.osric_repairs', 1);
    // Bob to the spillway, Alice stays with Osric.
    await skip(world, '17:20');
    await put(world, bob, 116, 36);
    await say(world, alice, '18:00', 'osric', 'Say it to the town');
    await beside(world, alice, 'pike_bar');
    await world.advance({ seconds: 11 });
    expect(flags.get(id(bob), 'today.saw_breach')).toBe(1);
    expect(loop.today()).toContain('breach_and_warden');
    // Bob runs to the square; Osric walks there with Alice.
    await goTo(world, bob, 'square_well', 1, 0);
    await world.advance({ seconds: 10 });
    await talkTo(world, alice, 'osric');
    expect(choices(alice).some((c) => c.startsWith('Tell them'))).toBe(false);
    await alice.intent('dialogue:close', {});
    await skip(world, '18:16');
    await say(world, bob, null, 'osric', 'Tell them, Osric.');
    await world.advance({ seconds: 1 });
    expect(loop.isMended('s5')).toBe(true);
    expect(loop.time() < '18:40').toBe(true);
};

/** S6 with two wakers: Lettice, Pip's boat, the bell, the gear key, and seven o'clock. */
const playS6 = async (world: World, alice: Bot, bob: Bot) => {
  const { loop, flags } = play(world);
    for (const b of [alice, bob]) flags.set(id(b), 'memory.pip_fall', 2);
    for (const b of [alice, bob]) await say(world, b, '08:05', 'lettice', 'Pip could ring it');
    // Pip's Boat: lost at the millrace, found at the sluice grate.
    await skip(world, '08:05');
    await put(world, alice, 38, 102);
    await say(world, alice, null, 'pip', "I'll find your boat.");
    await skip(world, '08:31');
    await put(world, alice, 36, 98);
    await world.advance({ seconds: 11 });
    expect(loop.memory(id(alice), 'toy_boat')).toBe(2);
    await say(world, alice, null, 'pip', "Here's your boat");
    expect(flags.get(id(alice), 'today.pip_trust')).toBe(1);
    flags.set(id(bob), 'today.pip_trust', 1);
    // The bell, from the belfry.
    await skip(world, '09:30');
    await put(world, alice, 63, 70, 2);
    await use(world, alice, 'The Tide Bell', 'Look at the bell.');
    expect(loop.memory(id(alice), 'bell_jammed')).toBe(2);
    flags.set(id(bob), 'memory.bell_jammed', 1);
    // The gear key: not while Elias is at his bench.
    await skip(world, '12:30');
    await put(world, alice, 72, 63);
    await world.advance({ seconds: 1 });
    await use(world, alice, "Elias's gear bench");
    expect(choices(alice).some((c) => c === 'Take the gear key.')).toBe(false);
    await alice.intent('dialogue:close', {});
    await skip(world, '15:30');
    await put(world, alice, 72, 63);
    await use(world, alice, "Elias's gear bench", 'Take the gear key.');
    expect(flags.get(id(alice), 'today.has_gear_key')).toBe(1);
    await put(world, alice, 63, 70, 2);
    await use(world, alice, 'The Tide Bell', 'Work the gear loose.');
    expect(loop.today()).toContain('clapper_freed');
    // Seven o'clock: Bob holds the belfry, Alice climbs with Pip.
    await skip(world, '18:45');
    await put(world, bob, 65, 71, 2);
    await put(world, alice, 64, 72);
    await say(world, alice, '18:56', 'pip', "I'll be right behind you");
    await goTo(world, alice, 'tower_base', 0, 1);
    await world.advance({ seconds: 3 });
    expect(loop.today()).toContain('pip_rang');
    expect(loop.isMended('s6')).toBe(true);
    expect(alice.events().some((e) => e.name === 'audio:play' && JSON.stringify(e.data).includes('bell_toll'))).toBe(true);
};

for (const [seed, variant] of [
  [SEED_ALL_A, 'A'],
  [SEED_ALL_B, 'B'],
] as const)
  scenario(
    `S4, variant ${variant}: two wakers reach both twins at four; they meet at the well: mended`,
    async (t) => {
      const world = await t.startGame(game);
      await world.advance({ seconds: 1 });
      world.command(`loop:cycle new ${seed}`);
      const loop = world.server.modules.use('loop');
      const flags = world.server.modules.use('flags');
      const [alice, bob] = await world.bots('alice', 'bob');
      await world.advance({ seconds: 2 });
      await playS4(world, alice!, bob!, variant);
    },
    60_000,
  );

scenario('R25: one waker at both marks of the twins moment in turn never completes it', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  await world.advance({ seconds: 2 });
  flags.set(id(alice), 'memory.ring_found', 2);
  await startS4(world, alice);
  await skip(world, '15:50');
  await goTo(world, alice, 'bridge_mid', 0, -1);
  await say(world, alice, '16:01', 'bram', 'She pawned it');
  await goTo(world, alice, 'chapel_steps', 0, 1);
  await say(world, alice, null, 'bess', "He'd rather know");
  await goTo(world, alice, 'bridge_mid', 0, -1);
  await goTo(world, alice, 'chapel_steps', 0, 1);
  await skip(world, '16:16');
  await world.advance({ seconds: 2 });
  expect(loop.today()).not.toContain('twins_met');
});

scenario('R25: one waker at the spillway, then at the Pike with Osric, never completes the breach moment', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  world.command('loop:mend s1');
  world.command('loop:mend s2');
  flags.set(id(alice), 'memory.weir_crack', 2);
  await say(world, alice, '10:35', 'elias', "stone's weeping");
  await say(world, alice, '17:05', 'osric', 'repair money');
  await skip(world, '17:55');
  await put(world, alice, 116, 36);
  await skip(world, '18:00');
  await world.advance({ seconds: 3 });
  const bar = world.server.modules.use('schedule').place('pike_bar')!;
  await put(world, alice, bar.x, bar.y + 1);
  await say(world, alice, null, 'osric', 'Say it to the town');
  await beside(world, alice, 'pike_bar');
  await world.advance({ seconds: 5 });
  await skip(world, '18:11');
  await world.advance({ seconds: 2 });
  expect(loop.today()).not.toContain('breach_and_warden');
});

scenario('R25: one waker at the belfry, then at the tower door with Pip, never completes the bell moment', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  flags.set(id(alice), 'memory.pip_fall', 2);
  await say(world, alice, '08:05', 'lettice', 'Pip could ring it');
  flags.set(id(alice), 'today.pip_trust', 1);
  flags.set(id(alice), 'memory.bell_jammed', 2);
  await skip(world, '15:30');
  await put(world, alice, 72, 63);
  await use(world, alice, "Elias's gear bench", 'Take the gear key.');
  await put(world, alice, 63, 70, 2);
  await use(world, alice, 'The Tide Bell', 'Work the gear loose.');
  await skip(world, '18:55');
  await put(world, alice, 65, 71, 2);
  await world.advance({ seconds: 3 });
  await put(world, alice, 64, 72);
  await say(world, alice, '18:56', 'pip', "I'll be right behind you");
  await goTo(world, alice, 'tower_base', 0, 1);
  await skip(world, '19:06');
  await world.advance({ seconds: 2 });
  expect(loop.today()).not.toContain('pip_rang');
});

// ---------- S5 ----------
scenario(
  'S5 and R26: hidden until S1 and S2 are mended; the breach and the warden at six; the confession at the well: mended',
  async (t) => {
    const world = await t.startGame(game);
    const loop = world.server.modules.use('loop');
    const flags = world.server.modules.use('flags');
    const [alice, bob] = await world.bots('alice', 'bob');
    for (const b of [alice!, bob!]) flags.set(id(b), 'memory.weir_crack', 2);
    await skip(world, '10:35');
    await world.advance({ seconds: 1 });
    await talkTo(world, alice!, 'elias');
    expect(choices(alice!).some((c) => c.includes("stone's weeping"))).toBe(false);
    await alice!.intent('dialogue:close', {});
    world.command('loop:mend s1');
    world.command('loop:mend s2');
    await playS5(world, alice!, bob!);
  },
  60_000,
);

scenario('R26: S5 opens only once S1 and S2 are both mended', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  flags.set(id(alice!), 'memory.weir_crack', 2);
  await skip(world, '10:35');
  world.command('loop:mend s1');
  await world.advance({ seconds: 1 });
  await talkTo(world, alice!, 'elias');
  expect(choices(alice!).some((c) => c.includes("stone's weeping"))).toBe(false);
  await alice!.intent('dialogue:close', {});
  world.command('loop:mend s2');
  await world.advance({ seconds: 1 });
  await talkTo(world, alice!, 'elias');
  expect(choices(alice!).some((c) => c.includes("stone's weeping"))).toBe(true);
  // S7 and the last bell (needing S1-S6) arrive in M4 with their own R26 test.
});

// ---------- S6 ----------
scenario(
  "S6: the gear key only while Elias is out, the clapper freed, Pip's trust, and Pip rings at seven: mended",
  async (t) => {
    const world = await t.startGame(game);
    const loop = world.server.modules.use('loop');
    const flags = world.server.modules.use('flags');
    const [alice, bob] = await world.bots('alice', 'bob');
    await playS6(world, alice!, bob!);
  },
  60_000,
);

// ---------- #41 ----------
for (const seed of [SEED_ALL_A, SEED_ALL_B])
  scenario(
    `M3 run, seed ${seed}: two fresh wakers, S1 and S2 mended by command, mend S4, S5 and S6 over three loops`,
    async (t) => {
      const world = await t.startGame(game);
      await world.advance({ seconds: 1 });
      world.command(`loop:cycle new ${seed}`);
      const loop = world.server.modules.use('loop');
      const [alice, bob] = await world.bots('alice', 'bob');
      await world.advance({ seconds: 2 });
      world.command('loop:mend s1');
      world.command('loop:mend s2');
      await playS4(world, alice!, bob!, seed === SEED_ALL_A ? 'A' : 'B');
      world.command('loop:reset');
      await world.advance({ seconds: 2 });
      await playS5(world, alice!, bob!);
      world.command('loop:reset');
      await world.advance({ seconds: 2 });
      await playS6(world, alice!, bob!);
      expect(['s1', 's2', 's3', 's4', 's5', 's6'].map((s) => loop.isMended(s))).toEqual([true, true, false, true, true, true]);
    },
    120_000,
  );

scenario('S5: the breach seen again in a later loop counts again for that day', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const bob = await world.bot('bob');
  const watch = async () => {
    await skip(world, '17:50');
    await put(world, bob, 116, 36);
    await skip(world, '18:00');
    await world.advance({ seconds: 15 });
  };
  await watch();
  expect(flags.get(id(bob), 'memory.breach_seen')).toBe(2);
  expect(flags.get(id(bob), 'today.saw_breach')).toBe(1);
  world.command('loop:reset');
  await world.advance({ seconds: 3 });
  expect(flags.get(id(bob), 'today.saw_breach')).toBe(0);
  await watch();
  expect(flags.get(id(bob), 'today.saw_breach')).toBe(1);
});
