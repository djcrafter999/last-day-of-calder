import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { OpenDialogue } from '@flagstone-engine/dialogue/shared';
import { Position } from '@flagstone-engine/sim';
import { expect, test } from 'vitest';
import { NS, type Bot, choices, choose, put, talkTo, whereIs } from './helpers.ts';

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
/** Waits (up to `seconds`) until a townsperson stands within one tile of a place mark. */
const arrives = async (world: World, npc: string, place: string, seconds: number) => {
  const p = world.server.modules.use('schedule').place(place)!;
  for (let s = 0; s < seconds; s++) {
    const at = whereIs(world, npc);
    if (at !== undefined && at.floor === p.floor && Math.max(Math.abs(at.x - p.x), Math.abs(at.y - p.y)) <= 1) return true;
    await world.advance({ seconds: 1 });
  }
  return false;
};
const FINALE = `${NS}the_last_bell`;
const TOWNSFOLK = ['hal', 'ned', 'maren', 'bram', 'bess', 'osric', 'pip', 'wren', 'tamsin', 'pryce', 'ada', 'lettice', 'gideon', 'moll', 'sedge'];

/** S1-S7 mended, the finale started by every bot at dawn. */
const finaleMorning = async (world: World, bots: Bot[]) => {
  for (let i = 1; i <= 7; i++) world.command(`loop:mend s${i}`);
  for (const b of bots) await say(world, b, '06:05', 'elias', 'You asked for help');
  const quests = world.server.modules.use('quests');
  for (const b of bots) expect(quests.state(id(b), FINALE)).toBe('active');
};
/** Warns `n` townsfolk: the first by dialogue (shared count), the rest through the loop API. */
const warnTown = async (world: World, bots: Bot[], n: number) => {
  const loop = world.server.modules.use('loop');
  await say(world, bots[0]!, '07:05', 'hal', 'Go up Rookery Hill');
  if (bots[1] !== undefined) await say(world, bots[1], null, 'ned', 'Go up Rookery Hill');
  for (const npc of TOWNSFOLK) if (loop.warned().length < n) loop.warn(npc);
  expect(loop.warned()).toHaveLength(n);
};
const stage = (world: World, bot: Bot) => world.server.modules.use('quests').objectives(id(bot), FINALE)[0]?.text;
const marks = { sluice: [40, 103, 0], belfry: [63, 70, 2], bridge: [80, 106, 0], gate: [104, 75, 0] } as const;
const holdAt = (world: World, bot: Bot, mark: keyof typeof marks) => put(world, bot, marks[mark][0], marks[mark][1], marks[mark][2]);

/** S7 with one waker who already knows Wren leaves (from an earlier loop or the board). */
const playS7 = async (world: World, alice: Bot) => {
  const flags = world.server.modules.use('flags');
  flags.set(id(alice), 'memory.quarrel', 2);
  flags.set(id(alice), 'memory.wren_leaves', 2);
  await say(world, alice, '06:35', 'tamsin', 'Elias and Wren again?', 'really fighting about');
  await say(world, alice, '15:05', 'wren', 'Where are you going?');
  await say(world, alice, '17:35', 'tamsin', 'Has Wren left anything', );
  await say(world, alice, null, 'tamsin', 'Wren left you a note');
  expect(flags.get(id(alice), 'today.has_note')).toBe(1);
  await say(world, alice, '18:35', 'wren', 'He should hear it from you');
  expect(await arrives(world, 'wren', 'workshop', 40)).toBe(true);
  await say(world, alice, null, 'elias', 'Read it with her');
};

// ---------- #43 ----------
scenario('S7: with S1-S6 mended, one waker brings Wren home and Elias reads her note: mended', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  for (let i = 1; i <= 6; i++) world.command(`loop:mend s${i}`);
  await playS7(world, alice);
  expect(loop.isMended('s7')).toBe(true);
  expect(flags.get(id(alice), 'deed.s7')).toBe(1);
  expect(loop.memory(id(alice), 'elias_jams')).toBe(2);
});

// ---------- #44, #46 ----------
scenario('R29: two finale wakers share the warned count; twelve warned completes the first stage for both', async (t) => {
  const world = await t.startGame(game);
  const quests = world.server.modules.use('quests');
  const [alice, bob] = await world.bots('alice', 'bob');
  await finaleMorning(world, [alice!, bob!]);
  await warnTown(world, [alice!, bob!], 11);
  for (const b of [alice!, bob!]) expect(quests.objectives(id(b), FINALE)[0]?.current).toBe(11);
  world.server.modules.use('loop').warn('sedge');
  for (const b of [alice!, bob!]) expect(stage(world, b)).toContain('All four held');
});

// ---------- #45 ----------
scenario('R30: three helpers and two wakers: the moment needs a waker in the belfry and one at a helper mark; 18:05 is too late to ask', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const [alice, bob] = await world.bots('alice', 'bob');
  await finaleMorning(world, [alice!, bob!]);
  await warnTown(world, [alice!, bob!], 12);
  // Hal by dialogue; Maren and Bram through the API. Nobody after six.
  await say(world, alice!, '10:05', 'hal', 'hold the sluice wheel');
  expect(loop.askHelper('maren', 'hill_gate')).toBe(true);
  expect(loop.askHelper('bram', 'bridge_mid')).toBe(true);
  expect(loop.askHelper('maren', 'hill_gate')).toBe(false);
  await skip(world, '19:14');
  for (const [npc, place] of [['hal', 'sluice_wheel'], ['maren', 'hill_gate'], ['bram', 'bridge_mid']] as const)
    expect(await arrives(world, npc, place, 90), npc).toBe(true);
  // Both wakers away from the belfry: nothing.
  await skip(world, '19:30');
  await holdAt(world, alice!, 'bridge');
  await holdAt(world, bob!, 'gate');
  await world.advance({ seconds: 3 });
  expect(loop.today()).not.toContain('marks_held');
  // Alice in the belfry, Bob off every mark: three helpers count for two marks only.
  await holdAt(world, alice!, 'belfry');
  await put(world, bob!, 66, 82);
  await world.advance({ seconds: 3 });
  expect(loop.today()).not.toContain('marks_held');
  // Bob at the bridge (with Bram): held.
  await holdAt(world, bob!, 'bridge');
  await world.advance({ seconds: 3 });
  expect(loop.today()).toContain('marks_held');
});

scenario('R30: a helper asked at 18:05 is refused; one waker with helpers never holds the four marks', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const alice = await world.bot('alice');
  await finaleMorning(world, [alice]);
  await warnTown(world, [alice], 12);
  expect(loop.askHelper('hal', 'sluice_wheel')).toBe(true);
  expect(loop.askHelper('maren', 'hill_gate')).toBe(true);
  await skip(world, '18:05');
  await talkTo(world, alice, 'bram');
  expect(choices(alice).some((c) => c.includes('hold the Old Bridge'))).toBe(false);
  await alice.intent('dialogue:close', {});
  expect(loop.askHelper('bram', 'bridge_mid')).toBe(false);
  await skip(world, '19:10');
  await world.advance({ seconds: 40 });
  await skip(world, '19:30');
  await holdAt(world, alice, 'belfry');
  await world.advance({ seconds: 5 });
  await holdAt(world, alice, 'bridge');
  await world.advance({ seconds: 5 });
  expect(loop.today()).not.toContain('marks_held');
});

// ---------- #48 ----------
scenario('R32: a finale that fails the four marks is an ordinary reset; the quest is gone and S1-S7 stay mended', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const quests = world.server.modules.use('quests');
  const [alice, bob] = await world.bots('alice', 'bob');
  await finaleMorning(world, [alice!, bob!]);
  await warnTown(world, [alice!, bob!], 12);
  const before = loop.state().loop;
  await skip(world, '20:59');
  await world.advance({ seconds: 4 });
  expect(loop.state().loop).toBe(before + 1);
  expect(loop.sealed()).toBe(false);
  for (const b of [alice!, bob!]) expect(quests.state(id(b), FINALE)).toBe('none');
  for (let i = 1; i <= 7; i++) expect(loop.isMended(`s${i}`)).toBe(true);
});

// ---------- #46, #47, #50, #51 ----------
/** Four wakers play the finale from dawn to the ending; returns once everyone is in the mere. */
const playFinale = async (world: World, bots: Bot[]) => {
  const loop = world.server.modules.use('loop');
  await finaleMorning(world, bots);
  for (const [i, b] of bots.slice(4).entries()) await put(world, b, 102 + 2 * i, 62); // more than four wait on the hill
  await warnTown(world, bots, 12);
  await skip(world, '19:29');
  await holdAt(world, bots[0]!, 'belfry');
  await holdAt(world, bots[1]!, 'sluice');
  await holdAt(world, bots[2]!, 'bridge');
  await holdAt(world, bots[3]!, 'gate');
  await skip(world, '19:30');
  await world.advance({ seconds: 3 });
  expect(loop.today()).toContain('marks_held');
  // Stand firm at the flood hour (20:30 with S1 mended): the ending, not the flood.
  await skip(world, '20:29');
  for (let i = 0; i < 10 && !loop.ending(); i++) await world.advance({ seconds: 1 });
  expect(loop.ending()).toBe(true);
  for (let i = 0; i < 120 && !loop.sealed(); i++) await world.advance({ seconds: 1 });
  expect(loop.sealed()).toBe(true);
  await world.advance({ seconds: 3 });
};

scenario('R31: four wakers finish the finale; the ending plays, and they wake in Calder Mere with the Last Bell', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const quests = world.server.modules.use('quests');
  const flags = world.server.modules.use('flags');
  const bots = (await world.bots('alice', 'bob', 'carol', 'dan')) as Bot[];
  const before = loop.state().loop;
  await playFinale(world, bots);
  expect(loop.state().loop).toBe(before);
  for (const b of bots) {
    expect(world.server.world.instanceOf(id(b))?.mapId).toBe(`${NS}calder_mere`);
    expect(flags.get(id(b), 'deed.last_bell')).toBe(1);
    expect(flags.get(id(b), 'title.last_bell')).toBe(1);
    expect(flags.get(id(b), 'cycle.endings')).toBe(1);
    expect(quests.state(id(b), `${NS}second_morning`)).toBe('active');
  }
  // The ending's lines were spoken on the hill, and the bell rang.
  const heard = bots.flatMap((b) => b.heard().map((l) => l.text));
  expect(heard.some((l) => l.includes('the bell rings out over Calder') || l.includes('The bell rings out'))).toBe(true);
  expect(bots[3]!.events().some((e) => e.name === 'loop:fade')).toBe(true);
});

// ---------- #50, #51 ----------
/** Walks up to someone or something in sight by name and opens its dialogue. */
const talkNamed = async (world: World, bot: Bot, name: string) => {
  const here = world.server.world.instanceOf(id(bot))!;
  for (let i = 0; i < 6; i++) {
    const thing = bot.find(name);
    if (thing === undefined) throw new Error(`no ${name} in sight`);
    const pos = here.entities.get(thing.id as EntityId, Position)!;
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]] as const) if ((await bot.moveTo(pos.x + dx, pos.y + dy)).ok) break;
    if ((await bot.intent('dialogue:talk', { entity: thing.id })).ok) {
      await world.advance({ ticks: 1 });
      return bot.self().get(OpenDialogue)?.text ?? '';
    }
    await world.advance({ seconds: 1 });
  }
  throw new Error(`could not reach ${name}`);
};
/** Reads a memorial stone (or any one-line object) and closes it; returns the text. */
const readObject = async (world: World, bot: Bot, name: string) => {
  const text = await talkNamed(world, bot, name);
  await bot.intent('dialogue:close', {});
  return text;
};
const STONES = ['The Mill', 'The Letter', 'The Lamp', 'The Twins', 'The Weir', 'The Bell', 'The Clock'];

scenario('Second Morning: the stones and Elias make a Keeper; the lamp stone thanks a waker with deed.s3 by name; a late login arrives in the mere', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const quests = world.server.modules.use('quests');
  const bots = (await world.bots('alice', 'bob', 'carol', 'dan')) as Bot[];
  const [alice, bob] = bots as [Bot, Bot];
  flags.set(id(alice), 'deed.s3', 1);
  await playFinale(world, bots);
  await world.advance({ seconds: 3 });
  expect(await readObject(world, alice, 'Memorial stone: The Lamp')).toContain('Thank you, alice');
  expect(await readObject(world, bob, 'Memorial stone: The Lamp')).not.toContain('Thank you');
  // Elias waits until the stones are heard.
  expect(await readObject(world, alice, 'Elias')).toContain('hear them all');
  for (const s of STONES) await readObject(world, alice, `Memorial stone: ${s}`);
  await talkNamed(world, alice, 'Elias');
  await choose(world, alice, 'Continue');
  await alice.intent('dialogue:close', {});
  await world.advance({ ticks: 2 });
  expect(quests.state(id(alice), `${NS}second_morning`)).toBe('done');
  expect(flags.get(id(alice), 'title.keeper')).toBe(1);
  // A Keeper, this Cycle or a later one, is not sent round the stones again.
  expect(await readObject(world, alice, 'Elias')).toContain('put the watch away');
  // A waker who logs in later arrives in the mere and gets the epilogue from Wren.
  const eve = await world.bot('eve');
  await eve.waitFor(() => world.server.world.instanceOf(id(eve))?.mapId === `${NS}calder_mere`, { what: 'the mere', timeoutTicks: 200 });
  await readObject(world, eve, 'Wren');
  expect(quests.state(id(eve), `${NS}second_morning`)).toBe('active');
});

// ---------- #52 ----------
scenario('R34: after an ending, a new Cycle: memories forgotten, deeds and titles kept, everyone back in Calder at six; offline wakers too', async (t) => {
  const world = await t.startGame(game);
  const bots = (await world.bots('alice', 'bob', 'carol', 'dan')) as Bot[];
  await playFinale(world, bots);
  const [alice, bob] = bots as [Bot, Bot];
  for (const b of [alice, bob]) world.server.modules.use('flags').set(id(b), 'memory.hal_debt', 2);
  // Bob is truly offline (saved and gone) when the Cycle turns.
  bob.close();
  await world.restart();
  world.command('loop:cycle new 10');
  await world.advance({ seconds: 2 });
  let flags = world.server.modules.use('flags');
  expect(world.server.modules.use('loop').sealed()).toBe(false);
  const a = await world.bot('alice');
  const b = await world.bot('bob');
  await world.advance({ seconds: 2 });
  flags = world.server.modules.use('flags');
  for (const x of [a, b]) {
    expect(world.server.world.instanceOf(id(x))?.mapId).toBe(`${NS}calder`);
    expect(flags.get(id(x), 'memory.hal_debt')).toBe(0);
    expect(flags.get(id(x), 'deed.last_bell')).toBe(1);
    expect(flags.get(id(x), 'title.last_bell')).toBe(1);
    expect(flags.get(id(x), 'cycle.endings')).toBe(1);
  }
  expect(world.server.modules.use('loop').time() < '06:05').toBe(true);
  expect(world.server.modules.use('loop').isMended('s1')).toBe(false);
});

scenario('R31: in a second Cycle only those on the finale get its ending; one who finished the first and stood by this time does not', async (t) => {
  const world = await t.startGame(game);
  const five = (await world.bots('alice', 'bob', 'carol', 'dan', 'eve')) as Bot[];
  await playFinale(world, five);
  world.command('loop:cycle new');
  await world.advance({ seconds: 3 });
  await playFinale(world, five.slice(0, 4));
  const flags = world.server.modules.use('flags');
  expect(five.map((b) => flags.get(id(b), 'cycle.endings'))).toEqual([2, 2, 2, 2, 1]);
  expect(world.server.world.instanceOf(id(five[4]!))?.mapId).toBe(`${NS}calder_mere`);
});

scenario("R34: a new Cycle starts on its own 48 real hours after an ending (admins can bring it closer)", async (t) => {
  const world = await t.startGame(game);
  const bots = (await world.bots('alice', 'bob', 'carol', 'dan')) as Bot[];
  await playFinale(world, bots);
  const loop = world.server.modules.use('loop');
  const cycle = loop.state().cycle;
  const left = loop.cycleIn();
  expect(left).toBeGreaterThan(48 * 3600 - 30);
  expect(left).toBeLessThanOrEqual(48 * 3600);
  await world.advance({ seconds: 10 });
  expect(loop.cycleIn()).toBe(left - 10);
  world.command('loop:cycle after 5');
  await world.advance({ seconds: 4 });
  expect(loop.sealed()).toBe(true);
  await world.advance({ seconds: 2 });
  expect(loop.sealed()).toBe(false);
  expect(loop.state().cycle).toBe(cycle + 1);
  await world.advance({ seconds: 2 });
  for (const b of bots) expect(world.server.world.instanceOf(id(b))?.mapId).toBe(`${NS}calder`);
});

// ---------- #54 ----------
scenario(
  'M4 whole Cycle: four wakers, S1-S6 by command, S7 and the finale played, all four in Calder Mere',
  async (t) => {
    const world = await t.startGame(game);
    const loop = world.server.modules.use('loop');
    const bots = (await world.bots('alice', 'bob', 'carol', 'dan')) as Bot[];
    for (let i = 1; i <= 6; i++) world.command(`loop:mend s${i}`);
    // Loop one: Alice mends S7.
    await playS7(world, bots[0]!);
    expect(loop.isMended('s7')).toBe(true);
    world.command('loop:reset');
    await world.advance({ seconds: 2 });
    // Loop two: the finale and the ending.
    await playFinale(world, bots);
    for (const b of bots) expect(world.server.world.instanceOf(id(b))?.mapId).toBe(`${NS}calder_mere`);
  },
  120_000,
);

scenario('Admin: loop:warn and loop:helper as players would; loop:ending plays the ending and seals the town', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const alice = await world.bot('alice');
  for (let i = 1; i <= 7; i++) world.command(`loop:mend s${i}`);
  await skip(world, '09:00');
  world.command('loop:warn hal pip tamsin');
  expect(loop.warned()).toEqual(['hal', 'pip', 'tamsin']);
  world.command('loop:helper maren hill_gate');
  world.command('loop:ending');
  for (let i = 0; i < 120 && !loop.sealed(); i++) await world.advance({ seconds: 1 });
  expect(loop.sealed()).toBe(true);
  await world.advance({ seconds: 2 });
  expect(world.server.world.instanceOf(id(alice))?.mapId).toBe(`${NS}calder_mere`);
});

test('R29: every one of the fifteen can be warned however their talk opens', () => {
  const missing: string[] = [];
  for (const npc of TOWNSFOLK) {
    const d: { start: string | { to: string }[]; nodes: Record<string, { choices?: { text: string }[] }> } = JSON.parse(readFileSync(new URL(`../content/dialogues/d_${npc}.json`, import.meta.url), 'utf8'));
    for (const node of typeof d.start === 'string' ? [d.start] : d.start.map((e) => e.to))
      if (!d.nodes[node]?.choices?.some((c) => c.text === 'Go up Rookery Hill at seven. Please.')) missing.push(`${npc}: ${node}`);
  }
  expect(missing).toEqual([]);
});

scenario('R31: nobody who arrives in the mere is shut in by the others standing still', async (t) => {
  const world = await t.startGame(game);
  const bots = (await world.bots(...Array.from({ length: 20 }, (_, i) => `waker${i}`))) as Bot[];
  world.command('loop:ending');
  const loop = world.server.modules.use('loop');
  for (let i = 0; i < 120 && !loop.sealed(); i++) await world.advance({ seconds: 1 });
  await world.advance({ seconds: 3 });
  // Each in turn walks to the far side of the island and back; the rest never move.
  for (const b of bots) {
    const from = b.self();
    expect(await b.moveTo(26, 42), `${b.name} from ${from.x},${from.y}`).toEqual({ ok: true });
    expect(await b.moveTo(from.x, from.y), `${b.name} back to ${from.x},${from.y}`).toEqual({ ok: true });
  }
});
