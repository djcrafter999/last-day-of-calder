import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { OpenDialogue } from '@flagstone-engine/dialogue/shared';
import { type TestWorld, scenario } from '@flagstone-engine/testkit';
import { expect, test } from 'vitest';
import { type Bot, NS, choices, put, talkTo, whereIs } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const dir = fileURLToPath(new URL('../content/calder_routine/', import.meta.url));
const townsfolk = readdirSync(dir).map((f) => f.slice(2, -'.json'.length));
const minutesOf = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Every townsperson's stops today, each with a time well inside it (after windows that open late). */
const visits = (world: TestWorld) => {
  const schedule = world.server.modules.use('schedule');
  return townsfolk.flatMap((npc) => {
    const stops: { npc: string; at: number; place: string | null }[] = [];
    for (let m = 6 * 60; m < 20 * 60; m += 5) {
      const s = schedule.stopAt(npc, m)!;
      if (stops.at(-1)?.at !== minutesOf(s.at)) stops.push({ npc, at: minutesOf(s.at), place: s.place });
    }
    return stops.map((s, i) => ({ ...s, visit: Math.min(s.at + 20, (stops[i + 1]?.at ?? 20 * 60) - 2) }));
  });
};

const greeting = async (world: TestWorld, bot: Bot, npc: string) => {
  const at = whereIs(world, npc)!;
  const town = world.instance(`${NS}calder`)!;
  const free = town.findFreeTile(at) ?? at;
  await put(world, bot, free.x, free.y, at.floor);
  const text = (await talkTo(world, bot, npc))?.text ?? '';
  await bot.intent('dialogue:close', {});
  return text;
};

for (const [name, mended] of [
  ['nothing mended', []],
  ['every sorrow mended', ['s1', 's2', 's3', 's4', 's5', 's6', 's7']],
] as const)
  scenario(
    `greetings: with ${name}, each townsperson greets differently at every stop`,
    async (t) => {
      const world = await t.startGame(game);
      const alice = await world.bot('alice');
      world.server.modules.use('quests').start(alice.self().id as never, `${NS}first_bell`);
      for (const s of mended) world.command(`loop:mend ${s}`);
      const heard = new Map<string, Map<string, string>>();
      for (const v of visits(world).sort((a, b) => a.visit - b.visit)) {
        if (v.place === null) continue;
        world.command(`loop:skip ${clock(v.visit)}`);
        const text = await greeting(world, alice, v.npc);
        if (text.startsWith('You came.')) continue; // the finale's offer holds all through Elias's dawn
        const lines = heard.get(v.npc) ?? new Map<string, string>();
        expect(lines.get(text), `${v.npc} at ${clock(v.at)} says again: ${text}`).toBeUndefined();
        heard.set(v.npc, lines.set(text, clock(v.at)));
      }
      expect(heard.size).toBe(16);
      expect([...heard.values()].reduce((n, l) => n + l.size, 0)).toBeGreaterThan(90);
    },
    120_000,
  );

scenario('greetings: a stop\'s line is said there, not by someone sent elsewhere; the answers are the same', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  const flags = world.server.modules.use('flags');
  flags.set(alice.self().id as never, 'memory.hal_debt', 2);
  world.command('loop:skip 09:00');
  expect(await greeting(world, alice, 'ada')).toContain('Letters in, letters out');
  await talkTo(world, alice, 'ada');
  const atWork = choices(alice);
  expect(atWork.some((c) => c.includes("guild's seal"))).toBe(true);
  await alice.intent('dialogue:close', {});
  world.server.modules.use('schedule').override(`${NS}ada`, { stops: [{ at: '09:00', place: 'hill_gate' }] });
  world.server.modules.use('schedule').placeAll();
  await world.advance({ seconds: 1 });
  await put(world, alice, 104, 76);
  await talkTo(world, alice, 'ada');
  expect(alice.self().get(OpenDialogue)?.text).toContain('Out and about, for once');
  expect(choices(alice)).toEqual(atWork);
});

test('greetings: every copy of a node has its base\'s answers and actions (after a change, run tools/gen-greetings.py)', () => {
  const dialogues = fileURLToPath(new URL('../content/dialogues/', import.meta.url));
  let copies = 0;
  for (const f of readdirSync(dialogues)) {
    const { nodes } = JSON.parse(readFileSync(dialogues + f, 'utf8')) as { nodes: Record<string, { text: string }> };
    for (const [id, node] of Object.entries(nodes)) {
      const [base, n] = id.split(/_g(?=\d+$)/);
      if (n === undefined) continue;
      copies++;
      expect({ ...node, text: '' }, `${f} ${id}`).toEqual({ ...nodes[base!], text: '' });
    }
  }
  expect(copies).toBeGreaterThan(60);
});
